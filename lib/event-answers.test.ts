import { describe, expect, it } from "vitest";
import { capacityAndPriceAnswer, largestCapacity, spaceSummary } from "./event-answers";

describe("event page answers", () => {
  it("lists every space the calculator offers with its limit and a PVM price from the sheet", () => {
    const summary = spaceSummary();
    expect(summary).toContain("Kupolas: iki 250 žm.");
    expect(summary).toContain("Restoranas + terasa: iki 45 žm.");
    expect(summary).toContain("Visas parkas: iki 500 žm.");
    expect(summary).toMatch(/nuo 700 €/);
    expect(summary).toContain("minimali sąskaita");
  });

  it("reports the largest space as the page capacity", () => {
    expect(largestCapacity()).toBe(500);
  });

  it("says prices include PVM and points to the calculator", () => {
    expect(capacityAndPriceAnswer()).toContain("su PVM");
    expect(capacityAndPriceAnswer()).toContain("skaičiuoklėje");
  });
});
