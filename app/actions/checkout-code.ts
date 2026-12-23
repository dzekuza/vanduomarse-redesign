"use server";

import { checkDiscountCode } from "@/app/actions/discount-codes";
import type { ActionResult } from "@/app/admin/actions";
import { lookupCoupon } from "@/lib/coupon-lookup";
import { looksLikeCouponCode, type CheckedCoupon } from "@/lib/coupons";
import type { CheckedDiscount } from "@/lib/discount-codes";

/** What the checkout's one code field found: a promotion, or a gift coupon that pays part of the price. */
export type CheckedCode = { kind: "discount"; discount: CheckedDiscount } | { kind: "coupon"; coupon: CheckedCoupon };

/**
 * The checkout's code field (ADR-0206): the customer does not say which kind of code it is. Discount codes are tried first;
 * only a code shaped like a gift coupon is then looked up as one, so a mistyped discount code does not use up the visitor's
 * allowed coupon misses. Both are checked again when the reservation is paid.
 */
export async function checkCheckoutCode(code: string): Promise<ActionResult<CheckedCode>> {
  const typed = typeof code === "string" ? code : "";
  const discount = await checkDiscountCode(typed);
  if ("data" in discount) return { data: { kind: "discount", discount: discount.data } };
  if (discount.error.code === "db") return discount;
  if (!looksLikeCouponCode(typed)) return { error: { message: "Toks galiojantis kodas nerastas.", code: "not_found" } };

  const coupon = await lookupCoupon(typed);
  if ("data" in coupon) return { data: { kind: "coupon", coupon: coupon.data } };
  return coupon.error.code === "not_found" ? { error: { message: "Toks galiojantis kodas nerastas.", code: "not_found" } } : coupon;
}
