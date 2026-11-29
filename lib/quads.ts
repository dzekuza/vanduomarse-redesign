/**
 * Quad (keturratis) rental. Fleet, settings and rentals live in `public.quad_*`
 * (managed in /admin/keturraciai); guided tours are `events` with category
 * `keturratis`. This module holds the shared types and the pure helpers used by
 * the public rental flow and the admin.
 */

export interface QuadType {
  id: string;
  name: string;
  description: string;
  /** Riders one quad carries (1 or 2). */
  seats: number;
  /** How many of this quad the park owns. */
  units: number;
  /** EUR per quad per hour incl. 21% PVM. */
  pricePerHour: number;
  active: boolean;
}

/** A guided tour product (Mini / Midi / Maxi), booked as one rental of `minUnits`+ quads for `hours`. */
export interface QuadTourRoute {
  id: string;
  name: string;
  kilometres: number;
  hours: number;
  /** Card text such as "Iki 2 val."; the booking uses `hours`. */
  durationLabel: string;
  /** EUR per quad incl. 21% PVM, the same for a driver alone or with a passenger. */
  price: number;
  minUnits: number;
  /** Most customer quads one booking can take (guide quads come on top). */
  maxUnits: number;
  /** From this many quads every quad costs `groupPrice` instead of `price`; null = no group price. */
  groupFrom: number | null;
  groupPrice: number | null;
  /** From this many customer quads the tour takes `guideUnits` more quads for its guides; null = never. */
  guidesFrom: number | null;
  guideUnits: number;
  description: string;
  longDescription: string;
  /** A path under /public. */
  photo: string;
  badge: string | null;
  active: boolean;
  sortOrder: number;
}

/** Optional gear sold with a tour; EUR per item incl. 21% PVM. */
export interface QuadTourAccessory {
  id: string;
  name: string;
  description: string;
  price: number;
  active: boolean;
  sortOrder: number;
}

export interface QuadRentalItem {
  type: QuadType;
  units: number;
}

export interface QuadSettings {
  /** First start hour and closing hour (a rental must end by it). */
  openHour: number;
  closeHour: number;
  maxHours: number;
  /** Refundable deposit in EUR; 0 = none shown. */
  deposit: number;
  minAge: number;
  /** Free-text rules; empty = nothing shown. */
  rules: string;
  /** The free-cancellation line shown with a tour; empty = nothing shown. */
  tourCancellationNote: string;
}

/** yyyy-mm-dd -> quad type id -> hour -> quads taken, from `quad_taken()`. */
export type QuadTaken = Record<string, Record<string, Record<number, number>>>;

/** Days ahead the rental day strip shows. */
export const QUAD_DAYS = 21;
export const MAX_QUAD_RENTAL_UNITS = 20;

/** Most customer quads a tour takes when it does not say (the 2026 rule). */
export const DEFAULT_QUAD_TOUR_MAX_UNITS = 15;

/** CIONGO brings the quads to the park, so a tour is booked at least this many days ahead: today's request is for the day after tomorrow at the earliest. */
export const QUAD_TOUR_LEAD_DAYS = 2;

/**
 * Quad tours and CIONGO packages can be requested up to this day (owner, 2026-11-28): the calendar runs to it and the
 * quad availability (ours and CIONGO's) is loaded that far. Once it has passed, the usual reservation window applies.
 */
export const QUAD_TOUR_BOOK_UNTIL = "2027-05-01";

/** The last day of the quad tour calendar: `QUAD_TOUR_BOOK_UNTIL`, or `fallback` (yyyy-mm-dd) when that is further out or the date has passed. */
export function quadTourLastDay(fallback: string): string {
  return QUAD_TOUR_BOOK_UNTIL > fallback ? QUAD_TOUR_BOOK_UNTIL : fallback;
}

/** The first day a quad tour can be booked for, as yyyy-mm-dd, counted from today's park date. */
export function quadTourFirstDay(today: string): string {
  const [y, m, d] = today.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, d + QUAD_TOUR_LEAD_DAYS));
  return first.toISOString().slice(0, 10);
}

type TourRules = Pick<QuadTourRoute, "price" | "minUnits" | "maxUnits" | "groupFrom" | "groupPrice" | "guidesFrom" | "guideUnits">;

/** EUR per quad for a tour of `units` customer quads: the group price from `groupFrom`, otherwise the route price. */
export function quadTourUnitPrice(route: TourRules, units: number): number {
  return route.groupFrom !== null && route.groupPrice !== null && units >= route.groupFrom ? route.groupPrice : route.price;
}

