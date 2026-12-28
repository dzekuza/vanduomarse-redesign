/** Referral links (ADR-0213): the code a customer shares and the cookie that remembers it on the friend's device. */

export const REFERRAL_COOKIE = "mm_ref";
export const REFERRAL_DAYS = 30;

/** The code of a link or cookie, upper-cased; null when it cannot be one. */
export function parseReferralCode(value: string | null | undefined): string | null {
  const code = (value ?? "").trim().toUpperCase();
  return /^[0-9A-F]{10}$/.test(code) ? code : null;
}

export const referralPath = (code: string) => `/kvietimas/${code}`;
