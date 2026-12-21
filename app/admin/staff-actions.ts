"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbError, done, fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";
import { PERMISSION_IDS } from "@/lib/admin/permissions";
import { toE164 } from "@/lib/sms/twilio";
import { ownProfileSchema, type OwnProfileInput } from "@/lib/own-profile";
import { staffProfileSchema, type StaffProfileInput } from "@/lib/staff-profile";
import { STAFF_PHOTO_BUCKET } from "@/lib/staff-photo";
import { createAdminClient, MissingServiceKeyError } from "@/lib/supabase/admin";

/**
 * Owner-only: who can sign in and which pages each role opens. Row level
 * security allows only owners to change staff and roles; `staffClient("owner")`
 * gives a clear message first. Logins are created and removed through the auth
 * admin API (service-role key, server only).
 */

const TEMP_ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** 12 random characters without look-alikes (no 0/O, 1/l/I). */
const tempPassword = () => Array.from({ length: 12 }, () => TEMP_ALPHABET[randomInt(TEMP_ALPHABET.length)]).join("");

function adminClient() {
  try {
    return { ok: true as const, admin: createAdminClient() };
  } catch (e) {
    if (e instanceof MissingServiceKeyError) {
      return { ok: false as const, error: fail("Trūksta SUPABASE_SERVICE_ROLE_KEY serverio aplinkoje. Įrašykite jį į .env.local ir paleiskite iš naujo.", "missing_key") };
    }
    throw e;
  }
}

const userId = z.uuid();

type Supabase = Extract<Awaited<ReturnType<typeof staffClient>>, { ok: true }>["supabase"];

/** Public pages that list pirtininkai, who come from staff profiles. */
function revalidateSaunaPages() {
  revalidatePath("/pirtis");
  revalidatePath("/rezervacija");
  revalidatePath("/embed/pirtis");
}

/** Removes a replaced photo, unless a pirtininkas record kept for history still shows it. */
async function dropUnusedPhoto(supabase: Supabase, path: string) {
  const { data, error } = await supabase.from("sauna_masters").select("id").eq("photo_path", path).limit(1);
  if (!error && data.length === 0) await supabase.storage.from(STAFF_PHOTO_BUCKET).remove([path]);
}

export interface NewLogin {
  userId: string;
  /** Shown to the owner once: it is not stored anywhere readable. Null when an existing account was reused. */
  tempPassword: string | null;
}

const newStaffInput = z.object({
  email: z.email().max(120).transform((v) => v.toLowerCase()),
  displayName: z.string().trim().min(2).max(80),
  roleId: z.uuid(),
});

async function findAuthUser(admin: ReturnType<typeof createAdminClient>, email: string) {
  const perPage = 200;
  for (let page = 1; page <= 25; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < perPage) return null;
  }
  return null;
}

export async function createStaff(input: z.input<typeof newStaffInput>): Promise<ActionResult<NewLogin>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const parsed = newStaffInput.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite vardą, el. paštą ir rolę.", "invalid");
  const v = parsed.data;
  const client = adminClient();
  if (!client.ok) return client.error;

  const { data: role } = await ctx.supabase.from("staff_roles").select("id").eq("id", v.roleId).maybeSingle();
  if (!role) return fail("Tokios rolės nėra.", "invalid");

  const password = tempPassword();
  const { data: created, error: authError } = await client.admin.auth.admin.createUser({ email: v.email, password, email_confirm: true });
  if (authError || !created.user) {
    const taken = /already|registered|exists/i.test(authError?.message ?? "");
    if (!taken) return fail("Nepavyko sukurti paskyros.", "auth");

    // A customer who registered on the site already has a login: give that login the staff role instead of failing.
    const existing = await findAuthUser(client.admin, v.email);
    if (!existing) return fail("Šis el. paštas jau turi paskyrą, bet jos rasti nepavyko. Patikrinkite Supabase skiltyje Authentication.", "duplicate");
    // Only a mailbox-verified login may be promoted: an unconfirmed sign-up could belong to someone who never owned the address.
    if (!existing.email_confirmed_at) return fail("Šio el. pašto paskyra nepatvirtinta, todėl jos pakelti negalima. Pašalinkite ją Supabase skiltyje Authentication ir bandykite dar kartą.", "duplicate");
    const existingId = existing.id;
    const { data: already } = await ctx.supabase.from("staff").select("user_id").eq("user_id", existingId).maybeSingle();
    if (already) return fail("Šis žmogus jau yra darbuotojas.", "duplicate");
    const { error: linkError } = await ctx.supabase.from("staff").insert({ user_id: existingId, display_name: v.displayName, role_id: v.roleId, email: v.email });
    if (linkError) return dbError(linkError);

    // Customers sign in with a code and may have no password, but the admin sign-in needs one: set a temporary one then.
    const { data: hasPassword } = await client.admin.rpc("auth_user_has_password", { p_user: existingId });
    if (hasPassword) return done({ userId: existingId, tempPassword: null });
    const { error: pwError } = await client.admin.auth.admin.updateUserById(existingId, { password });
    if (pwError) return fail("Prieiga suteikta, bet slaptažodžio nustatyti nepavyko. Naudokite „Atstatyti slaptažodį“ darbuotojų sąraše.", "auth");
    return done({ userId: existingId, tempPassword: password });
  }

  const { error } = await ctx.supabase.from("staff").insert({ user_id: created.user.id, display_name: v.displayName, role_id: v.roleId, email: v.email });
  if (error) {
    await client.admin.auth.admin.deleteUser(created.user.id);
    return dbError(error);
  }
  return done({ userId: created.user.id, tempPassword: password });
}

