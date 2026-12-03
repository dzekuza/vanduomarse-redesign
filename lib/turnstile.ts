import "server-only";

/**
 * Cloudflare Turnstile on the login-code forms (ADR-0170): bots must not be able to make the site
 * send SMS or e-mail codes. It is on only when both keys are set, so a half-configured deploy never
 * locks visitors out. The token from the widget works once and is checked here, on the server.
 */

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
/** Cloudflare's documented maximum token length. */
const MAX_TOKEN = 2048;

export const CAPTCHA_FAILED = "Nepavyko patvirtinti, kad esate ne robotas. Bandykite dar kartą.";

export function turnstileOn(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);
}

/** True when the check is off, or Cloudflare accepts the token. Any error refuses: a code costs money. */
export async function captchaPassed(token: unknown, ip: string): Promise<boolean> {
  if (!turnstileOn()) return true;
  if (typeof token !== "string" || !token || token.length > MAX_TOKEN) return false;
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY ?? "", response: token });
  if (ip !== "unknown") body.set("remoteip", ip);
  try {
    const response = await fetch(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(8000) });
    const result = (await response.json()) as { success?: boolean; "error-codes"?: string[] };
    if (result.success === true) return true;
    console.warn("Turnstile refused a token:", result["error-codes"]?.join(", "));
    return false;
  } catch (e) {
    console.error("Turnstile check failed:", e instanceof Error ? e.message : e);
    return false;
  }
}
