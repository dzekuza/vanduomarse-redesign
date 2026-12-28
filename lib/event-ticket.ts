import "server-only";
import { UNVERIFIED } from "@/lib/phone-verification";
import { BY_HINT, dbFail, fail } from "@/lib/request-errors";
import { requester, type Requester } from "@/lib/request-identity";
import { eventTicketSchema, type EventTicketInput } from "@/lib/request-schema";
import { paymentsEnabled } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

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
    const { data: event, error } = await who.supabase.from("events").select("price").eq("id", v.eventId).maybeSingle();
    if (error) return dbFail(error);
    if ((event?.price ?? 0) > 0) return fail("Ši registracija apmokama internetu. Atnaujinkite puslapį ir bandykite dar kartą.", "payment_required");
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
