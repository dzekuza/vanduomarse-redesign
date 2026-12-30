/**
 * Short form of a staff payment link: `<origin>/m/<code>`, where the code is the payment's UUID in base64url (22 characters
 * instead of a Stripe Checkout URL of several hundred). `app/m/[code]/route.ts` sends the visitor on to Stripe.
 */

export function payLinkCode(paymentId: string): string {
  return Buffer.from(paymentId.replaceAll("-", ""), "hex").toString("base64url");
}

/** The payment id behind a code, or null when the code is not one of ours. */
export function paymentIdFromCode(code: string): string | null {
  if (!/^[A-Za-z0-9_-]{22}$/.test(code)) return null;
  const hex = Buffer.from(code, "base64url").toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const shortPayUrl = (origin: string, paymentId: string): string => `${origin}/m/${payLinkCode(paymentId)}`;
