import {
  bookingTypeLabel,
  bookingWhen,
  parseDay,
  quadRentalLabel,
} from "@/lib/admin/format";
import type {
  AdminData,
  BookingStatus,
  Customer,
  SaunaBusySlot,
  TourTicket,
} from "@/lib/admin/types";
import type { EventCategory } from "@/lib/park-events";
import { spaceLabels } from "@/lib/space-booking";
import { dateKey, formatHour } from "@/lib/sauna";

/**
 * The group an entry belongs to: colour, icon and filter chip. Sauna sessions count as `pirtis`,
 * campers as `namelis` and quad tours as `keturraciai`; whether it is an event (with its own
 * tickets) is told by `CalendarEntry.event`.
 */
export type CalendarKind = "pirtis" | "namelis" | "keturraciai" | "renginys";

export const CALENDAR_KINDS: { id: CalendarKind; label: string }[] = [
  { id: "pirtis", label: "Pirtis" },
  { id: "namelis", label: "Apgyvendinimas" },
  { id: "keturraciai", label: "Keturračiai" },
  { id: "renginys", label: "Renginiai" },
];

/** One dated thing from any booking table, in a shape the calendar can lay out. */
export interface CalendarEntry {
  /** Unique across kinds (`kind:id`). */
  key: string;
  /** Source row id (opens its sheet). */
  id: string;
  kind: CalendarKind;
  /** First day, yyyy-mm-dd. */
  date: string;
  /** Last day, inclusive; equals `date` except for multi-night stays. */
  endDate: string;
  /** HH:MM, for sorting and display; empty for all-day stays. */
  time: string;
  title: string;
  detail: string;
  customer: Customer;
  status: BookingStatus;
  /** A cancelled entry is listed only when the customer cancelled it (ADR-0181). */
  cancelledByCustomer?: boolean;
  reference: string;
  /** Set for events: seats taken and the limit (null = unlimited). Their bookings are the event's tickets. */
  event?: {
    sold: number;
    held: number;
    capacity: number | null;
    published: boolean;
  };
  /** A room Sirvoy (Booking.com or the front desk) has taken: read-only, no customer or sheet. */
  external?: true;
  /** An event-space hire (erdvės): opens its own sheet. */
  space?: true;
}

type Source = Pick<
  AdminData,
  | "bookings"
  | "stayTypes"
  | "quadRentals"
  | "quadTypes"
  | "events"
  | "externalBlocks"
  | "spaceBookings"
> &
  Partial<Pick<AdminData, "spaces">>;

const EVENT_KIND: Record<EventCategory, CalendarKind> = {
  pirtis: "pirtis",
  keturratis: "keturraciai",
  vakarai: "renginys",
  akademija: "renginys",
  sventes: "renginys",
};

/** Seats taken out of the limit, e.g. "8/12" (tickets plus places staff set aside); "12 asm." when unlimited. */
export const seatsLabel = (event: NonNullable<CalendarEntry["event"]>) =>
  event.capacity
    ? `${event.sold + event.held}/${event.capacity}`
    : `${event.sold} asm.`;

/** An event's tickets: quad-tour and other event requests share one shape. */
export const ticketsFor = (
  eventId: string,
  ...lists: readonly TourTicket[][]
) => lists.flat().filter((t) => t.eventId === eventId);

const hhmm = (hour: number) => formatHour(hour);

function lastNight(date: string, nights: number): string {
  const d = parseDay(date);
  d.setDate(d.getDate() + Math.max(1, nights) - 1);
  return dateKey(d);
}

