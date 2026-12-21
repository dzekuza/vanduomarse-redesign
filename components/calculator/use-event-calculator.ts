"use client";

import { useState } from "react";
import { fullyBooked, takenSpaceIds, takenVenues } from "@/lib/booked-spaces";
import { DEFAULT_INPUT, EMPTY_CATALOG, SPACES, dayTypeOf, estimate, type CalculatorCatalog, type EstimateInput, type EventTime, type SaunaPick, type SpaceId } from "@/lib/event-pricing";
import { MAX_STAY_NIGHTS, stayTypesOf } from "@/lib/cabin";
import { todayKey } from "@/lib/sauna";
import { stayFitDetails, type StayAvailability } from "./stay-fit-details";

/**
 * State of the event price calculator: the input, setters and the live estimate. Shared by the page and the drawer.
 * `catalog` holds the live cabin sizes and saunas with their prices (from `public.stay_types` and `public.saunas`).
 */
/** Largest group the slider offers for any event. */
const MAX_GUESTS = 500;

export function useEventCalculator(today = todayKey(), catalog: CalculatorCatalog = EMPTY_CATALOG, stay?: StayAvailability, initialPreset?: string) {
  // A celebration page (/vestuves, /gimtadieniai…) opens its calculator on its own event type with the typical group size.
  const [input, setInput] = useState<EstimateInput>(() => {
    const p = initialPreset ? catalog.presets.find((x) => x.id === initialPreset) : undefined;
    return p ? { ...DEFAULT_INPUT, preset: p.id, adults: Math.max(1, Math.min(p.adults + p.kids, MAX_GUESTS)) } : DEFAULT_INPUT;
  });
  const set = <K extends keyof EstimateInput>(key: K, value: EstimateInput[K]) => setInput((s) => ({ ...s, [key]: value }));

  function setCabinUnits(typeId: string, count: number) {
    setInput((s) => ({ ...s, cabinUnits: { ...s.cabinUnits, [typeId]: count } }));
  }

  /** Add, change or (with null) remove one sauna of the quote. */
  function setSauna(id: string, pick: SaunaPick | null) {
    setInput((s) => {
      const saunas = { ...s.saunas };
      if (pick) saunas[id] = pick;
      else delete saunas[id];
      return { ...s, saunas };
    });
  }

  // Venues staff already hired on the chosen day(s) (ADR-0161): their cards are disabled and a choice is dropped.
  const venuesTakenOn = (date: string | null, end: string | null) => takenVenues(takenSpaceIds(catalog.bookedSpaces, date, end));
  const freeSpaces = (spaces: SpaceId[], date: string | null, end: string | null) => {
    const taken = venuesTakenOn(date, end);
    return spaces.filter((id) => !taken.some((venue) => venue.spaces.includes(id)));
  };
  const takenOnDate = venuesTakenOn(input.date, input.endDate);
  const takenVenueIds: ReadonlySet<string> = new Set(takenOnDate.map((venue) => venue.id));
  const dateFullyBooked = fullyBooked(takenOnDate);

  const result = estimate(input, catalog);
  const guests = input.adults + input.kids;
  const spaces = SPACES.filter((s) => input.spaces.includes(s.id));
  const spaceLabel = spaces.map((s) => s.label).join(" + ");
  const extraHour = spaces.find((s) => s.extraHour)?.extraHour ?? null;
  const preset = catalog.presets.find((p) => p.id === input.preset) ?? null;
  // A camp sleeps in the cabins, so its group cannot be larger than the beds (camper pitches are not counted: they are not used for camps).
  const sleepingPlaces = stayTypesOf(catalog.stayTypes, "namelis").filter((t) => t.active && t.units !== null).reduce((sum, t) => sum + (t.units ?? 0) * t.maxGuests, 0);
  const guestLimit = input.preset === "stovykla" && sleepingPlaces > 0 ? sleepingPlaces : MAX_GUESTS;

  function applyPreset(id: string) {
    const p = catalog.presets.find((x) => x.id === id);
    if (!p) return;
    // The type only suggests a group size (and drives the typical price per guest); nothing else is chosen for the visitor.
    const suggestedGuests = p.adults + p.kids;
    // A group size the visitor already chose (the standalone page asks for it first) is never overwritten.
    // A camp almost always uses the dome, so it starts chosen (the visitor can switch it off).
    const limit = id === "stovykla" && sleepingPlaces > 0 ? sleepingPlaces : MAX_GUESTS;
    setInput((s) => {
      const adults = s.adults === DEFAULT_INPUT.adults && s.kids === DEFAULT_INPUT.kids ? suggestedGuests : s.adults;
      const spaces: SpaceId[] = id === "stovykla" && s.spaces.length === 0 ? freeSpaces(["kupolas-svente"], s.date, s.endDate) : s.spaces;
      return { ...s, spaces, preset: id, adults: Math.max(1, Math.min(adults, limit - s.kids)) };
    });
  }

  /** Days between two yyyy-mm-dd dates. */
  const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

  /** The last day of a multi-day event: a camp lasts nights + 1 days and the cabins are wanted for the nights. */
  function chooseEnd(end: string | null) {
    setInput((s) => {
      if (!s.date || !end || end <= s.date) return { ...s, endDate: null, campDays: 1 };
      const nights = daysBetween(s.date, end);
      return { ...s, spaces: freeSpaces(s.spaces, s.date, end), endDate: end, campDays: nights + 1, cabinNights: Math.max(1, Math.min(MAX_STAY_NIGHTS, nights)) };
    });
  }

  function chooseDate(date: string) {
    setInput((s) => ({
      ...s,
      spaces: freeSpaces(s.spaces, date || null, null),
      endDate: null,
      campDays: 1,
      date: date || null,
      eventTime: date ? s.eventTime : null,
      day: date && s.eventTime ? dayTypeOf(date, s.eventTime) : null,
    }));
  }

  function chooseTime(eventTime: EventTime) {
    setInput((s) => s.date ? { ...s, eventTime, day: dayTypeOf(s.date, eventTime) } : s);
  }

  /** Calendar mark: can the cabins that are free house the whole group for the chosen nights. */
  const stayDetails = stay ? (arrival: Date, nights: number) => stayFitDetails(catalog.stayTypes, stay, arrival, nights, guests) : undefined;

  return { stayDetails, takenVenueIds, dateFullyBooked, input, set, setCabinUnits, setSauna, catalog, stayTypes: catalog.stayTypes, result, guests, guestLimit, sleepingPlaces, spaces, spaceLabel, extraHour, preset, applyPreset, chooseDate, chooseEnd, chooseTime, today };
}

export type EventCalculatorState = ReturnType<typeof useEventCalculator>;
