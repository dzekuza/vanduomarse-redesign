import { describe, expect, it } from "vitest";
import { ratesFromValues, ratesSchema, ratesToValues } from "@/components/admin/sauna/rates-schema";
import type { SaunaPageData } from "@/lib/data/public-types";
import { hourlyStartHours } from "@/lib/reservation";
import { allLengths, DEFAULT_SAUNA_RATES, fromPrice, pricesFor, saunaBookingDays, saunaLastDay, sessionPrice, type Sauna, type SaunaRates, type SaunaSeason } from "@/lib/sauna";
import { daysLabel } from "@/lib/seasons";

const TODAY = "2026-12-23";
const spring: SaunaSeason = { id: "5f0c1c1e-0f0e-4c57-9a53-0d2b3f7a1a01", startsOn: "2027-02-01", endsOn: "2027-06-30", weekdayPrices: { 3: 200, 5: 400 }, weekendPrices: { 3: 260 } };
const easter: SaunaSeason = { id: "5f0c1c1e-0f0e-4c57-9a53-0d2b3f7a1a02", startsOn: "2027-03-26", endsOn: "2027-03-29", weekdayPrices: { 3: 500 }, weekendPrices: { 3: 500 } };
const rates: SaunaRates = { ...DEFAULT_SAUNA_RATES, seasons: [spring, easter] };
const sauna = (over: Partial<Sauna> = {}): Sauna => ({
  id: "p", name: "Pirtis", description: "", features: [], photos: [], rates, lastBookableOn: null, upsellIds: [], active: true, comingSoon: false, sortOrder: 0, ...over,
});

describe("sauna season prices", () => {
  it("prices a day from its season, both ends included, else from the base", () => {
    expect(sessionPrice(3, 4, rates, "2027-01-31")).toBe(250); // Sunday before
    expect(sessionPrice(3, 4, rates, "2027-02-01")).toBe(200); // Monday, first day
    expect(sessionPrice(3, 4, rates, "2027-02-05")).toBe(260); // Friday
    expect(sessionPrice(3, 4, rates, "2027-06-30")).toBe(200); // Wednesday, last day
    expect(sessionPrice(3, 4, rates, "2027-07-01")).toBe(220);
    expect(pricesFor(rates)).toBe(rates.weekdayPrices);
  });

  it("takes the shorter season inside a longer one", () => {
    expect(sessionPrice(3, 4, rates, "2027-03-28")).toBe(500);
  });

  it("counts season lengths and prices in the summary", () => {
    expect(allLengths(rates)).toEqual([2, 3, 4, 5]);
    expect(fromPrice({ ...rates, seasons: [{ ...spring, weekdayPrices: { 2: 90 } }] })).toBe(90);
  });
});

describe("how far ahead a sauna is sold", () => {
  const base = { ...DEFAULT_SAUNA_RATES };

  it("stays at 60 days without a date or a season", () => {
    expect(saunaLastDay(sauna({ rates: base }), TODAY)).toBe("2027-02-20");
    expect(saunaBookingDays([sauna({ rates: base })], TODAY)).toBe(60);
  });

  it("reaches the end of the last season, and the owner's date wins", () => {
    expect(saunaLastDay(sauna(), TODAY)).toBe("2027-06-30");
    expect(saunaBookingDays([sauna({ rates: base }), sauna()], TODAY)).toBe(190);
    expect(saunaLastDay(sauna({ lastBookableOn: "2027-05-31" }), TODAY)).toBe("2027-05-31");
    expect(saunaLastDay(sauna({ lastBookableOn: "2029-01-01" }), TODAY)).toBe("2027-12-07");
  });

  it("offers no start after the last day", () => {
    const s = sauna({ lastBookableOn: "2027-05-31" });
    const data: SaunaPageData = { today: TODAY, days: 160, nowHour: 9, saunas: [s], comingSoonSaunas: [], upsells: [], masters: [], programs: [], takenBySauna: {}, events: [] };
    expect(hourlyStartHours(data, s, "2027-05-31").length).toBeGreaterThan(0);
    expect(hourlyStartHours(data, s, "2027-06-01")).toEqual([]);
  });
});

describe("sauna season form", () => {
  const values = ratesToValues(rates);

  it("keeps the seasons through the form", () => {
    expect(ratesFromValues(values).seasons).toEqual([spring, easter]);
    expect(ratesFromValues(values).maxHours).toBe(5);
    expect(ratesSchema.safeParse(values).success).toBe(true);
  });

  it("refuses crossing seasons and a season without prices", () => {
    const crossing = { ...values, seasons: [values.seasons[0], { ...values.seasons[1], endsOn: "2027-07-10" }] };
    expect(ratesSchema.safeParse(crossing).success).toBe(false);
    const empty = { ...values, seasons: [{ ...values.seasons[0], weekendPrices: values.weekendPrices.map(() => null) }] };
    expect(ratesSchema.safeParse(empty).success).toBe(false);
  });

  it("says days the Lithuanian way", () => {
    expect([1, 2, 10, 11, 21, 150].map(daysLabel)).toEqual(["1 diena", "2 dienos", "10 dienų", "11 dienų", "21 diena", "150 dienų"]);
  });
});
