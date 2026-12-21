/** One reporting window, `start` and `end` as yyyy-mm-dd (inclusive). */
export interface Period {
  start: string;
  end: string;
}

/** The chosen window plus the same-length window right before it, for "vs. previous period". */
export interface Range {
  days: number;
  current: Period;
  previous: Period;
}

/** A value now and in the previous window. */
export interface Metric {
  current: number;
  previous: number;
}

export interface SeriesPoint {
  /** yyyy-mm-dd */
  date: string;
  value: number;
}

/**
 * What one reporting source gives back. A source that is not set up or fails never breaks the page: the
 * other sources still render and this one shows what is missing.
 */
export type SourceResult<T> =
  | { status: "ok"; data: T }
  | { status: "not-configured"; missing: string[] }
  | { status: "error"; message: string };
