"use client";

import { useMemo, useState } from "react";
import { useAdmin } from "../admin-store";
import { buildSales, type SaleFilters } from "@/lib/admin/sales";
import { computeSalesStats } from "@/lib/admin/sales-stats";

const initialFilters = (): SaleFilters => ({
  category: "visos",
  // Cancelled orders are listed with the rest; the money stats count only valid sales.
  state: "visos",
  origin: "visi",
  from: "",
  to: "",
  query: "",
});

/** All sales plus the shared filters and the stats they produce, so the stats block and the Pardavimai table stay in step. */
export function useSales() {
  const { bookings, stayTypes, quadRentals, quadTypes, tourTickets, eventTickets, events, coupons, purchases, riders, spaceBookings, spaces, planPasses } = useAdmin();
  const [filters, setFilters] = useState(initialFilters);
  const all = useMemo(
    () => buildSales({ bookings, stayTypes, quadRentals, quadTypes, tourTickets, eventTickets, events, coupons, purchases, riders, spaceBookings, spaces, planPasses }),
    [bookings, stayTypes, quadRentals, quadTypes, tourTickets, eventTickets, events, coupons, purchases, riders, spaceBookings, spaces, planPasses],
  );
  const stats = useMemo(() => computeSalesStats(all, filters), [all, filters]);
  return { all, filters, setFilters, stats };
}
