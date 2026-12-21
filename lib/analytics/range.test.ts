import { describe, expect, it } from "vitest";
import { buildRange, parseRangeDays } from "./range";

describe("parseRangeDays", () => {
  it("accepts the offered ranges and falls back to 28", () => {
    expect(parseRangeDays("7")).toBe(7);
    expect(parseRangeDays("90")).toBe(90);
    expect(parseRangeDays("5")).toBe(28);
    expect(parseRangeDays(undefined)).toBe(28);
  });
});

describe("buildRange", () => {
  const now = new Date("2026-12-21T10:00:00Z");

  it("ends yesterday and has no gap or overlap with the previous window", () => {
    const range = buildRange(7, now);
    expect(range.current).toEqual({ start: "2026-12-14", end: "2026-12-20" });
    expect(range.previous).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  });

  it("trails further for a lagging source", () => {
    expect(buildRange(7, now, 2).current.end).toBe("2026-12-19");
  });

  it("crosses a year boundary", () => {
    const range = buildRange(28, new Date("2026-01-10T00:00:00Z"));
    expect(range.current).toEqual({ start: "2025-12-13", end: "2026-01-09" });
    expect(range.previous.end).toBe("2025-12-12");
  });
});
