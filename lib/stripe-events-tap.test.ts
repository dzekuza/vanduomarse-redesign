import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

vi.mock("server-only", () => ({}));

const rpc = vi.fn();
const notifyPaymentReceived = vi.fn(async () => undefined);
const notifyDuplicatePayment = vi.fn(async () => undefined);
const reportPurchase = vi.fn(async () => undefined);
const reportOmnisend = vi.fn(async () => undefined);

vi.mock("@/lib/coupon-payment", () => ({ couponIdOf: () => undefined, onCouponPaid: vi.fn(), onCouponRefund: vi.fn(), onCouponSessionClosed: vi.fn() }));
vi.mock("@/lib/plan-payment", () => ({
  planOrderIdOf: () => undefined,
  planPassIdOf: () => undefined,
  planPassPartOf: () => "pirmas",
  onPlanOrderPaid: vi.fn(),
  onPlanPassPaid: vi.fn(),
  onPlanOrderRefund: vi.fn(),
  onPlanSessionClosed: vi.fn(),
}));
vi.mock("@/lib/meta-purchase", () => ({ reportPurchaseFromWebhook: () => reportPurchase() }));
vi.mock("@/lib/omnisend-order", () => ({ reportOrderToOmnisend: () => reportOmnisend() }));
vi.mock("@/lib/notify", () => ({ notifyPaymentReceived: (...a: unknown[]) => notifyPaymentReceived(...(a as [])), notifyDuplicatePayment: (...a: unknown[]) => notifyDuplicatePayment(...(a as [])) }));
vi.mock("@/lib/payment-notice", () => ({ loadCouponPaid: async () => 0, loadPaidRequests: async () => [] }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));

const { handleStripeEvent } = await import("@/lib/stripe-events");

const PAYMENT = "6f1c2b3a-4d5e-4f60-8a7b-9c0d1e2f3a4b";
const intentEvent = (metadata: Record<string, string>) =>
  ({ type: "payment_intent.succeeded", data: { object: { id: "pi_tap_1", amount_received: 4250, metadata } } }) as unknown as Stripe.Event;
const paid = (over: Record<string, unknown> = {}) => ({ data: [{ payment_id: PAYMENT, newly_paid: true, duplicate: false, needs_review: false, refs: ["PM-1"], amount: 42.5, phone: null, confirmed: true, ...over }], error: null });

beforeEach(() => vi.clearAllMocks());

describe("Stripe webhook: Tap to Pay (ADR-0167)", () => {
  it("settles a card-present intent by its payment id and tells the customer once", async () => {
    rpc.mockImplementation(async (name: string) => (name === "complete_payment" ? paid() : { data: null, error: null }));
    await handleStripeEvent(intentEvent({ source: "tap_to_pay", payment_id: PAYMENT }));
    expect(rpc).toHaveBeenCalledWith("complete_payment", { p_session_id: "tap_pi_tap_1", p_payment_intent: "pi_tap_1", p_amount: 42.5, p_payment_id: PAYMENT });
    expect(notifyPaymentReceived).toHaveBeenCalledTimes(1);
    // An in-person sale has no Checkout Session, so it is not sent to Meta or Omnisend.
    expect(reportPurchase).not.toHaveBeenCalled();
    expect(reportOmnisend).not.toHaveBeenCalled();
  });

  it("does not text again when Stripe repeats the event", async () => {
    rpc.mockImplementation(async (name: string) => (name === "complete_payment" ? paid({ newly_paid: false }) : { data: null, error: null }));
    await handleStripeEvent(intentEvent({ source: "tap_to_pay", payment_id: PAYMENT }));
    expect(notifyPaymentReceived).not.toHaveBeenCalled();
  });

  it("ignores intents that did not come from Tap to Pay (Checkout ones fire this event too)", async () => {
    await handleStripeEvent(intentEvent({ payment_id: PAYMENT }));
    expect(rpc).not.toHaveBeenCalled();
  });

  it("ignores a tap intent whose payment id is missing, without failing the webhook", async () => {
    await expect(handleStripeEvent(intentEvent({ source: "tap_to_pay" }))).resolves.toBeUndefined();
    expect(rpc).not.toHaveBeenCalled();
  });
});
