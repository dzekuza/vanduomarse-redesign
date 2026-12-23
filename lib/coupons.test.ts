import { describe, expect, it } from "vitest";
import { couponCoversActivity, couponPayment, looksLikeCouponCode } from "@/lib/coupons";

describe("looksLikeCouponCode", () => {
  it("accepts a coupon code however it is typed", () => {
    expect(looksLikeCouponCode("AAAABBBB222A")).toBe(true);
    expect(looksLikeCouponCode(" aaaa-bbbb 222a ")).toBe(true);
  });

  it("refuses other lengths and characters the database never issues", () => {
    expect(looksLikeCouponCode("VASARA10")).toBe(false);
    expect(looksLikeCouponCode("AAAABBBB0001")).toBe(false);
  });
});

describe("couponCoversActivity", () => {
  it("matches the coupon's service to the booking", () => {
    expect(couponCoversActivity("visi", "keturraciai")).toBe(true);
    expect(couponCoversActivity("pirtis", "pirtis")).toBe(true);
    expect(couponCoversActivity("miegas", "nakvyne")).toBe(true);
    expect(couponCoversActivity("pirtis", "nakvyne")).toBe(false);
    expect(couponCoversActivity("kabelis", "pirtis")).toBe(false);
  });
});

describe("couponPayment", () => {
  it("pays up to the balance, the covered price and the total", () => {
    expect(couponPayment(80, 80, 30)).toBe(30);
    expect(couponPayment(80, 80, 100)).toBe(80);
    expect(couponPayment(100, 40, 100)).toBe(40);
    expect(couponPayment(80, 0, 100)).toBe(0);
  });

  it("leaves at least 0,50 EUR for the card when anything is left", () => {
    expect(couponPayment(80, 80, 79.8)).toBe(79.5);
    expect(couponPayment(80, 80, 79.5)).toBe(79.5);
    expect(couponPayment(0.4, 0.4, 0.1)).toBe(0);
  });
});