/** Every booking and rental that is not cancelled (plus those the customer cancelled themselves), plus every event (its tickets are read with `ticketsFor`), as one flat, date-sorted list. */
export function calendarEntries({
  bookings,
  stayTypes,
  quadRentals,
  quadTypes,
  events,
  externalBlocks,
  spaceBookings,
  spaces = [],
}: Source): CalendarEntry[] {
  const entries: CalendarEntry[] = [];

  for (const b of bookings) {
    if (b.status === "atsaukta" && !b.cancelledByCustomer) continue;
    const stay = b.kind !== "pirtis";
    entries.push({
      key: `booking:${b.id}`,
      id: b.id,
      kind: b.kind === "kemperis" ? "namelis" : b.kind,
      date: b.date,
      endDate: stay ? lastNight(b.date, b.nights ?? 1) : b.date,
      time: b.startHour === undefined ? "" : `${hhmm(b.startHour)}`,
      title: bookingTypeLabel(b, stayTypes),
      detail: bookingWhen(b),
      customer: b.customer,
      status: b.status,
      cancelledByCustomer: b.cancelledByCustomer,
      reference: b.reference,
    });
  }

  for (const r of quadRentals) {
    if ((r.status === "atsaukta" && !r.cancelledByCustomer) || r.tourEventId) continue; // a tour booking is listed inside its departure
    entries.push({
      key: `rental:${r.id}`,
      id: r.id,
      kind: "keturraciai",
      date: r.date,
      endDate: r.date,
      time: hhmm(r.startHour),
      title: quadRentalLabel(r, quadTypes),
      detail: `${hhmm(r.startHour)}-${hhmm(r.startHour + r.hours)}`,
      customer: r.customer,
      status: r.status,
      cancelledByCustomer: r.cancelledByCustomer,
      reference: r.reference,
    });
  }

  for (const s of spaceBookings) {
    if (s.status === "atsaukta") continue;
    entries.push({
      key: `space:${s.id}`,
      id: s.id,
      kind: "renginys",
      date: s.date,
      endDate: s.endDate,
      time: s.startTime,
      title: `Erdvės: ${spaceLabels(s.spaces, spaces)}`,
      detail:
        s.endDate === s.date
          ? `${s.startTime}-${s.endTime}`
          : `${s.startTime} - ${s.endDate.slice(5)} ${s.endTime}`,
      customer: {
        name: [s.customer.name, s.customer.surname].filter(Boolean).join(" "),
        email: s.customer.email,
        phone: s.customer.phone,
      },
      status: s.status,
      reference: "",
      space: true,
    });
  }

  for (const e of events) {
    entries.push({
      key: `event:${e.id}`,
      id: e.id,
      kind: EVENT_KIND[e.category],
      date: e.date,
      endDate: e.date,
      time: e.time,
      title: e.title,
      detail: e.place,
      customer: { name: "", email: "", phone: "" },
      status: "patvirtinta",
      reference: "",
      event: {
        sold: e.sold,
        held: e.held,
        capacity: e.capacity,
        published: e.published,
      },
    });
  }

  for (const b of externalBlocks) {
    const type = stayTypes.find((t) => t.id === b.stayTypeId);
    entries.push({
      key: `external:${b.id}`,
      id: b.id,
      kind: "namelis",
      date: b.startsOn,
      endDate: lastNight(b.startsOn, b.nights),
      time: "",
      title: `${b.bookingNo ? `Sirvoy #${b.bookingNo}` : "Sirvoy"} · ${type?.label ?? "Namelis"}`,
      detail: `Kambarys ${b.label} · ${b.nights} n.`,
      customer: { name: "", email: "", phone: "" },
      status: "patvirtinta",
      reference: b.bookingNo ?? "",
      external: true,
    });
  }

  return entries.toSorted((a, b) =>
    `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`),
  );
}

/** A Pirtininkas sees private sauna bookings only as busy hours, with no customer (ADR-0186). */
export function saunaBusyEntries(slots: readonly SaunaBusySlot[]): CalendarEntry[] {
  return slots
    .filter((b) => b.status !== "atsaukta")
    .map((b) => ({
      key: `busy:${b.id}`,
      id: b.id,
      kind: "pirtis" as const,
      date: b.date,
      endDate: b.date,
      time: hhmm(b.startHour),
      title: "Privatus užsakymas",
      detail: `${hhmm(b.startHour)}-${hhmm(b.startHour + b.hours)}`,
      customer: { name: "", email: "", phone: "" },
      status: b.status,
      reference: "",
    }));
}

/** Entries that touch `day` (a stay counts on every night it covers). */
export const entriesOn = (entries: readonly CalendarEntry[], day: string) =>
  entries.filter((e) => e.date <= day && day <= e.endDate);

/** Monday-first 6x7 grid of day keys covering the month that contains `anchor`. */
export function monthGrid(anchor: Date): { day: string; inMonth: boolean }[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(first.getFullYear(), first.getMonth(), 1 - offset + i);
    return { day: dateKey(d), inMonth: d.getMonth() === anchor.getMonth() };
  });
}

/** The Monday-first week (7 day keys) containing `day`. */
export function weekDays(day: string): string[] {
  const d = parseDay(day);
  const offset = (d.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) =>
    dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset + i)),
  );
}
