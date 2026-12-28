"use server";

import type { ActionResult } from "@/app/admin/actions";
import { couponOrderSchema, type CouponOrderInput } from "@/lib/coupon-schema";
import { normalizeCode, COUPON_CODE_LENGTH, type CheckedCoupon, type RedeemableService, couponApplies } from "@/lib/coupons";
import { openCouponCheckout } from "@/lib/coupon-checkout";
import { SESSION_ID_PATTERN, voucherUrl } from "@/lib/coupon-voucher";
import { sendCouponEmail } from "@/lib/email/send-coupon";
import { clientIp } from "@/lib/client-ip";
import { hashIp } from "@/lib/phone-verification";
import { paymentsEnabled } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Public coupon actions. Their database calls are narrow security definer functions
 * run with the service role (so the per-IP keys cannot be forged); nothing here
 * can read other customers' coupons.
 */

const FAILED = "Nepavyko pateikti užsakymo. Bandykite dar kartą.";

const fail = (message: string, code?: string): { error: { message: string; code?: string } } => ({ error: { message, code } });

export interface CouponOrderResult {
  reference: string;
  amount: number;
  productName: string;
  /** Stripe Checkout. The buyer pays there and the webhook issues the code: no staff step. */
  checkoutUrl: string;
}

export async function createCouponOrder(input: CouponOrderInput): Promise<ActionResult<CouponOrderResult>> {
  const parsed = couponOrderSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užsakymo duomenis.", "invalid");
  const v = parsed.data;

  // A bot that filled the honeypot gets a generic failure, and nothing is stored.
  if (v.website) return fail(FAILED, "db");
  // Coupons are bought online only: without Stripe there is nothing to pay with, so no order is stored.
  if (!paymentsEnabled()) return fail("Kuponų pirkimas šiuo metu neveikia. Skambinkite mums ir padėsime.", "setup");

  // Only a hash of the IP is kept, for the per-IP cap on unpaid orders. It is computed here and the order is
  // stored with the service role, so a caller cannot choose its own key; without it no order is stored.
  let ipHash: string;
  try {
    ipHash = hashIp(await clientIp());
  } catch (e) {
    console.error("Coupon order: IP hash unavailable", e);
    return fail(FAILED, "setup");
  }

  const { data, error } = await createAdminClient().rpc("create_coupon_order", {
    p_product_id: v.productId,
    p_buyer_name: v.buyerName,
    p_buyer_email: v.buyerEmail,
    p_buyer_phone: v.buyerPhone,
    p_recipient_name: v.recipientName,
    p_recipient_email: v.recipientEmail,
    p_message: v.message,
    p_ip_hash: ipHash,
    p_discount_code: v.discountCode || undefined,
  });

  if (error) {
    if (error.hint === "product_unavailable") return fail("Šio kupono jau nebeparduodame. Atnaujinkite puslapį.", "unavailable");
    if (error.hint === "discount_invalid") return fail("Nuolaidos kodas negalioja dovanų kuponams.", "discount");
    if (error.hint === "discount_used_up") return fail("Šis nuolaidos kodas jau išnaudotas.", "discount");
    if (error.hint === "below_minimum") return fail("Po nuolaidos suma per maža apmokėjimui (mažiausia 0,50 €).", "discount");
    if (error.hint === "too_many_orders") return fail("Šiuo metu priimame per daug užsakymų. Bandykite vėliau arba skambinkite.", "busy");
    return fail(FAILED, "db");
  }
  const row = data[0];
  // The webhook issues the code and sends the emails once Stripe confirms payment.
  const checkoutUrl = await openCouponCheckout({ id: row.id, reference: row.reference, productName: row.product_name, amount: row.amount, buyerEmail: v.buyerEmail });
  if (!checkoutUrl) {
    // Checkout could not open: drop the order so nothing waits for a payment that cannot happen.
    try {
      await createAdminClient().rpc("abandon_coupon_order", { p_coupon_id: row.id });
    } catch (e) {
      console.error("Coupon order: could not drop the order", row.reference, e);
    }
    return fail("Nepavyko pradėti mokėjimo. Bandykite dar kartą arba skambinkite.", "payment");
  }
  return { data: { reference: row.reference, amount: row.amount, productName: row.product_name, checkoutUrl } };
}

/**
 * Looks a code up; says nothing about unknown, unpaid, spent or expired codes. A visitor who keeps missing is refused
 * for a while: the database counts misses per hashed IP (ADR-0171), so, as for coupon orders, the hash is computed here
 * and the call needs the service role.
 */
export async function checkCheckoutCoupon(code: string): Promise<ActionResult<CheckedCoupon>> {
  const normalized = normalizeCode(code);
  if (normalized.length !== COUPON_CODE_LENGTH) return fail("Kodą sudaro 12 simbolių.", "format");

  const checkFailed = "Nepavyko patikrinti kupono. Bandykite dar kartą.";
  let lookup;
  try {
    lookup = await createAdminClient().rpc("check_coupon_limited", { p_code: normalized, p_ip_hash: hashIp(await clientIp()) });
  } catch (e) {
    console.error("Coupon check: not configured", e);
    return fail(checkFailed, "setup");
  }
  const { data, error } = lookup;
  if (error?.hint === "too_many_checks") return fail("Per daug neteisingų kodų. Pabandykite po 10 minučių arba skambinkite.", "rate_limit");
  if (error) return fail(checkFailed, "db");

  const row = data[0];
  if (!row) return fail("Toks galiojantis kuponas nerastas.", "not_found");
  return { data: { code: normalized, balance: row.balance, service: row.service, expiresAt: row.expires_at, productName: row.product_name } };
}

/** The same lookup for a single-service booking form. */
export async function checkCoupon(code: string, flow: RedeemableService): Promise<ActionResult<CheckedCoupon>> {
  const result = await checkCheckoutCoupon(code);
  if ("error" in result || couponApplies(result.data.service, flow)) return result;
  return fail(flow === "pirtis" ? "Šis kuponas skirtas kitai paslaugai, ne pirčiai." : "Šis kuponas skirtas kitai paslaugai, ne nakvynei.", "wrong_service");
}

/**
 * "Siųsti laišką dar kartą" on the payment page: emails the code to the buyer again (not to the gift recipient, so the
 * button cannot be used to pester a third party). The database allows one send per coupon every 2 minutes.
 */
export async function resendCouponEmail(sessionId: string): Promise<ActionResult<null>> {
  if (typeof sessionId !== "string" || !SESSION_ID_PATTERN.test(sessionId)) return fail("Nuoroda neteisinga.", "invalid");
  const { data, error } = await createAdminClient().rpc("resend_coupon_email", { p_session_id: sessionId });
  if (error) return fail("Nepavyko išsiųsti laiško. Bandykite dar kartą arba skambinkite.", "db");
  const c = data[0];
  if (!c) return fail("Kodas dar neišduotas. Palaukite kelias sekundes.", "not_active");
  if (!c.allowed) return fail(`Laišką ką tik siuntėme. Bandykite po ${c.retry_in} s.`, "rate_limit");

  const sent = await sendCouponEmail({
    to: c.buyer_email,
    buyerName: c.buyer_name,
    recipientName: c.recipient_name,
    message: c.message,
    code: c.code,
    productName: c.product_name,
    faceValue: c.face_value,
    service: c.service,
    expiresAt: c.expires_at,
    voucherUrl: await voucherUrl(sessionId),
  });
  return sent ? { data: null } : fail("Nepavyko išsiųsti laiško. Nukopijuokite kodą iš šio puslapio arba skambinkite.", "email");
}
