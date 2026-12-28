import type { Booking, Purchase, QuadRental, Rider, RiderCard, TourTicket } from "@/lib/admin/types";

/** The service tabs of the Klientai page: which customers have used what. ADR-0214 */
export const CUSTOMER_SEGMENTS = [
  { id: "pirtis", label: "Pirtis" },
  { id: "nameliai", label: "Nameliai" },
  { id: "wake", label: "Wake" },
  { id: "keturraciai", label: "Keturračiai" },
] as const;

export type CustomerSegment = (typeof CUSTOMER_SEGMENTS)[number]["id"];

export interface SegmentData {
  riders: readonly Pick<Rider, "id" | "planId">[];
  riderCards: readonly Pick<RiderCard, "riderId">[];
  purchases: readonly Pick<Purchase, "riderId">[];
  bookings: readonly Pick<Booking, "riderId" | "kind" | "status">[];
  quadRentals: readonly Pick<QuadRental, "riderId" | "status">[];
  tourTickets: readonly Pick<TourTicket, "riderId" | "status">[];
  eventTickets: readonly (Pick<TourTicket, "riderId" | "status" | "eventId">)[];
  events: readonly { id: string; category: string }[];
}

/**
 * Customer ids per tab. A cancelled order does not make someone a customer of that service.
 * Pirtis: a private sauna booking or a sauna session ticket. Nameliai: a cabin or camper booking.
 * Wake: a plan, bracelet, till purchase or training ticket. Keturračiai: a rental or a tour ticket.
 */
export function segmentRiders(data: SegmentData): Record<CustomerSegment, ReadonlySet<string>> {
  const segments: Record<CustomerSegment, Set<string>> = { pirtis: new Set(), nameliai: new Set(), wake: new Set(), keturraciai: new Set() };
  const add = (segment: CustomerSegment, order: { riderId?: string; status?: string }) => {
    if (order.riderId && order.status !== "atsaukta") segments[segment].add(order.riderId);
  };

  for (const b of data.bookings) add(b.kind === "pirtis" ? "pirtis" : "nameliai", b);
  for (const q of data.quadRentals) add("keturraciai", q);
  for (const t of data.tourTickets) add("keturraciai", t);

  const categoryOf = new Map(data.events.map((e) => [e.id, e.category]));
  for (const t of data.eventTickets) {
    const category = categoryOf.get(t.eventId);
    if (category === "pirtis") add("pirtis", t);
    if (category === "akademija") add("wake", t);
  }

  for (const p of data.purchases) add("wake", p);
  for (const c of data.riderCards) add("wake", c);
  for (const r of data.riders) if (r.planId) segments.wake.add(r.id);

  return segments;
}