/** Quads the guides ride on a tour of `units` customer quads; they come out of the same fleet. */
export function quadTourGuideUnits(route: TourRules, units: number): number {
  return route.guidesFrom !== null && units >= route.guidesFrom ? route.guideUnits : 0;
}

/** The most customer quads a start with `free` quads can take, keeping room for the guides' quads. */
export function quadTourMaxUnits(route: TourRules, free: number): number {
  for (let units = Math.min(route.maxUnits, free); units >= 1; units--) {
    if (units + quadTourGuideUnits(route, units) <= free) return units;
  }
  return 0;
}

/** "80 € / keturračiui · nuo 10 keturr. 72 €" */
export function quadTourPriceLabel(route: TourRules): string {
  const group = route.groupFrom !== null && route.groupPrice !== null ? ` · nuo ${route.groupFrom} keturr. ${route.groupPrice} €` : "";
  return `${route.price} € / keturračiui${group}`;
}

/** The lowest price per quad a route can reach (its group price when it has one). */
export function quadTourLowestPrice(route: TourRules): number {
  return route.groupPrice !== null ? Math.min(route.price, route.groupPrice) : route.price;
}

/** "Bent 5, daugiausiai 15 keturračių. Nuo 11 keturračių kartu važiuoja 2 vedliai." */
export function quadTourUnitsNote(route: TourRules): string {
  const guides = route.guidesFrom !== null && route.guideUnits > 0 ? ` Nuo ${route.guidesFrom} keturračių kartu važiuoja ${route.guideUnits} vedliai.` : "";
  return `Bent ${route.minUnits}, daugiausiai ${route.maxUnits} keturračių.${guides}`;
}

export function quadRentalUnitLimit(type: QuadType, otherUnits: number): number {
  return Math.max(0, Math.min(type.units, MAX_QUAD_RENTAL_UNITS - otherUnits));
}

/** Upcoming guided tours shown on the public page (rows of `events`). */
export interface QuadTourData {
  key: string;
  title: string;
  /** yyyy-mm-dd */
  date: string;
  /** HH:MM */
  time: string;
  minutes: number | null;
  pricePerPerson: number;
  spotsLeft: number;
  blurb: string;
  place: string;
}

export const rentalPrice = (type: Pick<QuadType, "pricePerHour">, hours: number, units: number) => type.pricePerHour * hours * units;

export const fleetRentalPrice = (items: readonly QuadRentalItem[], hours: number) =>
  items.reduce((total, { type, units }) => total + rentalPrice(type, hours, units), 0);

/** Most riders `units` quads of this type can carry. */
export const maxRiders = (type: Pick<QuadType, "seats">, units: number) => type.seats * units;

/** Quads of `type` still free at `hour` on `day`. */
export function freeAt(type: QuadType, taken: QuadTaken, day: string, hour: number): number {
  return Math.max(0, type.units - (taken[day]?.[type.id]?.[hour] ?? 0));
}

/**
 * Longest rental (in hours) that can start at `startHour` for `units` quads:
 * every hour needs `units` free, and it can't pass closing or the max length.
 * 0 means the start is not available.
 */
export function longestFrom(type: QuadType, taken: QuadTaken, day: string, startHour: number, units: number, s: QuadSettings): number {
  let hours = 0;
  while (hours < s.maxHours && startHour + hours < s.closeHour && freeAt(type, taken, day, startHour + hours) >= units) hours++;
  return hours;
}

/** How long every selected type is free together, stopping before any time held by another activity. */
export function longestForFleet(items: readonly QuadRentalItem[], taken: QuadTaken, day: string, startHour: number, settings: QuadSettings, busy: readonly number[] = []): number {
  if (!items.length) return 0;
  const longest = Math.min(...items.map(({ type, units }) => longestFrom(type, taken, day, startHour, units, settings)));
  let hours = 0;
  while (hours < longest && !busy.includes(startHour + hours)) hours++;
  return hours;
}

/** Most quads of `type` free in any single hour of the day, from `fromHour` on (to ignore hours already past today). */
export function mostFreeOnDay(type: QuadType, taken: QuadTaken, day: string, s: QuadSettings, fromHour = s.openHour): number {
  let best = 0;
  for (let h = Math.max(s.openHour, fromHour); h < s.closeHour; h++) best = Math.max(best, freeAt(type, taken, day, h));
  return best;
}

export const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;
