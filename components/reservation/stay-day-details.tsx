import { bookingDayAvailability } from "./booking-day-availability";
import type { ReservationDayDetails } from "./day-cell";

/** A stay day in the same words as every booking calendar ("Laisva" / "Pilna"); screen readers also hear how many are free. */
export function stayAvailabilityDetails(label: string, free: number, capacity?: number, onInk = false): ReservationDayDetails {
  const accessible = capacity === undefined ? (free > 0 ? `${label}: yra vietų` : `${label}: užimta`) : `${label}: laisva ${free} iš ${capacity}`;
  return bookingDayAvailability(free > 0, onInk, accessible);
}
