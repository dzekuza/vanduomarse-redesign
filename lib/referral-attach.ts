import "server-only";
import { cookies } from "next/headers";
import { parseReferralCode, REFERRAL_COOKIE } from "@/lib/referral";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Marks an unpaid order with the friend who invited the buyer, from the invitation cookie. The database decides at payment
 * whether it earns anything. Never fails the checkout.
 */
export async function attachReferral(order: { paymentId: string } | { planOrderId: string }): Promise<void> {
  try {
    const code = parseReferralCode((await cookies()).get(REFERRAL_COOKIE)?.value);
    if (!code) return;
    const target = "paymentId" in order ? { p_payment_id: order.paymentId } : { p_order_id: order.planOrderId };
    const attach = () => createAdminClient().rpc("attach_referral", { p_code: code, ...target });
    let { error } = await attach();
    // One retry for a passing failure; a lost invitation is better than a blocked checkout.
    if (error) ({ error } = await attach());
    if (error) console.error("Referral: could not be attached", error.message);
  } catch (e) {
    console.error("Referral: could not be attached", e);
  }
}
