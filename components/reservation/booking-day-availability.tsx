import type { ReservationDayDetails } from "./day-cell";

export function bookingDayAvailability(available: boolean, onInk: boolean, accessibleLabel?: string, takenLabel = "Pilna"): ReservationDayDetails {
  const label = available ? "Laisva" : takenLabel;
  const color = onInk
    ? available ? "text-availability-open-on-ink" : "text-rust"
    : available ? "text-availability-open" : "text-rust-ink";
  return {
    label: accessibleLabel ?? label,
    available,
    indicator: (
      // Sized by the day cell like a session day's "18:00 / Liko 19", so the calendars read the same (owner).
      <span className="@container block">
        <span className={`block text-center text-calendar-seats font-bold whitespace-nowrap ${color}`}>{label}</span>
      </span>
    ),
  };
}
