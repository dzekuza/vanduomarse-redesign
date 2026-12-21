import { describe, expect, it } from "vitest";
import { fullyBooked, takenSpaceIds, takenVenues } from "./booked-spaces";

const booked = {
  "2026-12-11": ["kupolas-svente", "restoranas"],
  "2026-12-12": ["terasa"],
  "2027-01-16": ["kupolas-corona"],
};

describe("takenSpaceIds", () => {
  it("is empty without a date", () =>
    expect(takenSpaceIds(booked, null).size).toBe(0));
  it("reads one day", () =>
    expect([...takenSpaceIds(booked, "2026-12-11")]).toEqual([
      "kupolas-svente",
      "restoranas",
    ]));
  it("joins every day of a multi-day event", () =>
    expect(
      [...takenSpaceIds(booked, "2026-12-10", "2026-12-12")].sort(),
    ).toEqual(["kupolas-svente", "restoranas", "terasa"]));
});

describe("takenVenues", () => {
  const ids = (from: string) =>
    takenVenues(takenSpaceIds(booked, from)).map((v) => v.id);
  it("maps a variant to its venue and takes the whole park", () =>
    expect(ids("2026-12-11")).toEqual(["kupolas", "restoranas", "parkas"]));
  it("takes both venues a combined space spans", () =>
    expect(ids("2027-01-16")).toEqual(["kupolas", "corona", "parkas"]));
  it("takes nothing on a free day", () =>
    expect(ids("2026-12-20")).toEqual([]));
});

describe("fullyBooked", () => {
  it("needs every venue", () => {
    expect(
      fullyBooked(takenVenues(new Set(["kupolas-svente", "restoranas"]))),
    ).toBe(false);
    expect(
      fullyBooked(
        takenVenues(
          new Set(["kupolas-seminaras", "terasa", "corona", "restoranas"]),
        ),
      ),
    ).toBe(true);
  });
  it("is full when the whole park is hired", () => {
    // The database expands a whole-park hire to every space.
    expect(
      fullyBooked(
        takenVenues(
          new Set([
            "terasa",
            "kupolas-svente",
            "kupolas-seminaras",
            "kupolas-corona",
            "corona",
            "restoranas",
            "parkas",
            "parkas-wake",
          ]),
        ),
      ),
    ).toBe(true);
  });
});
