import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { MIN_CHARGE_EUR, MIN_CHARGE_MESSAGE } from "@/lib/payments";
import { getStripe, paymentsEnabled, toCents } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Tap to Pay on iPhone for the staff app (ADR-0167). Staff open a staff-entered request that is not paid, the app takes
 * the card with Stripe Terminal, and the server only does two things: hands out connection tokens and creates the
 * card-present PaymentIntent of the request's staff payment (`start_staff_payment`, the same payment the payment link
 * uses). The Stripe webhook marks it paid (`payment_intent.succeeded`, see `lib/stripe-events.ts`), like any payment.
 * Staff permission is checked by the caller.
 */

/** Marks the PaymentIntents this file creates, so the webhook can tell them from Checkout ones. */
export const TAP_TO_PAY_SOURCE = "tap_to_pay";

export type TapKind = "booking" | "rental" | "ticket";

type Failure = {
  ok: false;
  message: string;
  code: "setup" | "invalid" | "payment" | "settled";
};

const SETUP: Failure = {
  ok: false,
  message: "Mokėjimas kortele neįjungtas.",
  code: "setup",
};
const PAYMENT_FAILED: Failure = {
  ok: false,
  message: "Nepavyko pradėti mokėjimo kortele.",
  code: "payment",
};

export type TerminalSetup =
  { ok: true; secret: string; locationId: string } | Failure;

/** A short-lived connection token plus the Terminal Location the app connects the phone to. */
export async function createTerminalSetup(): Promise<TerminalSetup> {
  const locationId = process.env.STRIPE_TERMINAL_LOCATION_ID?.trim();
  if (!paymentsEnabled() || !locationId) return SETUP;
  try {
    const token = await getStripe().terminal.connectionTokens.create();
    return { ok: true, secret: token.secret, locationId };
  } catch (e) {
    console.error("Tap to Pay: connection token failed", e);
    return PAYMENT_FAILED;
  }
}

export type TapPayment =
  | {
      ok: true;
      paymentId: string;
      amount: number;
      clientSecret: string;
      paymentIntentId: string;
    }
  | Failure;

interface Payable {
  reference: string;
  status: string;
  source: string;
  paidAt: string | null;
  paymentStatus: string | null;
}

/** The request through the staff member's own session, so row-level security decides whether they may see it. */
async function loadPayable(
  supabase: SupabaseClient<Database>,
  kind: TapKind,
  id: string,
): Promise<Payable | null | "error"> {
  const select = "reference, status, source, paid_at, payments(status)";
  const { data, error } =
    kind === "booking"
      ? await supabase
          .from("bookings")
          .select(select)
          .eq("id", id)
          .maybeSingle()
      : kind === "rental"
        ? await supabase
            .from("quad_rentals")
            .select(select)
            .eq("id", id)
            .maybeSingle()
        : await supabase
            .from("event_tickets")
            .select(select)
            .eq("id", id)
            .maybeSingle();
  if (error) return "error";
  if (!data) return null;
  return {
    reference: data.reference,
    status: data.status,
    source: data.source,
    paidAt: data.paid_at,
    paymentStatus: data.payments?.status ?? null,
  };
}

/** Why a request cannot be charged now, or null. Same rules as the payment link. */
export function tapProblem(r: Payable): Failure | null {
  if (r.source === "svetaine")
    return {
      ok: false,
      message: "Svetainės užklausą apmoka pats klientas.",
      code: "invalid",
    };
  if (r.status === "atsaukta")
    return {
      ok: false,
      message: "Atšauktos rezervacijos apmokėti negalima.",
      code: "invalid",
    };
  if (
    r.paidAt ||
    r.paymentStatus === "apmoketa" ||
    r.paymentStatus === "grazinta"
  )
    return { ok: false, message: "Rezervacija jau apmokėta.", code: "settled" };
  return null;
}

/** The card-present PaymentIntent for the request's open staff payment (started when it has none). */
export async function startTapPayment(
  supabase: SupabaseClient<Database>,
  kind: TapKind,
  id: string,
): Promise<TapPayment> {
  if (!paymentsEnabled()) return SETUP;

  const request = await loadPayable(supabase, kind, id);
  if (request === "error")
    return {
      ok: false,
      message: "Nepavyko nuskaityti rezervacijos.",
      code: "payment",
    };
  if (!request)
    return { ok: false, message: "Rezervacija nerasta.", code: "invalid" };
  const blocked = tapProblem(request);
  if (blocked) return blocked;

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("start_staff_payment", {
    p_refs: [request.reference],
  });
  const payment = data?.[0];
  if (error || !payment) {
    console.error("Tap to Pay: start_staff_payment failed", error);
    return error?.hint === "payment_requests"
      ? {
          ok: false,
          message: "Užklausa nerasta, atšaukta arba jau apmokėta.",
          code: "payment",
        }
      : PAYMENT_FAILED;
  }
  if (payment.amount < MIN_CHARGE_EUR)
    return { ok: false, message: MIN_CHARGE_MESSAGE, code: "payment" };

  try {
    const intent: Stripe.PaymentIntent =
      await getStripe().paymentIntents.create({
        amount: toCents(payment.amount),
        currency: "eur",
        allowed_payment_method_types: ["card_present"],
        capture_method: "automatic",
        description: `Vanduo Marse ${request.reference}`,
        metadata: { payment_id: payment.payment_id, source: TAP_TO_PAY_SOURCE },
      });
    if (!intent.client_secret)
      throw new Error("Stripe returned no client secret");
    return {
      ok: true,
      paymentId: payment.payment_id,
      amount: payment.amount,
      clientSecret: intent.client_secret,
      paymentIntentId: intent.id,
    };
  } catch (e) {
    console.error("Tap to Pay: PaymentIntent failed", e);
    return PAYMENT_FAILED;
  }
}
