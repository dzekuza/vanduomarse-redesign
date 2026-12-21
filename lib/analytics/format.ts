import { changePercent } from "@/lib/admin/sales-stats";
import type { Metric } from "./types";

const LOCALE = "lt-LT";

export const formatCount = (n: number) => Math.round(n).toLocaleString(LOCALE);

/** 0.0734 -> "7,3 %" */
export const formatShare = (ratio: number) => `${(ratio * 100).toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

/** Average search position, one decimal. */
/** Search Console reports no position when nothing was shown, which arrives as 0. */
export const formatPosition = (n: number) => (n > 0 ? formatPositionValue(n) : "Nėra duomenų");
const formatPositionValue = (n: number) => n.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export interface Delta {
  /** Rounded % change; null when the previous window had nothing to compare with. */
  percent: number | null;
  tone: "good" | "bad" | "flat";
  label: string;
}

/**
 * Change against the previous window. `lowerIsBetter` flips the colour for search position, where a smaller
 * number is an improvement.
 */
export function describeDelta({ current, previous }: Metric, lowerIsBetter = false): Delta {
  // A zero here means "no data" (search position), not a perfect score.
  if (lowerIsBetter && (current <= 0 || previous <= 0)) return { percent: null, tone: "flat", label: "Nėra palyginimo" };
  const percent = changePercent(current, previous);
  if (percent === null) return { percent, tone: "flat", label: "Nėra palyginimo" };
  if (percent === 0) return { percent, tone: "flat", label: "0 %" };
  const improved = lowerIsBetter ? percent < 0 : percent > 0;
  return { percent, tone: improved ? "good" : "bad", label: `${percent > 0 ? "+" : ""}${percent} %` };
}

/** "/pirtis" from a full address; anything unparsable is kept as is. */
export function pathOf(address: string): string {
  try {
    const url = new URL(address);
    return `${url.pathname}${url.search}` || "/";
  } catch {
    return address;
  }
}
