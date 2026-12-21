import { describe, expect, it } from "vitest";
import { bookedHours, saunaAvailability, saunaBusyAt, externalUnitsOn, freeStartHours, pickableLengths, fullStayNights, saunaBookingAt, saunaHourTaken, stayUnitsOn } from "@/lib/admin/occupancy";
import type { Block, Booking, ExternalBlock, ManagedEvent } from "@/lib/admin/types";
import type { StayType } from "@/lib/cabin";
import { DEFAULT_SAUNA_RATES as RATES, FULL_DAY_HOURS } from "@/lib/sauna";

const booking = (over: Partial<Booking>): Booking => ({
  id: "b",
  reference: "R",
  kind: "pirtis",
  customer: { name: "Test", phone: "", email: "" },
  date: "2026-11-16",
  guests: null,
  extras: [],
  total: 0,
  status: "patvirtinta",
  createdAt: "2026-11-01T00:00:00Z",
  ...over,
});

const cabin: StayType = { id: "namelis-2", kind: "namelis", label: "Namelis", note: "", maxGuests: 2, pricePerNight: 80, pricePerNight2: 80, pricePerNight3: 80, seasons: [], petFee: 0, units: 2, bookableUntil: null, active: true, sortOrder: 0 };

describe("sauna occupancy", () => {
  const sauna = booking({ startHour: 14, hours: 3, saunaId: "s1" });

  it("covers the booked hours only", () => {
    expect(saunaBookingAt([sauna], "2026-11-16", 14)).toBe(sauna);
    expect(saunaBookingAt([sauna], "2026-11-16", 16)).toBe(sauna);
    expect(saunaBookingAt([sauna], "2026-11-16", 17)).toBeUndefined();
    expect(saunaBookingAt([sauna], "2026-11-17", 14)).toBeUndefined();
  });

  it("ignores cancelled bookings", () => {
    expect(saunaBookingAt([{ ...sauna, status: "atsaukta" }], "2026-11-16", 14)).toBeUndefined();
  });

  it("treats staff blocks as taken", () => {
    const block: Block = { id: "x", saunaId: "s1", date: "2026-11-16", hour: 11, reason: "remontas" };
    expect(saunaHourTaken([], [block], "2026-11-16", 11)).toBe(true);
    expect(saunaHourTaken([], [block], "2026-11-16", 12)).toBe(false);
  });

  it("only lists starts where the shortest session fits", () => {
    const starts = freeStartHours([sauna], [], RATES, "2026-11-16");
    expect(starts).not.toContain(14);
    expect(starts).not.toContain(13); // 13 + 2 h overlaps 14
    expect(starts).toContain(11);
    expect(starts).toContain(17);
  });
});

describe("sauna busy slots", () => {
  const slot = { id: "x", saunaId: "s1", date: "2026-11-16", startHour: 14, hours: 2, status: "patvirtinta" as const };

  it("covers the booked hours of that sauna only", () => {
    expect(saunaBusyAt([slot], "s1", "2026-11-16", 15)).toBe(slot);
    expect(saunaBusyAt([slot], "s1", "2026-11-16", 16)).toBeUndefined();
    expect(saunaBusyAt([slot], "s2", "2026-11-16", 14)).toBeUndefined();
    expect(saunaBusyAt([{ ...slot, status: "atsaukta" }], "s1", "2026-11-16", 14)).toBeUndefined();
  });
});

describe("stay occupancy", () => {
  const stay = booking({ kind: "namelis", date: "2026-11-16", nights: 2, stayTypeId: "namelis-2", stayUnits: 1 });

  it("counts a unit for each night of the stay, not the check-out day", () => {
    expect(stayUnitsOn([stay], "2026-11-15", "namelis")).toBe(0);
    expect(stayUnitsOn([stay], "2026-11-16", "namelis")).toBe(1);
    expect(stayUnitsOn([stay], "2026-11-17", "namelis")).toBe(1);
    expect(stayUnitsOn([stay], "2026-11-18", "namelis")).toBe(0);
  });

  it("filters by stay type and ignores cancelled stays", () => {
    expect(stayUnitsOn([stay], "2026-11-16", "namelis", "namelis-4")).toBe(0);
    expect(stayUnitsOn([{ ...stay, status: "atsaukta" }], "2026-11-16", "namelis")).toBe(0);
  });

  it("flags nights where every unit is taken", () => {
    const two = [stay, { ...stay, id: "b2", nights: 1 }];
    expect(fullStayNights(two, "2026-11-16", 3, cabin)).toEqual(["2026-11-16"]);
  });

  it("never reports full for unlimited stock", () => {
    expect(fullStayNights([stay], "2026-11-16", 2, { ...cabin, units: null })).toEqual([]);
  });
});

