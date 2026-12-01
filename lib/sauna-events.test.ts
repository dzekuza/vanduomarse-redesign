import { describe, expect, it } from "vitest";
import {
  LEGACY_SESSION_SAUNA_ID,
  PLACE_MAX_LENGTH,
  placeAttendantSuffix,
  placeVenue,
  saunaSessionLabel,
  saunasNamed,
  sessionBlockedHours,
  sessionSaunaIds,
} from "@/lib/sauna-events";

const saunas = [
  { id: "malkine", name: "Malkinė pirtis" },
  { id: "pirtis-marse", name: "Suomiška sauna" },
  { id: "kubilas", name: "Kubilas" },
];

describe("saunaSessionLabel", () => {
  it("names one sauna, or joins several with a plus", () => {
    expect(saunaSessionLabel(["Malkinė pirtis"])).toBe("Malkinė pirtis");
    expect(saunaSessionLabel(["Malkinė pirtis", "Suomiška sauna"])).toBe("Malkinė pirtis + Suomiška sauna");
  });

  it("keeps an old attendant suffix", () => {
    expect(saunaSessionLabel(["Malkinė pirtis", "Suomiška sauna"], " · Jonas")).toBe("Malkinė pirtis + Suomiška sauna · Jonas");
  });

  it("shortens to the first sauna and a count when the column would overflow", () => {
    const long = ["Labai ilgas pirties pavadinimas numeris vienas", "Kitas labai ilgas pirties pavadinimas", "Trečia"];
    const label = saunaSessionLabel(long, " · Ona");
    expect(label).toBe("Labai ilgas pirties pavadinimas numeris vienas ir dar 2 · Ona");
    expect(label.length).toBeLessThanOrEqual(PLACE_MAX_LENGTH);
  });
});

describe("place parts", () => {
  it("splits the venue from the attendant", () => {
    expect(placeVenue("Malkinė pirtis + Suomiška sauna · Jonas")).toBe("Malkinė pirtis + Suomiška sauna");
    expect(placeAttendantSuffix("Malkinė pirtis · Jonas · vyr.")).toBe(" · Jonas · vyr.");
    expect(placeAttendantSuffix("Malkinė pirtis")).toBe("");
    expect(placeAttendantSuffix(undefined)).toBe("");
  });
});

describe("sessionSaunaIds", () => {
  it("uses the stored ids, without repeats", () => {
    expect(sessionSaunaIds({ saunaIds: ["pirtis-marse", "malkine", "pirtis-marse"], place: "Kubilas" }, saunas)).toEqual(["pirtis-marse", "malkine"]);
  });

  it("falls back to the saunas the place names for an old row (case and spaces ignored)", () => {
    expect(saunasNamed(" malkinė PIRTIS  + Suomiška sauna · Jonas", saunas)).toEqual(["malkine", "pirtis-marse"]);
    expect(sessionSaunaIds({ place: "Suomiška sauna · Jonas" }, saunas)).toEqual(["pirtis-marse"]);
    expect(sessionSaunaIds({ saunaIds: [], place: "Malkinė pirtis" }, saunas)).toEqual(["malkine"]);
  });

  it("falls back to the main sauna when the place names none", () => {
    expect(sessionSaunaIds({ place: "Prie ežero" }, saunas)).toEqual([LEGACY_SESSION_SAUNA_ID]);
  });
});

describe("sessionBlockedHours", () => {
  const session = { date: "2026-12-12", time: "14:00", minutes: 120 };

  it("covers the session's hours on its day, plus the buffer", () => {
    expect(sessionBlockedHours(session, "2026-12-12")).toEqual([14, 15]);
    expect(sessionBlockedHours(session, "2026-12-12", 60)).toEqual([14, 15, 16]);
    expect(sessionBlockedHours(session, "2026-12-13", 60)).toEqual([]);
  });

  it("counts an hour a session only touches", () => {
    expect(sessionBlockedHours({ date: "2026-12-12", time: "12:30", minutes: 60 }, "2026-12-12")).toEqual([12, 13]);
  });

  it("carries a session past midnight into the next day", () => {
    const late = { date: "2026-12-12", time: "22:30", minutes: 120 }; // to 00:30, plus the hour after: 01:30
    expect(sessionBlockedHours(late, "2026-12-12", 60)).toEqual([22, 23]);
    expect(sessionBlockedHours(late, "2026-12-13", 60)).toEqual([0, 1]);
    expect(sessionBlockedHours(late, "2026-12-11", 60)).toEqual([]);
  });

  it("keeps the lead hour before the session free (ADR-0162)", () => {
    // The 6 Dec open day: 12:00-22:00, no places, so no hour after, but 11:00 is taken.
    const openDay = { date: "2026-12-06", time: "12:00", minutes: 600 };
    expect(sessionBlockedHours(openDay, "2026-12-06", 0, 60)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
    expect(sessionBlockedHours(session, "2026-12-12", 60, 60)).toEqual([13, 14, 15, 16]);
  });

  it("carries the lead of a session just after midnight into the day before", () => {
    const early = { date: "2026-12-13", time: "00:30", minutes: 60 };
    expect(sessionBlockedHours(early, "2026-12-12", 0, 60)).toEqual([23]);
    expect(sessionBlockedHours(early, "2026-12-13", 0, 60)).toEqual([0, 1]);
  });
});
