import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { syncExternalCalendars } from "@/lib/external-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Context = { params: Promise<{ key: string }> };

/** Constant-time comparison; null when the key is right, otherwise the answer to send. */
async function refusal({ params }: Context): Promise<Response | null> {
  const secret = process.env.SIRVOY_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook is not configured", { status: 503 });
  const given = Buffer.from((await params).key);
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected) ? null : new Response("Not found", { status: 404 });
}

/** Sirvoy's health check. */
export async function GET(_request: Request, context: Context) {
  return (await refusal(context)) ?? new Response("OK");
}

/**
 * Sirvoy's booking event webhook (new, modified, cancelled, restored). It is only a signal: the body (guest data) is
 * never read or stored, the room iCal feeds are re-read at once instead of at the next 15-minute run. Events may then
 * arrive in any order. Sirvoy gets 200 first; a failed read is repaired by the cron.
 */
export async function POST(_request: Request, context: Context) {
  const refused = await refusal(context);
  if (refused) return refused;
  after(async () => {
    try {
      const { synced, failed } = await syncExternalCalendars();
      console.info("Sirvoy webhook sync", { synced, failed });
    } catch (e) {
      console.error("Sirvoy webhook sync failed", e);
    }
  });
  return new Response("OK");
}