export async function resetStaffPassword(id: string): Promise<ActionResult<{ tempPassword: string }>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (!userId.safeParse(id).success) return fail("Netinkamos reikšmės.", "invalid");
  const client = adminClient();
  if (!client.ok) return client.error;

  const { data: member } = await ctx.supabase.from("staff").select("user_id").eq("user_id", id).maybeSingle();
  if (!member) return fail("Tokio darbuotojo nėra.", "invalid");

  const password = tempPassword();
  const { error } = await client.admin.auth.admin.updateUserById(id, { password });
  if (error) return fail("Nepavyko pakeisti slaptažodžio.", "auth");
  return { data: { tempPassword: password } };
}

export async function setStaffRole(id: string, roleId: string): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (!z.object({ id: userId, roleId: z.uuid() }).safeParse({ id, roleId }).success) return fail("Netinkamos reikšmės.", "invalid");
  const { error } = await ctx.supabase.from("staff").update({ role_id: roleId }).eq("user_id", id);
  revalidateSaunaPages();
  return error ? dbError(error) : done(null);
}

export async function setStaffActive(id: string, active: boolean): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (!z.object({ id: userId, active: z.boolean() }).safeParse({ id, active }).success) return fail("Netinkamos reikšmės.", "invalid");
  if (id === ctx.userId && !active) return fail("Savęs išjungti negalima.", "invalid");
  const { error } = await ctx.supabase.from("staff").update({ active }).eq("user_id", id);
  revalidateSaunaPages();
  return error ? dbError(error) : done(null);
}

export async function removeStaff(id: string): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (!userId.safeParse(id).success) return fail("Netinkamos reikšmės.", "invalid");
  if (id === ctx.userId) return fail("Savęs pašalinti negalima.", "invalid");
  const client = adminClient();
  if (!client.ok) return client.error;

  const { data: profile } = await ctx.supabase.from("staff").select("photo_path").eq("user_id", id).maybeSingle();
  // The staff row goes first: the database refuses to drop the last owner.
  const { error } = await ctx.supabase.from("staff").delete().eq("user_id", id);
  if (error) return dbError(error);
  if (profile?.photo_path) await dropUnusedPhoto(ctx.supabase, profile.photo_path);
  revalidateSaunaPages();
  await client.admin.auth.admin.deleteUser(id);
  return done(null);
}

const roleInput = z.object({
  id: z.uuid(),
  name: z.string().trim().min(2).max(40),
  description: z.string().trim().max(120),
  isSaunaMaster: z.boolean(),
  permissions: z.array(z.enum(PERMISSION_IDS)).max(PERMISSION_IDS.length).transform((p) => [...new Set(p)]),
});

export async function saveRole(input: z.input<typeof roleInput>): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const parsed = roleInput.safeParse(input);
  if (!parsed.success) return fail("Netinkamos reikšmės.", "invalid");
  const r = parsed.data;
  const { error } = await ctx.supabase.from("staff_roles").upsert({ id: r.id, name: r.name, description: r.description, permissions: r.permissions, is_sauna_master: r.isSaunaMaster });
  revalidateSaunaPages();
  return error ? dbError(error) : done(null);
}

export async function deleteRole(id: string): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (!z.uuid().safeParse(id).success) return fail("Netinkamos reikšmės.", "invalid");
  const { error } = await ctx.supabase.from("staff_roles").delete().eq("id", id);
  if (error?.code === "23503") return fail("Rolė priskirta darbuotojams: pirmiausia pakeiskite jų rolę.", "in_use");
  return error ? dbError(error) : done(null);
}

/** Name, description and phone; for a pirtininkai role also the price, shortest session and visibility (and, once, the record to take over). */
export async function saveStaffProfile(input: StaffProfileInput): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const parsed = staffProfileSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite profilio laukus.", "invalid");
  const v = parsed.data;
  const phone = v.phone ? toE164(v.phone) : null;
  if (v.phone && !phone) return fail("Patikrinkite telefono numerį.", "invalid");
  const { error } = await ctx.supabase.rpc("save_staff_profile", {
    p_user: v.userId,
    p_name: v.name,
    p_bio: v.bio,
    p_price: v.master?.price,
    p_min_hours: v.master?.minHours,
    p_listed: v.master?.listed,
    p_master_id: v.master?.linkMasterId,
  });
  if (error?.hint === "master_taken" || error?.code === "23505") return fail("Šis pirtininko įrašas jau priskirtas kitam darbuotojui.", "duplicate");
  if (error?.hint === "not_sauna_master") return fail("Darbuotojo rolė nėra pažymėta kaip pirtininkų.", "invalid");
  if (error) return dbError(error);
  if (v.phone !== undefined) {
    const { error: phoneError } = await ctx.supabase.from("staff").update({ phone }).eq("user_id", v.userId);
    if (phoneError) return dbError(phoneError);
  }
  revalidateSaunaPages();
  return done(null);
}

