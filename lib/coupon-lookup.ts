import "server-only";
import type { ActionResult } from "@/app/admin/actions";
import { clientIp } from "@/lib/client-ip";
import { COUPON_CODE_LENGTH, normalizeCode, type CheckedCoupon } from "@/lib/coupons";
import { hashIp } from "@/lib/phone-verification";
import { createAdminClient } from "@/lib/supabase/admin";

const fail = (message: string, code: string) => ({ error: { message, code } });

const CHECK_FAILED = "Nepavyko patikrinti kupono. Bandykite dar kartą.";

/**
 * Looks a gift coupon up by its code; says nothing about unknown, unpaid, spent or expired codes. A visitor who keeps
 * missing is refused for a while: the database counts misses per hashed IP (ADR-0171), so the hash is computed here and
 * the call needs the service role. Every path that takes a coupon code from a visitor goes through this.
 */
export async function lookupCoupon(code: string): Promise<ActionResult<CheckedCoupon>> {
  const normalized = normalizeCode(code);
  if (normalized.length !== COUPON_CODE_LENGTH) return fail("Kodą sudaro 12 simbolių.", "format");

  let lookup;
  try {
    lookup = await createAdminClient().rpc("check_coupon_limited", { p_code: normalized, p_ip_hash: hashIp(await clientIp()) });
  } catch (e) {
    console.error("Coupon check: not configured", e);
    return fail(CHECK_FAILED, "setup");
  }
  const { data, error } = lookup;
  if (error?.hint === "too_many_checks") return fail("Per daug neteisingų kodų. Pabandykite po 10 minučių arba skambinkite.", "rate_limit");
  if (error) return fail(CHECK_FAILED, "db");

  const row = data[0];
  if (!row) return fail("Toks galiojantis kuponas nerastas.", "not_found");
  return { data: { code: normalized, balance: Number(row.balance), service: row.service, expiresAt: row.expires_at, productName: row.product_name } };
}
