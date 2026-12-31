import { parseDay } from "@/lib/admin/format";

/**
 * Public sauna sessions (tickets per person, not per group). Rows live in
 * `public.events` with category `pirtis`; recurring ones are created from
 * `sauna_event_templates` by `materialize_sauna_events()`. A session without a
 * capacity (unlimited places, e.g. an open day) takes free registrations
 * instead of tickets (`registration`).
 */

/** How far ahead public sessions are listed. */
export const EVENT_WINDOW_DAYS = 14;

/** Serializable shape passed from the server (`lib/data/public.ts`). */
export interface SaunaEventData {
  key: string;
  title: string;
  host: string;
  venue?: string;
  /** Named attendant, when the event has one in its location label. */
  hostName?: string;
  /** The pirtininkas' photo and description, when the session has one chosen. */
  hostPhotoUrl?: string;
  hostBio?: string;
  hostHref?: string;
  /** The pirtininkas' approved reviews in numbers; undefined while there are none. */
  hostRating?: { average: number; total: number };
  /** yyyy-mm-dd */
  date: string;
  time: string;
  /** null when the session has no set length. */
  minutes: number | null;
  pricePerPerson: number;
  /** Pre-sale price per person while a sale runs (struck through); undefined = no sale. */
  regularPrice?: number;
  capacity?: number;
  spotsLeft: number;
  blurb: string;
  description?: string;
  /** Set for sessions of a sauna program (priced from the program, booked through it). */
  programId: string | null;
  /**
   * No seat limit (`capacity` is null): booked by a free registration (`register_for_event`), never through the
   * ticket checkout. `spotsLeft` is 0 for these, so ticket paths skip them.
   */
  registration?: boolean;
  /** Saunas the session uses (ADR-0151); each is closed to private bookings while it runs and the hour after. */
  saunaIds: string[];
}

export interface SaunaEvent extends Omit<SaunaEventData, "date"> {
  date: Date;
}

export const toSaunaEvent = (e: SaunaEventData): SaunaEvent => ({ ...e, date: parseDay(e.date) });

export function saunaSessionHref(id: string, page: "pirtis" | "rezervacija" = "pirtis"): string {
  const session = `seansas=${encodeURIComponent(id)}`;
  return page === "pirtis" ? `/pirtis?${session}#rezervuoti` : `/rezervacija?veikla=pirtis&${session}`;
}

/**
 * Length of a "Visa diena" session: from its start ("HH:MM") until the latest closing hour of its saunas.
 * null when the start is at or after closing (or no sauna is given), so the form can say so.
 */
export function minutesUntilClose(time: string, closeHours: readonly number[]): number | null {
  const [hour, minute] = time.split(":").map(Number);
  if (!closeHours.length || Number.isNaN(hour) || Number.isNaN(minute)) return null;
  const minutes = Math.max(...closeHours) * 60 - (hour * 60 + minute);
  return minutes > 0 ? minutes : null;
}

/**
 * The address to send friends for a link-only session (ADR-0152). Only /rezervacija loads an unlisted session by id
 * (server-side, `shared_sauna_session`); /pirtis reads cached public data, which never contains one.
 */
export function saunaSessionShareHref(id: string): string {
  return saunaSessionHref(id, "rezervacija");
}

/** Sessions in the listing window that still have at least one spot. */
export function openEventCount(events: readonly { spotsLeft: number }[]): number {
  return events.filter((e) => e.spotsLeft > 0).length;
}

/** Where sessions ran before they named their saunas (ADR-0151): the last fallback for an old row. */
export const LEGACY_SESSION_SAUNA_ID = "pirtis-marse";

/** A session with places also blocks private bookings of its saunas this long after it ends (cleaning; live migration session_blocks_private_sauna, ADR-0151). */
export const SESSION_BUFFER_MINUTES = 60;

/** Every session, with or without places, keeps its saunas free of private bookings this long before it starts (preparation, ADR-0162). */
export const SESSION_LEAD_MINUTES = 60;

/** Longest `events.place` the database takes. */
export const PLACE_MAX_LENGTH = 80;

interface NamedSauna {
  id: string;
  name: string;
}

const normalizeName = (name: string) => name.trim().toLocaleLowerCase("lt");

/** The venue part of a session's place: "Malkinė pirtis + Suomiška sauna · Jonas" -> "Malkinė pirtis + Suomiška sauna". */
export const placeVenue = (place: string) => place.split(" · ")[0].trim();

/** The attendant suffix of a place, with its separator (" · Jonas"), or "". */
export const placeAttendantSuffix = (place?: string) => (place?.includes(" · ") ? ` · ${place.split(" · ").slice(1).join(" · ")}` : "");

/** Saunas named in a place label ("A", "A · attendant", "A + B"), in the saunas' order. */
export function saunasNamed(place: string, saunas: readonly NamedSauna[]): string[] {
  const names = new Set(placeVenue(place).split(" + ").map(normalizeName));
  return saunas.filter((s) => names.has(normalizeName(s.name))).map((s) => s.id);
}

/**
 * The saunas a session uses: its `sauna_ids`; for an old row without them, the saunas its place names; failing that the
 * main sauna, where every session used to run. The database fills `sauna_ids` the same way (ADR-0151).
 */
export function sessionSaunaIds(event: { saunaIds?: readonly string[]; place: string }, saunas: readonly NamedSauna[]): string[] {
  if (event.saunaIds && event.saunaIds.length > 0) return [...new Set(event.saunaIds)];
  const named = saunasNamed(event.place, saunas);
  return named.length > 0 ? named : [LEGACY_SESSION_SAUNA_ID];
}

/**
 * Readable place of a session in several saunas: "Malkinė pirtis + Suomiška sauna", plus the attendant suffix when
 * there is one. Too long for the column, it names the first sauna and how many more ("Malkinė pirtis ir dar 2").
 */
export function saunaSessionLabel(names: readonly string[], attendantSuffix = ""): string {
  const venues = names.map((n) => n.trim()).filter(Boolean);
  const full = `${venues.join(" + ")}${attendantSuffix}`;
  if (full.length <= PLACE_MAX_LENGTH || venues.length < 2) return full.slice(0, PLACE_MAX_LENGTH);
  return `${venues[0]} ir dar ${venues.length - 1}${attendantSuffix}`.slice(0, PLACE_MAX_LENGTH);
}

/**
 * Whole hours of `day` (yyyy-mm-dd) a session keeps its saunas closed to private bookings: from its start to its end,
 * plus `bufferMinutes` after (the hour after a session with places) and `leadMinutes` before (the hour before every
 * session, ADR-0162). Handles a session that runs past midnight, or whose lead starts the day before.
 */
export function sessionBlockedHours(session: { date: string; time: string; minutes: number }, day: string, bufferMinutes = 0, leadMinutes = 0): number[] {
  const begin = Number(session.time.slice(0, 2)) * 60 + Number(session.time.slice(3, 5));
  const start = begin - leadMinutes;
  const end = begin + session.minutes + bufferMinutes;
  const offset = Math.round((Date.parse(day) - Date.parse(session.date)) / 86_400_000) * 1440;
  const from = Math.max(start, offset);
  const to = Math.min(end, offset + 1440);
  if (to <= from) return [];
  return Array.from({ length: Math.ceil((to - offset) / 60) - Math.floor((from - offset) / 60) }, (_, i) => Math.floor((from - offset) / 60) + i);
}
