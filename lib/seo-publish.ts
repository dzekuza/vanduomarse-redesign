import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** Deliveries older (or newer) than this many seconds are refused, so a captured request cannot be replayed later. */
export const SEO_MAX_SKEW_SECONDS = 300;

/** `X-SEO-Signature` is `sha256=` + HMAC-SHA256 over `${X-SEO-Timestamp}.${raw body}` with the shared secret. */
export function verifySeoSignature(input: { secret: string; timestamp: string | null; body: string; signature: string | null; nowMs?: number }): boolean {
  const { secret, timestamp, body, signature, nowMs = Date.now() } = input;
  if (!timestamp || !signature) return false;
  const sent = Number(timestamp);
  if (!Number.isInteger(sent) || Math.abs(nowMs / 1000 - sent) > SEO_MAX_SKEW_SECONDS) return false;
  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`);
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

const text = (max: number) => z.string().max(max);

/** What the dashboard sends. Unknown extra fields (cover, keywords, …) are ignored. */
export const seoEventSchema = z.discriminatedUnion("event", [
  z.object({ event: z.literal("ping") }),
  z.object({
    event: z.literal("post.publish"),
    post: z.object({
      slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80),
      title: z.string().trim().min(1).max(300),
      excerpt: text(2000).nullable(),
      contentHtml: text(400000),
      publishedAt: z.string().datetime({ offset: true }),
    }),
  }),
]);

/** Articles allow h2/h3 only (their sanitiser drops other headings to plain text), so shift the rest. */
export function normalizeHeadings(html: string): string {
  return html.replace(/<(\/?)h1(?=[\s>])/gi, "<$1h2").replace(/<(\/?)h[4-6](?=[\s>])/gi, "<$1h3");
}
