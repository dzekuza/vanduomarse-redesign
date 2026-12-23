import { describe, expect, it } from "vitest";
import type { SaunaPageData } from "@/lib/data/public-types";
import { hourlyStartHours, planSauna, sessionRows } from "@/lib/reservation";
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
  days: 60, nowHour: 9,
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
  it("closes every sauna the hour before, while it runs and the hour after", () => {
    const data = page([session(["malkine", "pirtis-marse"])]);
    for (const id of ["malkine", "pirtis-marse"]) {
      expect(hourlyStartHours(data, data.saunas.find((s) => s.id === id)!, "2026-12-12")).toEqual([10, 11, 17, 18, 19, 20]);
    }
    // The saunas are used one at a time (ADR-0196): the third one is closed as well.
    expect(hourlyStartHours(data, data.saunas[2], "2026-12-12")).toEqual([10, 11, 17, 18, 19, 20]);
  });

  it("closes the main sauna for an old session without ids", () => {
    const data = page([session([])]);
    expect(hourlyStartHours(data, data.saunas[1], "2026-12-12")).toEqual([10, 11, 17, 18, 19, 20]);
    expect(hourlyStartHours(data, data.saunas[0], "2026-12-12")).toEqual([10, 11, 17, 18, 19, 20]);
  });
});

describe("sessions without a seat limit (free registration)", () => {
  // As lib/data/public.ts maps a published pirtis event with capacity null and price null.
  const openDay: SaunaEventData = {
    ...session(["malkine", "pirtis-marse"]), key: "open", time: "12:00", minutes: 600,
    pricePerPerson: 0, capacity: undefined, spotsLeft: 0, registration: true,
  };

  it("lists the session as open with unlimited places and no price", () => {
    const [row] = sessionRows(page([openDay]), "2026-12-12");
    expect(row).toMatchObject({ mode: "session", eventId: "open", registration: true, blocked: false, rate: "Nemokamai", seats: "Vietos neribotos", time: "12:00-22:00" });
  });

  it("never becomes a paid ticket in the plan", () => {
    const pick = { programId: null, eventId: "open", children: 0, saunaId: "malkine", startHour: null, hours: 2, extras: {}, masterId: null };
    expect(planSauna(pick, page([openDay]), { day: "2026-12-12", people: 2 })).toMatchObject({ ok: false, price: 0 });
  });
});
