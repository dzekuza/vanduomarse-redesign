import { describe, expect, it } from "vitest";
import type { StayType } from "@/lib/cabin";
import type { CabinPageData } from "@/lib/data/public-types";
import { planStay, type StayPick } from "@/lib/reservation";

const cabin: StayType = { id: "namelis-2", kind: "namelis", label: "Namelis", note: "", maxGuests: 2, pricePerNight: 100, pricePerNight2: 80, pricePerNight3: 60, seasons: [], petFee: 20, units: 3, bookableUntil: null, active: true, sortOrder: 0 };
const camper: StayType = { ...cabin, id: "kemperis", kind: "kemperis", petFee: 0, units: null };
const data: CabinPageData = { today: "2026-12-03", stayTypes: [cabin, camper], availability: {} };
const pick = (over: Partial<StayPick>): StayPick => ({ typeId: "namelis-2", nights: 2, units: 2, ...over });

describe("planStay with a pet", () => {
  it("adds the fee once, whatever the nights and units", () => {
    expect(planStay(pick({}), data, "2026-12-10").price).toBe(320);
    expect(planStay(pick({ pet: true }), data, "2026-12-10")).toMatchObject({ pet: true, price: 340 });
  });

  it("drops the pet on a type without a pet fee", () => {
    expect(planStay(pick({ typeId: "kemperis", pet: true }), data, "2026-12-10")).toMatchObject({ pet: false, price: 320 });
  });
});
