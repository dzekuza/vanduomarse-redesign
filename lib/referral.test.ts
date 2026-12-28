import { describe, expect, it } from "vitest";
import { parseReferralCode, referralPath } from "@/lib/referral";

describe("referral codes", () => {
  it("accepts a code in any case and refuses anything else", () => {
    expect(parseReferralCode(" ab12cd34ef ")).toBe("AB12CD34EF");
    for (const bad of [undefined, null, "", "AB12", "AB12CD34EG", "AB12CD34EF0", "../paskyra"]) expect(parseReferralCode(bad)).toBeNull();
  });

  it("builds the path a customer shares", () => {
    expect(referralPath("AB12CD34EF")).toBe("/kvietimas/AB12CD34EF");
  });
});
