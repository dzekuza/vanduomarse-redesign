/**
 * CIONGO's own quad bookings, read from their public booking calendar (ciongo.lt runs Odoo Appointments; ADR-0144).
 * Odoo answers `POST /appointment/<id>/update_available_slots` with calendar HTML: each bookable day is a
 * `<div id="yyyy-mm-dd" data-available-slots="[…]">` whose slots list the quads free for the asked group size, capped at
 * that size. So asking for 1, 2, … quads and seeing which days stay tells how many are free each day. Pure: the fetching
 * lives in `lib/data/ciongo.ts`.
 */

/** MIDI tour, the route our tours use; MINI and MAXI share the same quads. */
export const CIONGO_APPOINTMENT_URL = "https://www.ciongo.lt/appointment/10/update_available_slots";

export interface CiongoMonth {
  /** Most quads one booking can ask for (`max_resource_capacity`); above it Odoo shows no days at all. */
  maxCapacity: number | null;
  /** Bookable days of the month (yyyy-mm-dd) → most quads free at one start, up to the asked group size. */
  days: Record<string, number>;
}

const ENTITIES: Record<string, string> = { "&#34;": '"', "&quot;": '"', "&#39;": "'", "&amp;": "&", "&lt;": "<", "&gt;": ">" };

function unescapeAttribute(value: string): string {
  return value.replace(/&#34;|&quot;|&#39;|&amp;|&lt;|&gt;/g, (entity) => ENTITIES[entity]);
}

interface OdooSlot {
  available_resources?: unknown[];
}

/** Reads one month of Odoo's slot calendar. Days whose slot data can't be read are left out. */
export function parseCiongoMonth(html: string): CiongoMonth {
  const capacity = /name="max_resource_capacity"\s+value="(\d+)"/.exec(html);
  const days: Record<string, number> = {};
  for (const match of html.matchAll(/<div\s+id="(\d{4}-\d{2}-\d{2})"[^>]*?data-available-slots="([^"]*)"/g)) {
    try {
      const slots = JSON.parse(unescapeAttribute(match[2])) as OdooSlot[];
      const free = Math.max(0, ...slots.map((slot) => slot.available_resources?.length ?? 0));
      if (free > 0) days[match[1]] = Math.max(days[match[1]] ?? 0, free);
    } catch {
      // A day we can't read is treated as unknown, not as full.
    }
  }
  return { maxCapacity: capacity ? Number(capacity[1]) : null, days };
}

/**
 * Free CIONGO quads per day from the answers for group sizes 1…max: a day has as many free as the largest group it was
 * still offered for, and 0 when not offered even for one (booked out or closed). Days offered for the largest group Odoo
 * allows are left out: their real number is unknown, so they don't limit our tours.
 */
export function ciongoFreeByDay(answers: readonly { asked: number; days: Record<string, number> }[], maxCapacity: number, days: readonly string[]): Record<string, number> {
  const free: Record<string, number> = {};
  for (const day of days) {
    const offered = answers.filter(({ days: offeredDays }) => offeredDays[day] !== undefined).map(({ asked }) => asked);
    const most = Math.max(0, ...offered);
    if (most < maxCapacity) free[day] = most;
  }
  return free;
}

/** `month_id` values (0 = this month) that cover the days from `from` to `to`, yyyy-mm-dd. */
export function ciongoMonthIds(from: string, to: string): number[] {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  const count = (ty - fy) * 12 + (tm - fm) + 1;
  return Array.from({ length: Math.max(1, count) }, (_, index) => index);
}
