import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const rpc = vi.fn();
const lookupCoupon = vi.fn();
const settlePayment = vi.fn(async () => undefined);
const sessionCreate = vi.fn();
const couponCreate = vi.fn(async () => ({ id: "stripe-off" }));
const checkDiscountCode = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }), MissingServiceKeyError: class extends Error {} }));
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: () => ({ rpc }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/stripe", () => ({
  MissingStripeKeyError: class extends Error {},
  getStripe: () => ({ checkout: { sessions: { create: sessionCreate, expire: vi.fn() } }, coupons: { create: couponCreate } }),
  paymentsEnabled: () => true,
  siteOrigin: async () => "https://example.test",
  toCents: (euros: number) => Math.round(euros * 100),
}));
vi.mock("@/lib/customer", () => ({ getCustomer: async () => ({ id: "user-1", phone: "+37060000001", email: null, name: "Ana" }) }));
vi.mock("@/lib/file-request", () => ({ fileRequest: async () => ({ data: { reference: "PM-1", total: 80 } }) }));
vi.mock("@/lib/meta-tracking-context", () => ({ trackingMetadata: async () => ({}) }));
vi.mock("@/lib/payment-release", () => ({ closeCheckoutSession: vi.fn(), ownsPayment: vi.fn(), releaseCancelledPayment: vi.fn() }));
vi.mock("@/lib/stripe-events", () => ({ settlePayment: (...a: unknown[]) => settlePayment(...(a as [])) }));
vi.mock("@/lib/coupon-lookup", () => ({ lookupCoupon: (code: string) => lookupCoupon(code) }));
vi.mock("@/app/actions/discount-codes", () => ({ checkDiscountCode: (code: string) => checkDiscountCode(code) }));

const { startReservationCheckout } = await import("@/app/actions/payments");
const { checkCheckoutCode } = await import("@/app/actions/checkout-code");

const CODE = "AAAABBBB222A";
const coupon = { code: CODE, balance: 30, service: "visi", expiresAt: "2027-12-01", productName: "Kuponas" };
const start = (contact: Record<string, unknown> = {}) =>
  startReservationCheckout({ contact: { customerName: "Ana Anaitė", couponCode: CODE, ...contact }, requests: [{ type: "stayBooking", input: {} }] });
const database = (over: Record<string, unknown> = {}) =>
  rpc.mockImplementation(async (name: string) =>
    name in over
      ? over[name]
      : name === "start_payment"
        ? { data: [{ payment_id: "pay-1", amount: 80, items: [{ reference: "PM-1", label: "Nakvynė", amount: 80 }], stripe_session_id: null, customer_email: null }], error: null }
        : { data: null, error: null },
  );
const called = (name: string) => rpc.mock.calls.filter(([n]) => n === name);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  lookupCoupon.mockResolvedValue({ data: coupon });
  sessionCreate.mockResolvedValue({ id: "cs_1", url: "https://stripe.test/pay", expires_at: 1 });
});

describe("startReservationCheckout with a gift coupon", () => {
  it("charges the card only for what the coupon left", async () => {
    database({ redeem_coupon_on_payment: { data: [{ coupon_discount: 30, amount: 50 }], error: null } });
    expect(await start()).toEqual({ data: { url: "https://stripe.test/pay" } });
    expect(called("redeem_coupon_on_payment")[0][1]).toEqual({ p_payment_id: "pay-1", p_user: "user-1", p_code: CODE });
    expect(couponCreate).toHaveBeenCalledWith(expect.objectContaining({ amount_off: 3000, name: "Dovanų kuponas" }));
    expect(settlePayment).not.toHaveBeenCalled();
  });

  it("confirms at once, without Stripe or points, when the coupon covers everything", async () => {
    database({ redeem_coupon_on_payment: { data: [{ coupon_discount: 80, amount: 0 }], error: null } });
    expect(await start({ usePoints: true })).toEqual({ data: { url: "/rezervacija/mokejimas?pid=pay-1" } });
    expect(settlePayment).toHaveBeenCalledWith({ sessionId: "coupon_pay-1", intentId: "", amount: 0, paymentId: "pay-1" });
    expect(called("redeem_points_on_payment")).toHaveLength(0);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it("releases everything and charges nothing when the coupon can no longer pay", async () => {
    database({ redeem_coupon_on_payment: { data: null, error: { hint: "coupon_invalid", message: "x" } } });
    expect(await start()).toMatchObject({ error: { code: "coupon" } });
    expect(called("abandon_payment")).toHaveLength(1);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it("books nothing when the code does not pass the limited check", async () => {
    database();
    lookupCoupon.mockResolvedValue({ error: { message: "Toks galiojantis kuponas nerastas.", code: "not_found" } });
    expect(await start()).toMatchObject({ error: { code: "coupon" } });
    expect(called("start_payment")).toHaveLength(0);
  });
});

describe("checkCheckoutCode", () => {
  it("takes a discount code without looking for a coupon", async () => {
    checkDiscountCode.mockResolvedValue({ data: { code: "VASARA10" } });
    expect(await checkCheckoutCode("vasara10")).toEqual({ data: { kind: "discount", discount: { code: "VASARA10" } } });
    expect(lookupCoupon).not.toHaveBeenCalled();
  });

  it("finds a gift coupon in the same field", async () => {
    checkDiscountCode.mockResolvedValue({ error: { message: "x", code: "not_found" } });
    expect(await checkCheckoutCode("aaaa-bbbb-222a")).toEqual({ data: { kind: "coupon", coupon } });
  });

  it("does not spend a coupon miss on a code that cannot be a coupon", async () => {
    checkDiscountCode.mockResolvedValue({ error: { message: "x", code: "not_found" } });
    expect(await checkCheckoutCode("VASARA99")).toMatchObject({ error: { code: "not_found" } });
    expect(lookupCoupon).not.toHaveBeenCalled();
  });
});
