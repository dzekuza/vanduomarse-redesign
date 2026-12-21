import { describe, expect, it } from "vitest";
import { calendarEntries } from "./calendar-entries";
import { buildSales, filterSales, saleBadgeLabel, salesRevenue, type SaleFilters } from "./sales";
import type { Booking } from "./types";

const booking = (id: string, extra: Partial<Booking>): Booking => ({
  id,
  reference: id,
  kind: "pirtis",
  customer: { name: "Test", email: "", phone: "" },
  date: "2027-06-01",
  startHour: 18,
  hours: 2,
  guests: null,
  extras: [],
  total: 100,
  status: "atsaukta",
  createdAt: "2027-05-01T10:00:00Z",
  ...extra,
});

const bookings = [booking("by-customer", { cancelledByCustomer: true }), booking("by-staff", {})];
const filters: SaleFilters = { category: "visos", state: "galiojancios", origin: "visi", from: "", to: "", query: "" };

describe("cancelled by the customer", () => {
  it("stays in the default sales list, labelled, without counting as revenue", () => {
    const sales = buildSales({ bookings, stayTypes: [], quadRentals: [], quadTypes: [], tourTickets: [], eventTickets: [], events: [], coupons: [], purchases: [], riders: [] });
    const shown = filterSales(sales, filters);
    expect(shown.map((s) => s.reference)).toEqual(["by-customer"]);
    expect(saleBadgeLabel(shown[0])).toBe("Atšaukė klientas");
    expect(salesRevenue(shown)).toBe(0);
  });

  it("stays on the calendar; a staff cancellation does not", () => {
    const entries = calendarEntries({ bookings, stayTypes: [], quadRentals: [], quadTypes: [], events: [], externalBlocks: [], spaceBookings: [] });
    expect(entries.map((e) => e.id)).toEqual(["by-customer"]);
  });
});
