import { NextResponse, type NextRequest } from "next/server";
import { paymentIdFromCode } from "@/lib/pay-link";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Short payment link that staff copy (lib/pay-link.ts). Redirects to the payment's open Stripe Checkout; a paid, expired
 * or voided one goes to the payment status page instead. It only reads: a new session is made by staff, never by a visit.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const paymentId = paymentIdFromCode((await params).code);
  if (!paymentId) return redirectTo(new URL("/rezervacija", request.url).toString());

  try {
    const { data, error } = await createAdminClient().rpc("payment_state", { p_payment_id: paymentId });
    if (error) throw error;
    if (!data?.[0]) return redirectTo(new URL("/rezervacija", request.url).toString());
    const sessionId = data[0].stripe_session_id;
    if (sessionId) {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      if (session.status === "open" && session.url) return redirectTo(session.url);
    }
  } catch (e) {
    console.error("Payment link: could not open the checkout", e);
  }
  return redirectTo(new URL(`/rezervacija/mokejimas?pid=${paymentId}`, request.url).toString());
}

/** Never cached: the same link leads elsewhere once the payment is paid or its session has expired. */
function redirectTo(url: string) {
  return NextResponse.redirect(url, { status: 307, headers: { "Cache-Control": "no-store" } });
}
