import "server-only";
import { describeGoogleError, googlePost } from "./google-api";
import { googleCredentials, missingGoogleEnv } from "./google-auth";
import { fillDays } from "./range";
import type { Metric, Range, SeriesPoint, SourceResult } from "./types";

/** Google Analytics 4 (Data API). Needs `GA4_PROPERTY_ID`, the numeric property id (not the G- measurement id). */

export interface Ga4Channel {
  name: string;
  sessions: number;
  keyEvents: number;
}

export interface Ga4Page {
  path: string;
  views: number;
  users: number;
}

export interface Ga4Report {
  users: Metric;
  sessions: Metric;
  pageViews: Metric;
  /** 0 to 1 */
  engagementRate: Metric;
  keyEvents: Metric;
  daily: SeriesPoint[];
  channels: Ga4Channel[];
  pages: Ga4Page[];
}

interface Row {
  dimensionValues?: { value?: string }[];
  metricValues?: { value?: string }[];
}
interface ReportAnswer {
  rows?: Row[];
}
interface BatchAnswer {
  reports?: ReportAnswer[];
}

const num = (value: string | undefined) => Number(value ?? 0) || 0;
const dim = (row: Row, i = 0) => row.dimensionValues?.[i]?.value ?? "";
const met = (row: Row, i: number) => num(row.metricValues?.[i]?.value);

/** GA's "20261220" to "2026-12-20". */
export const gaDate = (value: string) => `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;

const TOTAL_METRICS = ["activeUsers", "sessions", "screenPageViews", "engagementRate", "keyEvents"] as const;

/** Reads the two-window totals report: rows are named "current" / "previous". */
export function parseTotals(rows: Row[] | undefined): Pick<Ga4Report, "users" | "sessions" | "pageViews" | "engagementRate" | "keyEvents"> {
  const byRange = (name: string) => rows?.find((row) => dim(row) === name);
  const pick = (index: number): Metric => {
    const current = byRange("current");
    const previous = byRange("previous");
    return { current: current ? met(current, index) : 0, previous: previous ? met(previous, index) : 0 };
  };
  return { users: pick(0), sessions: pick(1), pageViews: pick(2), engagementRate: pick(3), keyEvents: pick(4) };
}

export async function fetchGa4(range: Range): Promise<SourceResult<Ga4Report>> {
  const propertyId = process.env.GA4_PROPERTY_ID?.trim();
  const missing = [...missingGoogleEnv(), ...(propertyId ? [] : ["GA4_PROPERTY_ID"])];
  if (!googleCredentials() || !propertyId) return { status: "not-configured", missing };

  const current = { startDate: range.current.start, endDate: range.current.end, name: "current" };
  const previous = { startDate: range.previous.start, endDate: range.previous.end, name: "previous" };
  const window = [{ startDate: range.current.start, endDate: range.current.end }];

  try {
    const answer = await googlePost<BatchAnswer>(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:batchRunReports`, {
      requests: [
        { dateRanges: [current, previous], metrics: TOTAL_METRICS.map((name) => ({ name })) },
        { dateRanges: window, dimensions: [{ name: "date" }], metrics: [{ name: "sessions" }], orderBys: [{ dimension: { dimensionName: "date" } }], keepEmptyRows: true },
        {
          dateRanges: window,
          dimensions: [{ name: "sessionDefaultChannelGroup" }],
          metrics: [{ name: "sessions" }, { name: "keyEvents" }],
          orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
          limit: 8,
        },
        {
          dateRanges: window,
          dimensions: [{ name: "pagePath" }],
          metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
          orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
          limit: 10,
        },
      ],
    });
    const [totals, daily, channels, pages] = answer.reports ?? [];
    return {
      status: "ok",
      data: {
        ...parseTotals(totals?.rows),
        daily: fillDays(range.current, (daily?.rows ?? []).map((row) => ({ date: gaDate(dim(row)), value: met(row, 0) }))),
        channels: (channels?.rows ?? []).map((row) => ({ name: dim(row) || "(nenurodyta)", sessions: met(row, 0), keyEvents: met(row, 1) })),
        pages: (pages?.rows ?? []).map((row) => ({ path: dim(row), views: met(row, 0), users: met(row, 1) })),
      },
    };
  } catch (error) {
    return { status: "error", message: describeGoogleError(error, "Google Analytics → Administravimas → Prieigos valdymas: pridėkite paslaugos el. paštą su „Peržiūrėtojo“ teise.") };
  }
}
