import "server-only";
import { CIONGO_APPOINTMENT_URL, ciongoFreeByDay, ciongoMonthIds, parseCiongoMonth, type CiongoMonth } from "@/lib/ciongo-availability";

/** How long a read of CIONGO's calendar is reused (seconds): it is their live booking site, so it is asked rarely. */
const CIONGO_REVALIDATE = 1800;
/** One slow answer must not hold up our pages. */
const CIONGO_TIMEOUT_MS = 8000;
/** Requests to their site at once. */
const CIONGO_CONCURRENCY = 4;
/** Odoo's per-booking limit when the answer doesn't say. */
const FALLBACK_MAX_CAPACITY = 11;
/** Fewest quads a tour departs with: a day with fewer free is as good as full for us, so smaller groups aren't asked. */
const CIONGO_MIN_ASKED = 5;

async function fetchMonth(monthId: number, asked: number): Promise<CiongoMonth> {
  const response = await fetch(CIONGO_APPOINTMENT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", params: { timezone: "Europe/Vilnius", asked_capacity: asked, month_id: monthId } }),
    cache: "force-cache",
    next: { revalidate: CIONGO_REVALIDATE, tags: ["ciongo-availability"] },
    signal: AbortSignal.timeout(CIONGO_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`CIONGO calendar ${response.status}`);
  const body = (await response.json()) as { result?: unknown };
  if (typeof body.result !== "string") throw new Error("CIONGO calendar: unexpected answer");
  return parseCiongoMonth(body.result);
}

/** Runs `tasks` at most `limit` at a time, keeping their order. */
async function pooled<T>(tasks: readonly (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]();
    }
  }));
  return results;
}

type Ask = { month: number; asked: number };

/**
 * Free CIONGO quads per day for `days` (yyyy-mm-dd, ascending), read from their public booking calendar (ADR-0144).
 * Each month is asked for a tour's minimum (5) and Odoo's maximum (11) first; only months with days in between are asked
 * for 6…10 too. Days under 5 count as 0 (no tour fits); days at the maximum are left out (not limiting).
 * Null when the calendar can't be read, so our availability falls back to our own data alone.
 */
export async function getCiongoFreeQuads(days: readonly string[]): Promise<Record<string, number> | null> {
  if (days.length === 0) return {};
  try {
    const months = ciongoMonthIds(days[0], days[days.length - 1]);
    const ask = (asks: Ask[]) => pooled(asks.map(({ month, asked }) => async () => ({ month, asked, result: await fetchMonth(month, asked) })), CIONGO_CONCURRENCY);

    const first = await ask(months.map((month) => ({ month, asked: CIONGO_MIN_ASKED })));
    const maxCapacity = first.find(({ result }) => result.maxCapacity)?.result.maxCapacity ?? FALLBACK_MAX_CAPACITY;
    const top = maxCapacity > CIONGO_MIN_ASKED ? await ask(months.map((month) => ({ month, asked: maxCapacity }))) : [];

    // Months with a day offered for 5 but not for the maximum need the sizes in between.
    const unsettled = months.filter((month) => {
      const atMin = first.find((answer) => answer.month === month)?.result.days ?? {};
      const atTop = top.find((answer) => answer.month === month)?.result.days ?? {};
      return Object.keys(atMin).some((day) => atTop[day] === undefined);
    });
    const middle = await ask(unsettled.flatMap((month) =>
      Array.from({ length: Math.max(0, maxCapacity - CIONGO_MIN_ASKED - 1) }, (_, index) => ({ month, asked: CIONGO_MIN_ASKED + 1 + index }))));

    const bySize = new Map<number, Record<string, number>>();
    for (const { asked, result } of [...first, ...top, ...middle]) bySize.set(asked, { ...bySize.get(asked), ...result.days });
    return ciongoFreeByDay([...bySize].map(([asked, offered]) => ({ asked, days: offered })), maxCapacity, days);
  } catch (error) {
    console.warn("CIONGO availability unavailable:", error instanceof Error ? error.message : error);
    return null;
  }
}
