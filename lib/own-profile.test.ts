import { describe, expect, it } from "vitest";
import { ownProfileSchema } from "./own-profile";

describe("ownProfileSchema", () => {
  it("accepts a name, a description and an empty or valid phone", () => {
    expect(ownProfileSchema.safeParse({ name: "Dovilė Navikienė", bio: "", phone: "", notify: true }).success).toBe(true);
    expect(ownProfileSchema.safeParse({ name: "Dovilė", bio: "Pirtininkė", phone: "+370 612 34567", listed: true, notify: false }).success).toBe(true);
  });

  it("refuses a short name, a long description and a malformed phone", () => {
    expect(ownProfileSchema.safeParse({ name: "D", bio: "", phone: "" }).success).toBe(false);
    expect(ownProfileSchema.safeParse({ name: "Dovilė", bio: "x".repeat(601), phone: "" }).success).toBe(false);
    expect(ownProfileSchema.safeParse({ name: "Dovilė", bio: "", phone: "abc" }).success).toBe(false);
  });
});