const PHOTO_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif" };

/** Replaces the profile photo (form field `file`). */
export async function uploadStaffPhoto(id: string, form: FormData): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const file = form.get("file");
  if (!userId.safeParse(id).success || !(file instanceof File)) return fail("Netinkamos reikšmės.", "invalid");
  const ext = PHOTO_TYPES[file.type];
  if (!ext) return fail("Tinka JPG, PNG, WebP arba AVIF nuotraukos.", "invalid");
  // Under the 4 MB server action body limit (next.config.ts), so this message can be reached.
  if (file.size > 3 * 1024 * 1024) return fail("Nuotrauka per didelė (daugiausia 3 MB).", "invalid");
  const { supabase } = ctx;

  const { data: member } = await supabase.from("staff").select("photo_path").eq("user_id", id).maybeSingle();
  if (!member) return fail("Tokio darbuotojo nėra.", "invalid");
  // A random name: the URL is public and must not carry the account id.
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage.from(STAFF_PHOTO_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (uploadError) return fail("Nepavyko įkelti nuotraukos. Bandykite dar kartą.", "storage");
  const { error } = await supabase.from("staff").update({ photo_path: path }).eq("user_id", id);
  if (error) {
    await supabase.storage.from(STAFF_PHOTO_BUCKET).remove([path]);
    return dbError(error);
  }
  if (member.photo_path) await dropUnusedPhoto(supabase, member.photo_path);
  revalidateSaunaPages();
  return done(null);
}

export async function removeStaffPhoto(id: string): Promise<ActionResult> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (!userId.safeParse(id).success) return fail("Netinkamos reikšmės.", "invalid");
  const { data: member } = await ctx.supabase.from("staff").select("photo_path").eq("user_id", id).maybeSingle();
  if (!member?.photo_path) return fail("Nuotraukos nėra.", "invalid");
  const { error } = await ctx.supabase.from("staff").update({ photo_path: null }).eq("user_id", id);
  if (error) return dbError(error);
  await dropUnusedPhoto(ctx.supabase, member.photo_path);
  revalidateSaunaPages();
  return done(null);
}

/* ---------------- own profile (ADR-0190) ---------------- */

/** A Pirtininkas or Instruktorius edits their own name, description, SMS number and visibility; the database function touches only their own row. */
export async function saveOwnProfile(input: OwnProfileInput): Promise<ActionResult> {
  const ctx = await staffClient(["pirtis", "instruktorius"]);
  if (!ctx.ok) return ctx.error;
  const parsed = ownProfileSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite profilio laukus.", "invalid");
  const v = parsed.data;
  const phone = v.phone ? toE164(v.phone) : null;
  if (v.phone && !phone) return fail("Patikrinkite telefono numerį.", "invalid");
  const { error } = await ctx.supabase.rpc("save_own_profile", { p_name: v.name, p_bio: v.bio, p_phone: phone ?? "", p_listed: v.listed, p_notify: v.notify });
  if (error) return dbError(error);
  revalidateSaunaPages();
  return done(null);
}

/** Replaces the signed-in person's own photo (form field `file`). */
export async function uploadOwnPhoto(form: FormData): Promise<ActionResult> {
  const ctx = await staffClient(["pirtis", "instruktorius"]);
  if (!ctx.ok) return ctx.error;
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Netinkamos reikšmės.", "invalid");
  const ext = PHOTO_TYPES[file.type];
  if (!ext) return fail("Tinka JPG, PNG, WebP arba AVIF nuotraukos.", "invalid");
  if (file.size > 3 * 1024 * 1024) return fail("Nuotrauka per didelė (daugiausia 3 MB).", "invalid");
  const { supabase } = ctx;
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage.from(STAFF_PHOTO_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (uploadError) return fail("Nepavyko įkelti nuotraukos. Bandykite dar kartą.", "storage");
  const { data: old, error } = await supabase.rpc("set_own_photo", { p_path: path });
  if (error) {
    await supabase.storage.from(STAFF_PHOTO_BUCKET).remove([path]);
    return dbError(error);
  }
  if (old) await dropUnusedPhoto(supabase, old);
  revalidateSaunaPages();
  return done(null);
}

export async function removeOwnPhoto(): Promise<ActionResult> {
  const ctx = await staffClient(["pirtis", "instruktorius"]);
  if (!ctx.ok) return ctx.error;
  const { data: old, error } = await ctx.supabase.rpc("set_own_photo", { p_path: null });
  if (error) return dbError(error);
  if (old) await dropUnusedPhoto(ctx.supabase, old);
  revalidateSaunaPages();
  return done(null);
}
