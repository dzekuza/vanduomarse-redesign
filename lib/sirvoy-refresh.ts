import "server-only";
import { syncExternalCalendars } from "@/lib/external-sync";

const FRESH_MS = 60_000;

export interface SirvoyRefresh {
  at: Date;
  synced: number;
  failed: number;
}

let latest: { startedAt: number; run: Promise<SirvoyRefresh | null> } | null = null;

async function read(): Promise<SirvoyRefresh | null> {
  try {
    const { synced, failed } = await syncExternalCalendars();
    return { at: new Date(), synced, failed };
  } catch (e) {
    console.error("Sirvoy refresh failed", e);
    return null;
  }
}

/**
 * Reads the Sirvoy room feeds before a page shows availability. Visits within a minute share one read, so page loads
 * cannot hammer Sirvoy (per server instance). Null when the feeds could not be listed; the stored blocks then stand.
 */
export function refreshSirvoyBlocks(): Promise<SirvoyRefresh | null> {
  if (!latest || Date.now() - latest.startedAt > FRESH_MS) latest = { startedAt: Date.now(), run: read() };
  return latest.run;
}
