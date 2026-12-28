import { describe, expect, it } from "vitest";
import { checkoutCouponAmount } from "@/lib/coupons";
import { cashShare } from "@/lib/points";
import { cancelPolicy } from "@/lib/request-cancel";

describe("checkoutCouponAmount", () => {
  const sauna = [{ id: "pirtis", price: 45 }];

  it("pays everything the balance covers", () => {
    expect(checkoutCouponAmount({ service: "visi", balance: 50 }, sauna, 45)).toBe(45);
    expect(checkoutCouponAmount({ service: "pirtis", balance: 20 }, sauna, 45)).toBe(20);
  });

  it("never leaves a card charge under 0.50", () => {
    expect(checkoutCouponAmount({ service: "visi", balance: 44.8 }, sauna, 45)).toBe(44.5);
  });

  it("covers only its own service", () => {
    expect(checkoutCouponAmount({ service: "miegas", balance: 50 }, sauna, 45)).toBe(0);
    expect(checkoutCouponAmount({ service: "miegas", balance: 50 }, [{ id: "nakvyne", price: 80 }], 80)).toBe(50);
    expect(checkoutCouponAmount({ service: "kabelis", balance: 50 }, sauna, 45)).toBe(0);
  });
});

describe("a request paid with a coupon", () => {
  it("refunds only the cash share", () => {
    expect(cashShare(45, { amount: 0, pointsDiscount: 0, couponDiscount: 45 })).toBe(0);
    expect(cashShare(45, { amount: 40, pointsDiscount: 0, couponDiscount: 5 })).toBe(40);
  });

  it("keeps the late-cancel rule when nothing was paid by card", () => {
    const request = { status: "patvirtinta", payment: "apmoketa", date: "2027-01-10", startHour: 18, total: 45, cash: 0 } as const;
    expect(cancelPolicy(request, new Date("2027-01-10T08:00:00Z")).state).toBe("late");
    expect(cancelPolicy(request, new Date("2027-01-01T08:00:00Z"))).toEqual({ state: "yes", refund: 0 });
  });
});
