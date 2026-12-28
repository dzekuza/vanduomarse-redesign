import "server-only";
import { UNVERIFIED } from "@/lib/phone-verification";
import { applyStaffDiscountCode } from "@/lib/admin/discount-code";
import { BY_HINT, dbFail, fail } from "@/lib/request-errors";
import { requester, type Requester } from "@/lib/request-identity";
import { eventTicketSchema, programTicketSchema, type EventTicketInput, type ProgramTicketInput } from "@/lib/request-schema";
import { paymentsEnabled } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

const PAY_ONLINE = "Ši registracija apmokama internetu. Atnaujinkite puslapį ir bandykite dar kartą.";

export type FiledEventTicket =
  | { error: { message: string; code?: string } }
  /** `who` is null for a bot caught by the honeypot: nothing was filed. */
  | { data: { reference: string; total: number }; who: Requester | null; people: number };

/**
 * Files an unpaid event ticket. `checkout` says the reservation checkout takes the payment next; it lives here, not in
 * an action, so a browser cannot claim it. Without it a priced ticket is refused while online payment is on (ADR-0210).
 */
export async function fileEventTicket(input: EventTicketInput, { checkout }: { checkout: boolean }): Promise<FiledEventTicket> {
  const parsed = eventTicketSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  if (v.website) return { data: { reference: "PR-0000", total: 0 }, who: null, people: v.people };
  // An SMS-verified phone, or the signed-in account behind the booking gate (ADR-0160).
  const who = await requester(v);
  if (!who) return UNVERIFIED;

  if (!checkout && paymentsEnabled()) {
    // Read with the service role: a link-only session is hidden from the public read, and a hidden price must not look free.
    const { data: event, error } = await createAdminClient().from("events").select("price").eq("id", v.eventId).maybeSingle();
    if (error) return dbFail(error);
    if ((event?.price ?? 0) > 0) return fail(PAY_ONLINE, "payment_required");
  }

  // Only the server may file a ticket (ADR-0211): `who` above is the proof of who it is for.
  const { data, error } = await createAdminClient().rpc("create_event_ticket", {
    p_user: who.userId ?? undefined,
    p_event_id: v.eventId,
    p_people: v.people,
    p_name: v.customerName,
    p_email: who.email,
    p_phone: who.phone ?? undefined,
  });
  if (error) return dbFail(error, BY_HINT.event_full);
  return { data: { reference: data[0].reference, total: data[0].total }, who, people: v.people };
}

/** What a sauna session ticket costs before a code; priced like `create_program_ticket`. Null when it cannot be read. */
async function programTicketPrice(eventId: string, adults: number, children: number): Promise<number | null> {
  const admin = createAdminClient();
  const { data: event, error } = await admin.from("events").select("price, program_id").eq("id", eventId).maybeSingle();
  if (error || !event) return null;
  if (!event.program_id) return (adults + children) * (event.price ?? 0);
  const { data: program, error: programError } = await admin.from("sauna_programs").select("price, child_price").eq("id", event.program_id).maybeSingle();
  if (programError || !program) return null;
  return adults * program.price + children * (program.child_price ?? program.price);
}

/** The sauna session's counterpart of `fileEventTicket`: unpaid only when a discount code leaves nothing to pay. */
export async function fileProgramTicket(input: ProgramTicketInput, { checkout }: { checkout: boolean }): Promise<FiledEventTicket> {
  const parsed = programTicketSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  const people = v.adults + v.children;
  if (v.website) return { data: { reference: "PR-0000", total: 0 }, who: null, people };
  const who = await requester(v);
  if (!who) return UNVERIFIED;

  if (!checkout && paymentsEnabled()) {
    const price = await programTicketPrice(v.eventId, v.adults, v.children);
    if (price === null) return fail(BY_HINT.event_unavailable, "event_unavailable");
    if (price > 0) {
      const discount = await applyStaffDiscountCode(v.discountCode ?? "", "pirtis", price);
      if (!discount.ok) return fail(discount.message, "discount_invalid");
      if (price - (discount.applied?.amount ?? 0) > 0) return fail(PAY_ONLINE, "payment_required");
    }
  }

  // Only the server may file a ticket (ADR-0211).
  const { data, error } = await createAdminClient().rpc("create_program_ticket", {
    p_user: who.userId ?? undefined,
    p_event_id: v.eventId,
    p_adults: v.adults,
    p_children: v.children,
    p_name: v.customerName,
    p_email: who.email,
    p_phone: who.phone ?? undefined,
    p_discount_code: v.discountCode || undefined,
  });
  if (error) return dbFail(error, BY_HINT.event_full);
  return { data: { reference: data[0].reference, total: data[0].total }, who, people };
}
