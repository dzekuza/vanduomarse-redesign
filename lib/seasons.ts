/** Date ranges with their own prices, shared by stay types (`stay_type_seasons`) and saunas (`sauna_seasons`). */
export interface SeasonRange {
  /** First day, yyyy-mm-dd. */
  startsOn: string;
  /** Last day, yyyy-mm-dd, inclusive. */
  endsOn: string;
}

export const MAX_SEASONS = 24;

const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** Whole days from one yyyy-mm-dd to another (0 on the same day). */
export const daysBetween = (from: string, to: string): number => Math.round((utc(to) - utc(from)) / 86_400_000);

/** The yyyy-mm-dd `days` after `day`. */
export const addDays = (day: string, days: number): string => new Date(utc(day) + days * 86_400_000).toISOString().slice(0, 10);

/** Days in a season, both ends included. */
export const seasonDays = (s: SeasonRange): number => daysBetween(s.startsOn, s.endsOn) + 1;

/**
 * The season that prices a day, if any. Seasons may nest (Christmas inside the winter season): the shortest one
 * containing the day wins, a tie goes to the later start. The database picks the same way.
 */
export function shortestSeasonOn<T extends SeasonRange>(seasons: readonly T[] | undefined, day: string): T | undefined {
  let best: T | undefined;
  for (const s of seasons ?? []) {
    if (s.startsOn > day || day > s.endsOn) continue;
    if (!best || seasonDays(s) < seasonDays(best) || (seasonDays(s) === seasonDays(best) && s.startsOn > best.startsOn)) best = s;
  }
  return best;
}

const inside = (a: SeasonRange, b: SeasonRange) => b.startsOn <= a.startsOn && a.endsOn <= b.endsOn;
const sameDates = (a: SeasonRange, b: SeasonRange) => a.startsOn === b.startsOn && a.endsOn === b.endsOn;

/**
 * Why a set of seasons cannot be saved, or null when it can: two seasons may not have the same dates, and two that
 * overlap must nest (one wholly inside the other), so it is always clear which one prices a day.
 */
export function seasonsProblem(seasons: readonly SeasonRange[]): string | null {
  for (let i = 0; i < seasons.length; i++) {
    for (let j = i + 1; j < seasons.length; j++) {
      const a = seasons[i];
      const b = seasons[j];
      if (sameDates(a, b)) return `Du sezonai turi tas pačias datas (${a.startsOn} - ${a.endsOn}).`;
      const overlap = a.startsOn <= b.endsOn && b.startsOn <= a.endsOn;
      if (overlap && !inside(a, b) && !inside(b, a)) return `Sezonai ${a.startsOn} - ${a.endsOn} ir ${b.startsOn} - ${b.endsOn} kertasi. Trumpesnis sezonas turi būti visas ilgesniojo viduje.`;
    }
  }
  return null;
}

/** Length of a season row being edited and whether it sits inside another row; null until both dates are valid. */
export function seasonRowInfo(rows: readonly SeasonRange[], i: number): { days: number; nested: boolean } | null {
  const s = rows[i];
  if (!s?.startsOn || !s.endsOn || s.endsOn < s.startsOn) return null;
  return { days: seasonDays(s), nested: rows.some((o, j) => j !== i && o.startsOn && o.endsOn && inside(s, o) && !sameDates(s, o)) };
}

/** "1 diena", "21 diena", "2 dienos", "10 dienų". */
export function daysLabel(n: number): string {
  const tens = n % 100;
  const ones = n % 10;
  if (ones === 0 || (tens > 10 && tens < 20)) return `${n} dienų`;
  return `${n} ${ones === 1 ? "diena" : "dienos"}`;
}
