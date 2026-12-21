import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { gaDate, groupPages, parseTotals } = await import("./ga4");

describe("gaDate", () => {
  it("adds dashes to GA's compact date", () => {
    expect(gaDate("20261220")).toBe("2026-12-20");
  });
});

describe("parseTotals", () => {
  const row = (name: string, values: number[]) => ({ dimensionValues: [{ value: name }], metricValues: values.map((v) => ({ value: String(v) })) });

  it("splits the two named windows into current and previous", () => {
    const totals = parseTotals([row("previous", [80, 100, 300, 0.5, 4]), row("current", [120, 150, 400, 0.6, 9])]);
    expect(totals.users).toEqual({ current: 120, previous: 80 });
    expect(totals.engagementRate).toEqual({ current: 0.6, previous: 0.5 });
    expect(totals.keyEvents).toEqual({ current: 9, previous: 4 });
  });

  it("treats a window with no data as zero", () => {
    expect(parseTotals(undefined).sessions).toEqual({ current: 0, previous: 0 });
    expect(parseTotals([row("current", [1, 2, 3, 0.1, 0])]).sessions).toEqual({ current: 2, previous: 0 });
  });
});

describe("groupPages", () => {
  it("merges per-customer links into one row and re-ranks", () => {
    const pages = [
      { path: "/rezervacija", views: 2174, users: 646 },
      { path: "/a/abc", views: 7000, users: 1 },
      { path: "/a/def", views: 662, users: 1 },
      { path: "/atsiliepimas/aaaa", views: 737, users: 5 },
      { path: "/pirtis", views: 1188, users: 467 },
    ];
    expect(groupPages(pages).map((p) => [p.path, p.views, p.users])).toEqual([
      ["/a/*", 7662, null],
      ["/rezervacija", 2174, 646],
      ["/pirtis", 1188, 467],
      ["/atsiliepimas/*", 737, null],
    ]);
  });

  it("leaves the bare prefix pages alone and respects the limit", () => {
    const pages = [{ path: "/a/", views: 1, users: 1 }, { path: "/x", views: 5, users: 2 }];
    expect(groupPages(pages, 1)).toEqual([{ path: "/x", views: 5, users: 2 }]);
    expect(groupPages(pages).map((p) => p.path)).toEqual(["/x", "/a/"]);
  });
});
