import { describe, expect, it } from "vitest";
import type { SaunaPageData } from "@/lib/data/public-types";
import { hourlyStartHours } from "@/lib/reservation";
import { DEFAULT_SAUNA_RATES, type Sauna } from "@/lib/sauna";
import type { SaunaEventData } from "@/lib/sauna-events";

const sauna = (id: string): Sauna => ({
  id,
  name: id,
  description: "",
  features: [],
  photos: [],
  rates: { ...DEFAULT_SAUNA_RATES, weekdayPrices: { 2: 160, 3: 210 }, weekendPrices: { 2: 200, 3: 270 }, minHours: 2, maxHours: 3, openHour: 10, closeHour: 22, turnaroundHours: 1 },
  upsellIds: [],
  active: true,
  comingSoon: false,
  sortOrder: 0,
});

const session = (saunaIds: string[]): SaunaEventData => ({
  key: "s1",
  title: "Seansas",
  host: "Malkinė pirtis + Suomiška sauna",
  date: "2026-12-12",
  time: "14:00",
  minutes: 120,
  pricePerPerson: 25,
  capacity: 10,
  spotsLeft: 10,
  blurb: "",
  programId: null,
  saunaIds,
});

const page = (events: SaunaEventData[]): SaunaPageData => ({
  today: "2026-12-01",
  nowHour: 9,
  saunas: [sauna("malkine"), sauna("pirtis-marse"), sauna("kubilas")],
  comingSoonSaunas: [],
  upsells: [],
  masters: [],
  programs: [],
  // As if the availability RPC had not listed the session (an older database): the events still close the saunas.
  takenBySauna: {},
  events,
});

describe("public private-sauna starts around a multi-sauna session", () => {
  it("closes every sauna the session uses while it runs and the hour after", () => {
    const data = page([session(["malkine", "pirtis-marse"])]);
    for (const id of ["malkine", "pirtis-marse"]) {
      expect(hourlyStartHours(data, data.saunas.find((s) => s.id === id)!, "2026-12-12")).toEqual([10, 11, 12, 17, 18, 19, 20]);
    }
    expect(hourlyStartHours(data, data.saunas[2], "2026-12-12")).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });

  it("closes the main sauna for an old session without ids", () => {
    const data = page([session([])]);
    expect(hourlyStartHours(data, data.saunas[1], "2026-12-12")).toEqual([10, 11, 12, 17, 18, 19, 20]);
    expect(hourlyStartHours(data, data.saunas[0], "2026-12-12")).toHaveLength(11);
  });
});
