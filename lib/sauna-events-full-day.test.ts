import { describe, expect, it } from "vitest";
import { minutesUntilClose } from "./sauna-events";

describe("minutesUntilClose", () => {
  it("runs from the start until the latest closing hour", () => {
    expect(minutesUntilClose("12:00", [22])).toBe(600);
    expect(minutesUntilClose("10:30", [21, 22])).toBe(690);
  });
  it("is null at or after closing, or without saunas", () => {
    expect(minutesUntilClose("22:00", [22])).toBeNull();
    expect(minutesUntilClose("23:00", [22])).toBeNull();
    expect(minutesUntilClose("12:00", [])).toBeNull();
  });
});
