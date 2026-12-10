import { timingSafeEqual } from "node:crypto";
import { welcomeSubscriber } from "@/lib/newsletter-welcome";
import { loadWebsiteSubscribers } from "@/lib/omnisend-subscribers";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Only new subscribers of the last day are greeted, so the first run does not e-mail the whole existing list. */
const RECENT_MS = 24 * 60 * 60 * 1000;

function authorized(header: string | null, secret: string): boolean {
  const given = Buffer.from(header ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Vercel Cron (vercel.json, every 5 minutes) greets new subscribers (ADR-0180). Pop-up signups happen inside
 * Omnisend, so this is how the site learns of them; footer signups are greeted at once and skipped here.
 * Needs `Authorization: Bearer $CRON_SECRET`; without the secret the route stays closed.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("Newsletter welcome is not configured", { status: 503 });
  if (!authorized(request.headers.get("authorization"), secret)) return new Response("Unauthorized", { status: 401 });

  const subscribers = await loadWebsiteSubscribers();
  if (!subscribers) return new Response("Omnisend unavailable", { status: 502 });

  const since = new Date(Date.now() - RECENT_MS).toISOString();
  let welcomed = 0;
  for (const s of subscribers.filter((s) => s.subscribed && s.subscribedSince >= since)) {
    if (await welcomeSubscriber(s.email, s.sources.includes("popup") ? "popup" : "footer")) welcomed++;
  }
  return Response.json({ welcomed });
}
