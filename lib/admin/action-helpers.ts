import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSaunaCalendarOnly, isInstructorOnly, isPermissionId, type PermissionId } from "@/lib/admin/permissions";
import { createClient } from "@/lib/supabase/server";

/**
 * Shared by the staff server actions (`app/admin/actions.ts`, `staff-actions.ts`).
 * Lives outside the "use server" files because those may only export async functions.
 */

export type ActionResult<T = null> = { data: T } | { error: { message: string; code?: string } };

export const fail = (message: string, code?: string): { error: { message: string; code?: string } } => ({ error: { message, code } });

export interface DbError {
  code?: string;
  hint?: string | null;
  message: string;
}

/** Postgres errors -> Lithuanian messages staff can act on. */
export function dbError(e: DbError) {
  if (e.code === "23P01") {
    const byHint: Record<string, string> = {
      sauna_blocked: "Šis pirties laikas uždarytas.",
      sauna_booked: "Šis pirties laikas jau užimtas.",
      sauna_other: "Tuo metu jau rezervuota kita pirtis. Pirtys naudojamos po vieną: pasirinkite kitą laiką.",
      sauna_session: "Pirties seansas ir privati pirties rezervacija persidengia: pasirinkite kitą laiką arba pirtį.",
      session_overlap: "Tuo metu pirtyje vyksta seansas (ir valandą po jo pirtis ruošiama).",
      stay_full: "Visi šio tipo nameliai tomis naktimis užimti.",
      event_full: "Renginyje nebėra vietų.",
      quad_full: "Tiek keturračių šiuo laiku nebėra.",
      space_taken: "Ši erdvė šiuo laiku jau užimta (nuoma ar kitas renginys).",
    };
    return fail(byHint[e.hint ?? ""] ?? "Šis laikas jau užimtas, pasirinkite kitą.", "conflict");
  }
  if (e.code === "23503" && e.hint === "sauna_missing") return fail("Pasirinkta pirtis nerasta. Atnaujinkite puslapį.", "invalid");
  if (e.code === "23503") return fail("Įrašas susietas su kitais duomenimis, todėl jo pašalinti negalima.", "in_use");
  if (e.code === "23505") return fail("Toks pavadinimas ar el. paštas jau naudojamas.", "duplicate");
  if (e.code === "23514") {
    const byHint: Record<string, string> = {
      coupon_balance: "Suma viršija kupono likutį.",
      coupon_inactive: "Kuponas neaktyvus: neapmokėtas, panaudotas arba atšauktas.",
      coupon_expired: "Kuponas pasibaigęs.",
      coupon_not_pending: "Užsakymas jau apmokėtas arba atšauktas.",
      last_owner: "Negalima pašalinti, pažeminti ar išjungti paskutinio savininko.",
      owner_role: "Savininko rolės keisti ar trinti negalima.",
      held_too_many: "Tiek vietų užimti negalima: daugiau nei liko laisvų.",
    };
    return fail(byHint[e.hint ?? ""] ?? "Netinkamos reikšmės.", "invalid");
  }
  if (e.code === "42501") return fail("Neturite teisės šiam veiksmui.", "forbidden");
  return fail("Nepavyko išsaugoti. Bandykite dar kartą.", "db");
}

/** What a staff action requires: one page, any of several, owner-only, or just being active staff. */
export type Need = PermissionId | readonly PermissionId[] | "owner" | "any";

export type StaffContext =
  | { ok: true; supabase: Awaited<ReturnType<typeof createClient>>; userId: string; isOwner: boolean; permissions: PermissionId[] }
  | { ok: false; error: ReturnType<typeof fail> };

/**
 * The signed-in, active staff member with the permission `need`. The database
 * enforces the same rule through row level security; checking here gives a clear
 * message instead of a silent no-op.
 */
export async function staffClient(need: Need): Promise<StaffContext> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: fail("Prisijunkite iš naujo.", "unauthorized") };

  const { data: staff } = await supabase.from("staff").select("active, staff_roles(is_owner, permissions)").eq("user_id", auth.user.id).maybeSingle();
  if (!staff || !staff.active) return { ok: false, error: fail("Neturite prieigos.", "forbidden") };

  const isOwner = staff.staff_roles?.is_owner ?? false;
  const granted = (staff.staff_roles?.permissions ?? []).filter(isPermissionId);
  const wanted: readonly PermissionId[] = need === "owner" || need === "any" ? [] : typeof need === "string" ? [need] : need;
  const allowed = need === "any" || isOwner || (need !== "owner" && wanted.some((p) => granted.includes(p)));
  if (!allowed) return { ok: false, error: fail("Neturite teisės šiam veiksmui.", "forbidden") };

  return { ok: true, supabase, userId: auth.user.id, isOwner, permissions: granted };
}

/** A Pirtininkas: the sauna page without booking access (ADR-0186). They run their own sessions only and change no sauna settings. */
export const isPirtininkas = (ctx: Extract<StaffContext, { ok: true }>) => !ctx.isOwner && hasSaunaCalendarOnly(ctx);

/** An Instruktorius: scanning plus their own group lessons, nothing else (ADR-0202). */
export const isInstructor = (ctx: Extract<StaffContext, { ok: true }>) => isInstructorOnly(ctx);

/** The lesson instructor record linked to this account, or null before the owner links one. */
export async function ownInstructorId(ctx: Extract<StaffContext, { ok: true }>): Promise<string | null> {
  const { data } = await ctx.supabase.from("lesson_instructors").select("id").eq("user_id", ctx.userId).maybeSingle();
  return data?.id ?? null;
}

/** The sauna settings (saunas, rates, photos, extras, programs, pirtininkai): `pirtis` staff, but not a Pirtininkas. */
export async function saunaCatalogClient(): Promise<StaffContext> {
  const ctx = await staffClient("pirtis");
  if (ctx.ok && isPirtininkas(ctx)) return { ok: false, error: fail("Pirties nustatymus keičia tik savininkas.", "forbidden") };
  return ctx;
}

/** The pirtininkas record linked to this account, or null before the owner links one (a filled-in profile). */
export async function ownSaunaMasterId(ctx: Extract<StaffContext, { ok: true }>): Promise<string | null> {
  const { data } = await ctx.supabase.from("sauna_master_staff").select("master_id").eq("user_id", ctx.userId).maybeSingle();
  return data?.master_id ?? null;
}

export function done<T>(data: T): { data: T } {
  revalidatePath("/admin", "layout");
  return { data };
}

/** Sauna ids are slugs; shared by the sauna and booking actions. */
export const saunaIdSchema = z.string().regex(/^[a-z0-9-]+$/).max(60);

/**
 * A staff request whose payment link could not be made is removed again. If even that fails, the request survives, so
 * the message says so and names it: staff can then send the link from its sheet or delete it.
 */
export async function removeFailedRequest(
  supabase: Extract<StaffContext, { ok: true }>["supabase"],
  table: "bookings" | "quad_rentals" | "event_tickets",
  id: string,
  reference: string,
  failure: { message: string; code?: string },
) {
  const { error } =
    table === "bookings"
      ? await supabase.from("bookings").delete().eq("id", id)
      : table === "quad_rentals"
        ? await supabase.from("quad_rentals").delete().eq("id", id)
        : await supabase.from("event_tickets").delete().eq("id", id);
  if (error) {
    console.error("Staff payment: could not remove the request after a failed payment link", reference);
    return fail(`${failure.message} Rezervacija ${reference} liko neapmokėta: išsiųskite nuorodą iš jos kortelės arba ištrinkite.`, failure.code);
  }
  return fail(failure.message, failure.code);
}
