import { describe, expect, it } from "vitest";
import { MAX_REPEATS, repeatDays } from "./session-repeat";

const base = { start: "2026-12-18", until: "", picked: [] as string[] };

describe("repeatDays", () => {
  it("repeats nothing by default", () => {
    expect(repeatDays({ ...base, mode: "none", until: "2026-12-30" })).toEqual([]);
  });

  it("repeats every day after the start up to and including the last day", () => {
    expect(repeatDays({ ...base, mode: "daily", until: "2026-12-21" })).toEqual(["2026-12-19", "2026-12-20", "2026-12-21"]);
  });

  it("repeats every seven days and crosses a month end", () => {
    expect(repeatDays({ ...base, mode: "weekly", until: "2027-01-10" })).toEqual(["2026-12-25", "2027-01-01", "2027-01-08"]);
  });

  it("gives nothing without a usable last day", () => {
    expect(repeatDays({ ...base, mode: "daily", until: "" })).toEqual([]);
    expect(repeatDays({ ...base, mode: "weekly", until: "2026-12-18" })).toEqual([]);
  });

  it("uses the picked days, sorted, unique, and never the start day or earlier", () => {
    expect(repeatDays({ ...base, mode: "dates", picked: ["2026-12-30", "2026-12-18", "2026-12-20", "2026-12-20", "2026-12-01"] })).toEqual(["2026-12-20", "2026-12-30"]);
  });

  it("stops one past the limit so the form can refuse it", () => {
    expect(repeatDays({ ...base, mode: "daily", until: "2030-01-01" })).toHaveLength(MAX_REPEATS + 1);
  });
});
