import { describe, expect, it } from "vitest";
import { growDayWindow } from "./day-strip";

describe("growDayWindow", () => {
  const window = { from: -28, to: 56 };

  it("stays as it is away from the edges", () => {
    expect(growDayWindow(window, 28, 7)).toBe(window);
  });

  it("adds earlier days near the left edge", () => {
    expect(growDayWindow(window, 3, 7)).toEqual({ from: -56, to: 56 });
  });

  it("adds later days near the right edge", () => {
    expect(growDayWindow(window, 72, 7)).toEqual({ from: -28, to: 84 });
  });
});
