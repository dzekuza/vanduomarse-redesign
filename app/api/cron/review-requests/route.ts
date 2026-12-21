import { timingSafeEqual } from "node:crypto";
import { inSendWindow, sendReviewRequests } from "@/lib/review-requests";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorized(header: string | null, secret: string): boolean {
  const given = Buffer.from(header ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Vercel Cron (vercel.json, hourly) asks the customers of yesterday's visits for a review (ADR-0165). It only acts
 * between 10:00 and 20:00 Vilnius time, so the first run of the morning sends and later runs retry failed sends.
 * Needs `Authorization: Bearer $CRON_SECRET`; without the secret the route stays closed.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("Review requests are not configured", { status: 503 });
  if (!authorized(request.headers.get("authorization"), secret)) return new Response("Unauthorized", { status: 401 });
  if (!inSendWindow()) return Response.json({ skipped: "outside send window" });

  try {
    return Response.json(await sendReviewRequests());
  } catch (e) {
    console.error("Review requests failed", e);
    return new Response("Review requests failed", { status: 500 });
  }
}
