import { describe, expect, it } from "vitest";
import type { ParkEventData } from "@/lib/park-events";
import { eventsSchema } from "@/lib/structured-data";

const event = (over: Partial<ParkEventData> = {}): ParkEventData => ({
  key: "e1",
  title: "Pirties vakaras",
  category: "pirtis",
  date: "2026-12-27",
  time: "19:00",
  place: "Pirtis",
  blurb: "Vakaras",
  price: 25,
  cta: { label: "Registruotis" },
  ...over,
});

const first = (e: ParkEventData) => (eventsSchema([e])?.["@graph"] as Record<string, unknown>[])[0];

describe("eventsSchema", () => {
  it("returns null without events", () => {
    expect(eventsSchema([])).toBeNull();
  });

  it("always has an image and leaves out endDate and performer when unknown", () => {
    const item = first(event());
    expect(item.image).toMatch(/\/og\/renginiai\.jpg$/);
    expect(item).not.toHaveProperty("endDate");
    expect(item).not.toHaveProperty("performer");
  });

  it("uses the real end time and the sauna master", () => {
    const item = first(event({ endTime: "22:00", host: "Ignas" }));
    expect(item.endDate).toBe("2026-12-27T22:00:00");
    expect(item.performer).toEqual({ "@type": "Person", name: "Ignas" });
  });

  it("moves the end to the next day when it is past midnight", () => {
    expect(first(event({ time: "22:00", endTime: "01:00" })).endDate).toBe("2026-12-28T01:00:00");
    expect(first(event({ date: "2026-12-31", time: "22:00", endTime: "01:00" })).endDate).toBe("2027-01-01T01:00:00");
  });
});
