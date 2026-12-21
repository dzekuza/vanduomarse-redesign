import { describe, expect, it } from "vitest";
import { bookingOptionsOn, type BookingOptionsSource } from "@/lib/admin/booking-options";
import { freeStartHours, pickableLengths, saunaAvailability, saunaSessionAt, sessionBlocks, sessionUsesSauna } from "@/lib/admin/occupancy";
import type { ManagedEvent } from "@/lib/admin/types";
import { commonOptions } from "@/lib/admin/sauna-group-booking";
import { DEFAULT_SAUNA_RATES, type Sauna } from "@/lib/sauna";

const sauna = (id: string, name: string): Sauna => ({
  id,
  name,
  description: "",
  features: [],
  photos: [],
  rates: { ...DEFAULT_SAUNA_RATES, openHour: 10, closeHour: 22, minHours: 2, maxHours: 4, weekdayPrices: { 2: 160, 3: 210, 4: 240 }, weekendPrices: { 2: 200, 3: 270, 4: 320 } },
  upsellIds: [],
  active: true,
  comingSoon: false,
  sortOrder: 0,
});
const malkine = sauna("malkine", "Malkinė pirtis");
const suomiska = sauna("pirtis-marse", "Suomiška sauna");
const kubilas = sauna("kubilas", "Kubilas");
const saunas = [malkine, suomiska, kubilas];

const session = (over: Partial<ManagedEvent> = {}): ManagedEvent => ({
  id: "s1",
  title: "Abi pirtys",
  category: "pirtis",
  date: "2026-12-12",
  time: "14:00",
  durationMinutes: 120,
  place: "Malkinė pirtis + Suomiška sauna",
  blurb: "",
  price: 25,
  capacity: 10,
  sold: 0,
  held: 0,
  published: true,
  saunaIds: ["malkine", "pirtis-marse"],
  ...over,
});

const data = (events: ManagedEvent[]) => ({ bookings: [], blocks: [], events, programs: [], saunas });

describe("a session in several saunas", () => {
  it("uses each of its saunas, and only those", () => {
    expect(saunas.filter((s) => sessionUsesSauna(session(), s.id, saunas)).map((s) => s.id)).toEqual(["malkine", "pirtis-marse"]);
  });

  it("matches an old row by its place name when it has no ids", () => {
    const old = session({ saunaIds: undefined, place: "Suomiška sauna · Jonas" });
    expect(sessionUsesSauna(old, "pirtis-marse", saunas)).toBe(true);
    expect(sessionUsesSauna(old, "malkine", saunas)).toBe(false);
  });

  it("shows in the grid of each sauna it uses", () => {
    const events = [session()];
    expect(saunaSessionAt(events, [], "2026-12-12", 15, { id: "malkine", saunas })?.id).toBe("s1");
    expect(saunaSessionAt(events, [], "2026-12-12", 15, { id: "pirtis-marse", saunas })?.id).toBe("s1");
    expect(saunaSessionAt(events, [], "2026-12-12", 15, { id: "kubilas", saunas })).toBeUndefined();
  });

  it("closes every one of its saunas the hour before, while it runs and the hour after (a session with places)", () => {
    for (const id of ["malkine", "pirtis-marse"]) {
      expect(sessionBlocks([session()], [], saunas, id).map((b) => b.hour)).toEqual([13, 14, 15, 16]);
    }
    expect(sessionBlocks([session()], [], saunas, "kubilas")).toEqual([]);
    // Without a place limit there is no cleaning hour, but the hour before still counts (ADR-0162); a draft blocks nothing.
    expect(sessionBlocks([session({ capacity: null })], [], saunas, "malkine").map((b) => b.hour)).toEqual([13, 14, 15]);
    expect(sessionBlocks([session({ published: false })], [], saunas, "malkine")).toEqual([]);
  });

  it("takes those hours out of each sauna's free starts", () => {
    const free = (id: string) => {
      const a = saunaAvailability(data([session()]), id, ["2026-12-12"]);
      return freeStartHours(a.bookings, a.blocks, saunas.find((s) => s.id === id)!.rates, "2026-12-12");
    };
    // 2 h minimum: 12:00 would end in the hour before the session (13:00), so 11:00 is the last; the next start after the session and its hour is 17:00.
    expect(free("malkine")).toEqual([10, 11, 17, 18, 19, 20]);
    expect(free("pirtis-marse")).toEqual(free("malkine"));
    // The saunas are used one at a time (ADR-0196): a session in either closes the third one as well.
    expect(free("kubilas")).toEqual(free("malkine"));
  });

  it("limits the staff chooser's free starts in every sauna", () => {
    const source: BookingOptionsSource = { ...data([session()]), stayTypes: [], externalBlocks: [] };
    const out = bookingOptionsOn("2026-12-12", source);
    expect(out.saunas.map((o) => [o.sauna.id, o.freeStarts])).toEqual([["malkine", 6], ["pirtis-marse", 6], ["kubilas", 6]]);
  });
});

describe("several saunas booked together", () => {
  it("offers only the starts and lengths free in every ticked sauna", () => {
    const only = [session({ saunaIds: ["malkine"], place: "Malkinė pirtis" })];
    const per = (id: string) => {
      const a = saunaAvailability(data(only), id, ["2026-12-12"]);
      return a;
    };
    const s = per("malkine");
    const k = per("kubilas");
    const starts = commonOptions([freeStartHours(s.bookings, s.blocks, malkine.rates, "2026-12-12"), freeStartHours(k.bookings, k.blocks, kubilas.rates, "2026-12-12")]);
    expect(starts).toEqual([10, 11, 17, 18, 19, 20]);
    const lengths = commonOptions([pickableLengths(s.bookings, s.blocks, malkine.rates, "2026-12-12", 11), pickableLengths(k.bookings, k.blocks, kubilas.rates, "2026-12-12", 11)]);
    expect(lengths).toEqual([2]);
  });
});