describe("Sirvoy blocks", () => {
  const block = (over: Partial<ExternalBlock>): ExternalBlock => ({ id: "x1", calendarId: "room-1", stayTypeId: "namelis-2", label: "1", startsOn: "2026-11-16", nights: 2, ...over });

  it("counts a room for each night it is taken, not the check-out day", () => {
    const blocks = [block({})];
    expect(externalUnitsOn(blocks, "2026-11-15")).toBe(0);
    expect(externalUnitsOn(blocks, "2026-11-16")).toBe(1);
    expect(externalUnitsOn(blocks, "2026-11-17")).toBe(1);
    expect(externalUnitsOn(blocks, "2026-11-18")).toBe(0);
  });

  it("counts one room once however many of its events overlap, and different rooms separately", () => {
    const blocks = [block({}), block({ id: "x2", startsOn: "2026-11-17", nights: 1 }), block({ id: "x3", calendarId: "room-2", label: "2" })];
    expect(externalUnitsOn(blocks, "2026-11-17")).toBe(2);
    expect(externalUnitsOn(blocks, "2026-11-17", "namelis-4")).toBe(0);
  });

  it("adds to the booking count for cabins only", () => {
    const stay = booking({ kind: "namelis", date: "2026-11-16", nights: 2, stayTypeId: "namelis-2", stayUnits: 1 });
    expect(stayUnitsOn([stay], "2026-11-16", "namelis", "namelis-2", [block({})])).toBe(2);
    expect(stayUnitsOn([stay], "2026-11-16", "kemperis", undefined, [block({})])).toBe(0);
  });

  it("flags nights where bookings and Sirvoy rooms together fill the type", () => {
    const stay = booking({ kind: "namelis", date: "2026-11-16", nights: 1, stayTypeId: "namelis-2", stayUnits: 1 });
    const blocks = [block({ startsOn: "2026-11-16", nights: 2 })];
    expect(fullStayNights([stay], "2026-11-16", 3, { ...cabin, units: 2 }, blocks)).toEqual(["2026-11-16"]);
    expect(fullStayNights([stay], "2026-11-16", 3, { ...cabin, units: 1 }, blocks)).toEqual(["2026-11-16", "2026-11-17"]);
  });
});

describe("whole-day sauna hire", () => {
  const day = "2026-11-16";
  const hourly = Object.keys(RATES.weekdayPrices).map(Number).filter((h) => h < FULL_DAY_HOURS);

  it("offers Visa diena from a start when everything to closing is free", () => {
    const lengths = pickableLengths([], [], RATES, day, RATES.openHour);
    expect(lengths.at(-1)).toBe(FULL_DAY_HOURS);
    expect(lengths.slice(0, -1)).toEqual(hourly.filter((h) => h <= RATES.maxHours));
  });

  it("does not offer it when a later hour is taken", () => {
    const taken: Block = { id: "x", saunaId: "s1", date: day, hour: RATES.closeHour - 1 } as Block;
    expect(pickableLengths([], [taken], RATES, day, RATES.openHour)).not.toContain(FULL_DAY_HOURS);
  });

  it("books from the start to closing", () => {
    expect(bookedHours(RATES, RATES.openHour, FULL_DAY_HOURS)).toBe(RATES.closeHour - RATES.openHour);
    expect(bookedHours(RATES, 14, FULL_DAY_HOURS)).toBe(RATES.closeHour - 14);
    expect(bookedHours(RATES, 14, 3)).toBe(3);
  });
});

describe("one sauna at a time (ADR-0196)", () => {
  const day = "2026-12-22";
  const saunas = [{ id: "malkine", name: "Malkinė" }, { id: "elektrine", name: "Elektrinė" }];
  const electric = booking({ id: "e", date: day, startHour: 17, hours: 3, saunaId: "elektrine" });
  const empty = { bookings: [] as Booking[], blocks: [] as Block[], events: [] as ManagedEvent[], programs: [], saunas };

  it("takes a booking in one sauna out of the other sauna's free starts", () => {
    const wood = saunaAvailability({ ...empty, bookings: [electric] }, "malkine", [day]);
    expect(saunaBookingAt(wood.bookings, day, 18)).toBe(electric);
    expect(freeStartHours(wood.bookings, wood.blocks, RATES, day)).not.toContain(18);
    expect(freeStartHours(wood.bookings, wood.blocks, RATES, day)).toContain(20);
  });

  it("ignores cancelled bookings and stays", () => {
    const cabinStay = booking({ id: "c", kind: "namelis", date: day, startHour: 17, hours: 3 });
    const wood = saunaAvailability({ ...empty, bookings: [{ ...electric, status: "atsaukta" }, cabinStay] }, "malkine", [day]);
    expect(freeStartHours(wood.bookings, wood.blocks, RATES, day)).toContain(18);
  });

  it("keeps staff-closed hours to their own sauna", () => {
    const closed: Block = { id: "x", saunaId: "elektrine", date: day, hour: 12, reason: "remontas" };
    const wood = saunaAvailability({ ...empty, blocks: [closed] }, "malkine", [day]);
    expect(saunaHourTaken(wood.bookings, wood.blocks, day, 12)).toBe(false);
    const electricSide = saunaAvailability({ ...empty, blocks: [closed] }, "elektrine", [day]);
    expect(saunaHourTaken(electricSide.bookings, electricSide.blocks, day, 12)).toBe(true);
  });

  it("closes both saunas while a public session runs in either", () => {
    const session = { id: "s", title: "Seansas", category: "pirtis", date: day, time: "18:00", durationMinutes: 120, place: "Elektrinė", blurb: "", price: 10, capacity: 10, sold: 0, held: 0, published: true, saunaIds: ["elektrine"] } as unknown as ManagedEvent;
    const wood = saunaAvailability({ ...empty, events: [session] }, "malkine", [day]);
    expect(saunaHourTaken(wood.bookings, wood.blocks, day, 19)).toBe(true);
  });
});
