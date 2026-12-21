import { parseDay } from "@/lib/admin/format";
import { dateKey } from "@/lib/sauna";

/** How a new sauna session repeats ("Dažnumas"): never, every day, every week until a date, or on dates picked in a calendar. */
export type RepeatMode = "none" | "daily" | "weekly" | "dates";

export const REPEAT_OPTIONS: { id: RepeatMode; label: string }[] = [
  { id: "none", label: "Nekartoti" },
  { id: "daily", label: "Kasdien" },
  { id: "weekly", label: "Kas savaitę" },
  { id: "dates", label: "Pasirinkti datas" },
];

/** The most copies one save makes, so a typo in "iki" cannot flood the calendar. */
export const MAX_REPEATS = 60;

const plusDays = (key: string, n: number) => {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};

interface RepeatInput {
  /** The session being created (yyyy-mm-dd); it is always created and is not part of the result. */
  start: string;
  mode: RepeatMode;
  /** Last day for "daily" and "weekly" (inclusive). */
  until: string;
  /** Days picked for "dates". */
  picked: readonly string[];
}

/** The extra days to create a copy on, oldest first, without the start day and without duplicates. */
export function repeatDays({ start, mode, until, picked }: RepeatInput): string[] {
  if (mode === "none" || !start) return [];
  if (mode === "dates") return [...new Set(picked)].filter((d) => d > start).sort();
  if (!until || until <= start) return [];
  const step = mode === "daily" ? 1 : 7;
  const days: string[] = [];
  for (let day = plusDays(start, step); day <= until && days.length <= MAX_REPEATS; day = plusDays(day, step)) days.push(day);
  return days;
}
