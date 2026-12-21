import "server-only";
import { describeGoogleError, googlePost } from "./google-api";
import { googleCredentials, missingGoogleEnv } from "./google-auth";
import { fillDays } from "./range";
import type { Metric, Range, SeriesPoint, SourceResult } from "./types";

/**
 * Google Search Console (Search Analytics). Needs `GSC_SITE_URL` exactly as Search Console lists the property:
 * `sc-domain:vanduomarse.lt` for a domain property, or `https://www.vanduomarse.lt/` for a URL-prefix one.
 */

export interface GscRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscReport {
  clicks: Metric;
  impressions: Metric;
  /** 0 to 1 */
  ctr: Metric;
  /** Average position; lower is better. */
  position: Metric;
  daily: SeriesPoint[];
  queries: GscRow[];
  pages: GscRow[];
}

interface ApiRow {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
}
interface Answer {
  rows?: ApiRow[];
}

const toRow = (row: ApiRow): GscRow => ({ key: row.keys?.[0] ?? "", clicks: row.clicks ?? 0, impressions: row.impressions ?? 0, ctr: row.ctr ?? 0, position: row.position ?? 0 });

/** Search Console is final about two days behind and counts days in Pacific Time, so its window ends three days back. */
export const GSC_LAG_DAYS = 3;

export async function fetchSearchConsole(range: Range): Promise<SourceResult<GscReport>> {
  const siteUrl = process.env.GSC_SITE_URL?.trim();
  const missing = [...missingGoogleEnv(), ...(siteUrl ? [] : ["GSC_SITE_URL"])];
  if (!googleCredentials() || !siteUrl) return { status: "not-configured", missing };

  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
  const query = (period: { start: string; end: string }, extra: object = {}) =>
    googlePost<Answer>(endpoint, { startDate: period.start, endDate: period.end, ...extra });

  try {
    const [now, before, daily, queries, pages] = await Promise.all([
      query(range.current),
      query(range.previous),
      query(range.current, { dimensions: ["date"], rowLimit: 366 }),
      query(range.current, { dimensions: ["query"], rowLimit: 10 }),
      query(range.current, { dimensions: ["page"], rowLimit: 10 }),
    ]);
    const total = (answer: Answer) => answer.rows?.[0] ?? {};
    const pair = (pick: (row: ApiRow) => number | undefined): Metric => ({ current: pick(total(now)) ?? 0, previous: pick(total(before)) ?? 0 });
    return {
      status: "ok",
      data: {
        clicks: pair((r) => r.clicks),
        impressions: pair((r) => r.impressions),
        ctr: pair((r) => r.ctr),
        position: pair((r) => r.position),
        daily: fillDays(range.current, (daily.rows ?? []).map((row) => ({ date: row.keys?.[0] ?? "", value: row.clicks ?? 0 }))),
        queries: (queries.rows ?? []).map(toRow),
        pages: (pages.rows ?? []).map(toRow),
      },
    };
  } catch (error) {
    return { status: "error", message: describeGoogleError(error, "Search Console → Nustatymai → Naudotojai ir leidimai: pridėkite paslaugos el. paštą.") };
  }
}
