import { describe, expect, it } from "vitest";
import { isInstructorOnly } from "./permissions";

describe("isInstructorOnly", () => {
  it("is true for scanning without any event page", () => {
    expect(isInstructorOnly({ isOwner: false, permissions: ["instruktorius"] })).toBe(true);
  });
  it("is false once the role manages Wake, events, quads or the sauna", () => {
    for (const extra of ["apyrankes", "renginiai", "keturraciai", "pirtis"] as const) {
      expect(isInstructorOnly({ isOwner: false, permissions: ["instruktorius", extra] })).toBe(false);
    }
  });
  it("is false for an owner and for a role without scanning", () => {
    expect(isInstructorOnly({ isOwner: true, permissions: ["instruktorius"] })).toBe(false);
    expect(isInstructorOnly({ isOwner: false, permissions: ["klientai"] })).toBe(false);
  });
});
