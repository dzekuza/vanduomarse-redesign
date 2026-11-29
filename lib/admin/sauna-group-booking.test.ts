import { describe, expect, it } from "vitest";
import { commonOptions, groupProblem, groupTotals, quoteSaunaGroup, splitGuests, splitTotal } from "@/lib/admin/sauna-group-booking";
import { DEFAULT_SAUNA_RATES, FULL_DAY_HOURS, type Sauna } from "@/lib/sauna";
import type { Upsell } from "@/lib/sauna-upsells";

const sauna = (id: string, name: string, over: Partial<Sauna["rates"]> = {}, upsellIds: string[] = []): Sauna => ({
  id,
  name,
  description: "",
  features: [],
  photos: [],
  rates: {
    ...DEFAULT_SAUNA_RATES,
    weekdayPrices: { 2: 160, 3: 210, 4: 240, 12: 300 },
    weekendPrices: { 2: 200, 3: 270, 4: 320, 12: 400 },
    includedGuests: 10,
    extraGuestFee: 0,
    maxParty: 10,
    minHours: 2,
    maxHours: 12,
    openHour: 10,
    closeHour: 22,
    ...over,
  },
  upsellIds,
  active: true,
  comingSoon: false,
  sortOrder: 0,
});

const malkine = sauna("malkine", "Malkinė pirtis", { weekdayPrices: { 2: 250, 3: 330, 4: 400, 12: 500 }, maxParty: 12 }, ["vanta", "rankslluostis"]);
const suomiska = sauna("pirtis-marse", "Suomiška sauna", { closeHour: 21 }, ["vanta"]);
const upsells: Upsell[] = [
  { id: "vanta", name: "Vanta", description: "", price: 10, unit: "vienetui", maxQty: 10, minHours: null, active: true },
  { id: "rankslluostis", name: "Rankšluosčiai", description: "", price: 3, unit: "asmeniui", maxQty: null, minHours: null, active: true },
];
// 2026-12-15 is a Tuesday: weekday prices.
const request = { date: "2026-12-15", startHour: 12, length: 3, party: 8, extras: {}, upsells };

describe("splitGuests", () => {
  it("splits as evenly as possible, never above a sauna's limit", () => {
    expect(splitGuests(8, [10, 10])).toEqual([4, 4]);
    expect(splitGuests(9, [10, 10])).toEqual([5, 4]);
    expect(splitGuests(15, [12, 4])).toEqual([11, 4]);
  });

  it("refuses fewer people than saunas, or more than they hold", () => {
    expect(splitGuests(1, [10, 10])).toBeNull();
    expect(splitGuests(21, [10, 10])).toBeNull();
    expect(splitGuests(3, [])).toBeNull();
  });
});

describe("splitTotal", () => {
  it("splits in proportion, in cents, adding up exactly", () => {
    expect(splitTotal([330, 210], 540)).toEqual([330, 210]);
    expect(splitTotal([330, 210], 500)).toEqual([305.55, 194.45]);
    const thirds = splitTotal([1, 1, 1], 100);
    expect(thirds).toEqual([33.33, 33.33, 33.34]);
    expect(thirds.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10);
  });

  it("splits equally when every part is 0, and never below 0", () => {
    expect(splitTotal([0, 0], 10)).toEqual([5, 5]);
    expect(splitTotal([100, 50], -5)).toEqual([0, 0]);
  });
});

describe("quoteSaunaGroup", () => {
  it("prices each sauna with its own rates", () => {
    const quote = quoteSaunaGroup([malkine, suomiska], request);
    expect(quote?.lines.map((l) => [l.sauna.id, l.hours, l.guests, l.base])).toEqual([
      ["malkine", 3, 4, 330],
      ["pirtis-marse", 3, 4, 210],
    ]);
    expect(quote?.subtotal).toBe(540);
  });

  it("books a whole day to each sauna's own closing", () => {
    const quote = quoteSaunaGroup([malkine, suomiska], { ...request, startHour: 10, length: FULL_DAY_HOURS });
    expect(quote?.lines.map((l) => [l.hours, l.base])).toEqual([[12, 500], [11, 300]]);
  });

  it("charges a group extra once, on the first sauna that offers it", () => {
    const quote = quoteSaunaGroup([suomiska, malkine], { ...request, extras: { vanta: 2, rankslluostis: 1 } });
    expect(quote?.lines[0].extras.map((x) => [x.upsell.id, x.lineTotal])).toEqual([["vanta", 20]]);
    // Per person for the whole party, on the only sauna that offers it.
    expect(quote?.lines[1].extras.map((x) => [x.upsell.id, x.lineTotal])).toEqual([["rankslluostis", 24]]);
    expect(quote?.subtotal).toBe(210 + 20 + 330 + 24);
  });

  it("is null when the party cannot be split", () => {
    expect(quoteSaunaGroup([malkine, suomiska], { ...request, party: 1 })).toBeNull();
  });

  it("prices a single sauna like the one-sauna form", () => {
    expect(quoteSaunaGroup([suomiska], request)?.subtotal).toBe(210);
  });
});

describe("groupTotals", () => {
  const quote = quoteSaunaGroup([malkine, suomiska], request)!;

  it("charges each row its own price by default", () => {
    expect(groupTotals(quote, {})).toEqual([330, 210]);
  });

  it("splits staff's own price and a discount across the rows", () => {
    expect(groupTotals(quote, { override: 500 })).toEqual([305.55, 194.45]);
    expect(groupTotals(quote, { discount: 54 })).toEqual([297, 189]);
    expect(groupTotals(quote, { override: 40, discount: 100 })).toEqual([0, 0]);
  });
});

describe("groupProblem", () => {
  it("accepts a fitting request", () => {
    expect(groupProblem([malkine, suomiska], { startHour: 12, length: 3, party: 8 })).toBeNull();
  });

  it("needs a sauna, no repeats, and a person per sauna", () => {
    expect(groupProblem([], { startHour: 12, length: 3, party: 8 })).toBe("Pasirinkite bent vieną pirtį.");
    expect(groupProblem([malkine, malkine], { startHour: 12, length: 3, party: 8 })).toBe("Pirtis pasirinkta du kartus.");
    expect(groupProblem([malkine, suomiska], { startHour: 12, length: 3, party: 1 })).toMatch(/bent 2 žm/);
    expect(groupProblem([malkine, suomiska], { startHour: 12, length: 3, party: 23 })).toMatch(/daugiausia 22 žm/);
  });

  it("refuses a time outside any ticked sauna's hours", () => {
    expect(groupProblem([malkine, suomiska], { startHour: 19, length: 3, party: 4 })).toMatch(/Suomiška sauna/);
    expect(groupProblem([malkine], { startHour: 19, length: 3, party: 4 })).toBeNull();
  });
});

describe("commonOptions", () => {
  it("keeps what every list has, in the first list's order", () => {
    expect(commonOptions([[10, 11, 12, 17], [11, 12, 13, 17]])).toEqual([11, 12, 17]);
    expect(commonOptions([])).toEqual([]);
  });
});
