import "server-only";
import { OMNISEND_API, omnisendConfigured, omnisendHeaders } from "@/lib/omnisend";

/** Where the consent was given, as Omnisend shows it on the contact. */
export const NEWSLETTER_SOURCE = "vanduomarse.lt poraštės naujienlaiškio forma";
const TAGS = ["newsletter", "source: website footer"];

export interface ConsentProof {
  ip?: string | null;
  userAgent?: string | null;
}

/** The `POST /contacts` body: the e-mail subscribed now, with the consent record (ADR-0156). */
export function newsletterContact(email: string, proof: ConsentProof, now = new Date()) {
  const at = now.toISOString();
  return {
    identifiers: [
      {
        type: "email",
        id: email,
        channels: { email: { status: "subscribed", statusChangedAt: at } },
        consent: {
          source: NEWSLETTER_SOURCE,
          createdAt: at,
          ...(proof.ip ? { ip: proof.ip } : {}),
          ...(proof.userAgent ? { userAgent: proof.userAgent.slice(0, 500) } : {}),
        },
      },
    ],
    tags: TAGS,
  };
}

/** Adds or re-subscribes the contact in Omnisend. False when Omnisend is not configured or refused the request. */
export async function subscribeContact(email: string, proof: ConsentProof): Promise<boolean> {
  if (!omnisendConfigured()) return false;
  try {
    const res = await fetch(`${OMNISEND_API}/contacts`, {
      method: "POST",
      headers: omnisendHeaders(),
      body: JSON.stringify(newsletterContact(email, proof)),
    });
    if (!res.ok) console.error(`Omnisend newsletter signup failed: HTTP ${res.status}`);
    return res.ok;
  } catch (e) {
    console.error("Omnisend newsletter signup failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Whether the e-mail already receives the newsletter. False when Omnisend cannot say, so a real new signup is never missed. */
export async function isSubscribed(email: string): Promise<boolean> {
  if (!omnisendConfigured()) return false;
  try {
    const res = await fetch(`${OMNISEND_API}/contacts?${new URLSearchParams({ email })}`, { headers: omnisendHeaders(), cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return false;
    const body = (await res.json()) as { contacts?: { identifiers?: { type: string; channels?: { email?: { status?: string } } }[] }[] };
    return Boolean(body.contacts?.some((c) => c.identifiers?.some((i) => i.type === "email" && i.channels?.email?.status === "subscribed")));
  } catch {
    return false;
  }
}
