import type { Period, Range, SeriesPoint } from "./types";

export const RANGE_OPTIONS = [7, 28, 90] as const;
export type RangeDays = (typeof RANGE_OPTIONS)[number];
export const DEFAULT_RANGE: RangeDays = 28;

export const parseRangeDays = (value: string | undefined): RangeDays => {
  const days = Number(value);
  return (RANGE_OPTIONS as readonly number[]).includes(days) ? (days as RangeDays) : DEFAULT_RANGE;
};

const DAY_MS = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * The window ending `lagDays` before today (UTC) and the one before it. Google Analytics is current up to
 * yesterday (lag 1); Search Console trails by about two days and dates in Pacific Time (lag 3 stays clear of a still-open day).
 */
export function buildRange(days: number, now: Date = new Date(), lagDays = 1): Range {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const end = today - lagDays * DAY_MS;
  const start = end - (days - 1) * DAY_MS;
  const previousEnd = start - DAY_MS;
  const previousStart = previousEnd - (days - 1) * DAY_MS;
  return {
    days,
    current: { start: iso(new Date(start)), end: iso(new Date(end)) },
    previous: { start: iso(new Date(previousStart)), end: iso(new Date(previousEnd)) },
  };
}

/**
 * One point per calendar day of `period`, zero where the source returned nothing. Analytics and Search Console
 * both leave quiet days out, and a chart that spaces rows by index would draw those gaps as adjacent days.
 */
export function fillDays(period: Period, points: readonly SeriesPoint[]): SeriesPoint[] {
  const byDate = new Map(points.map((p) => [p.date, p.value]));
  const out: SeriesPoint[] = [];
  const end = Date.parse(`${period.end}T00:00:00Z`);
  for (let t = Date.parse(`${period.start}T00:00:00Z`); t <= end; t += DAY_MS) {
    const date = iso(new Date(t));
    out.push({ date, value: byDate.get(date) ?? 0 });
  }
  return out;
}
