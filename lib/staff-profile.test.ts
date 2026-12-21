import { describe, expect, it } from "vitest";
import { staffProfileSchema } from "./staff-profile";

const base = { userId: "3f1c2a9e-8b4d-4c6f-9a1e-2d7b5c8e4f10", name: "Jonas", bio: "" };
const master = { price: 250, minHours: 3, listed: true };
const ok = (input: unknown) => staffProfileSchema.safeParse(input).success;

describe("staffProfileSchema", () => {
  it("takes a profile with or without pirtininkas settings", () => {
    expect(ok(base)).toBe(true);
    expect(ok({ ...base, master })).toBe(true);
  });

  it("keeps the name between 2 and 60 characters after trimming", () => {
    expect(ok({ ...base, name: " J " })).toBe(false);
    expect(ok({ ...base, name: "a".repeat(60) })).toBe(true);
    expect(ok({ ...base, name: "a".repeat(61) })).toBe(false);
  });

  it("limits the description to 600 characters", () => {
    expect(ok({ ...base, bio: "a".repeat(600) })).toBe(true);
    expect(ok({ ...base, bio: "a".repeat(601) })).toBe(false);
  });

  it("checks the price and the shortest session", () => {
    for (const price of [-1, 100001]) expect(ok({ ...base, master: { ...master, price } })).toBe(false);
    for (const minHours of [0, 13, 1.5]) expect(ok({ ...base, master: { ...master, minHours } })).toBe(false);
    expect(ok({ ...base, master: { ...master, price: 100000, minHours: 12 } })).toBe(true);
  });
});
