import {
  fullyBooked,
  takenSpaceIds,
  takenVenues,
  type BookedSpaces,
} from "@/lib/booked-spaces";
import { WHOLE_PARK } from "@/lib/event-pricing";

/** What staff hires leave of one day on the /sventes calendar (ADR-0161); null = no space hired. */
export interface BookedDay {
  /** "Užimta" or, when nothing is left, "Visa diena užimta". */
  title: string;
  /** "Užimta: Kupolas, Restoranas + terasa" for the day's label and dialog. */
  detail: string;
  full: boolean;
}

export function bookedDay(booked: BookedSpaces, key: string): BookedDay | null {
  const venues = takenVenues(takenSpaceIds(booked, key));
  if (!venues.length) return null;
  const full = fullyBooked(venues);
  const names = venues
    .filter((venue) => venue.id !== WHOLE_PARK.id)
    .map((venue) => venue.label)
    .join(", ");
  return {
    title: full ? "Visa diena užimta" : "Užimta",
    detail: full
      ? "Visos šventės erdvės šią dieną jau užimtos."
      : `Jau užimta: ${names}. Kitas erdves dar galima rinktis.`,
    full,
  };
}
