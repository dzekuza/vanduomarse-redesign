import { VENUES, WHOLE_PARK, type Venue } from "@/lib/event-pricing";

/**
 * Event spaces already taken, per day: yyyy-mm-dd → `spaces.id`s, from `public.booked_space_dates` (ADR-0161). The
 * same hires and space events staff book at /admin/erdves; the function returns no customer details.
 */
export type BookedSpaces = Readonly<Record<string, readonly string[]>>;

/** Hired spaces that span two calculator venues: the dome with the "Corona" pool takes both. */
const SPANS: Readonly<Record<string, readonly string[]>> = {
  "kupolas-corona": ["kupolas", "corona"],
};

const nextKey = (key: string) =>
  new Date(Date.parse(`${key}T00:00:00Z`) + 86_400_000)
    .toISOString()
    .slice(0, 10);

/** Space ids taken on any day from `from` to `to` (inclusive; `to` null = that one day). */
export function takenSpaceIds(
  booked: BookedSpaces,
  from: string | null,
  to: string | null = null,
): Set<string> {
  const taken = new Set<string>();
  if (!from) return taken;
  const last = to && to > from ? to : from;
  for (let day = from; day <= last; day = nextKey(day))
    for (const id of booked[day] ?? []) taken.add(id);
  return taken;
}

/**
 * The calculator venues those spaces take. A venue is taken when any of its spaces is (Kupolas is one dome, whichever
 * variant was hired); the whole park is taken as soon as anything is, since it excludes every venue.
 */
export function takenVenues(spaceIds: ReadonlySet<string>): Venue[] {
  if (!spaceIds.size) return [];
  const venues = VENUES.filter(
    (venue) =>
      venue.spaces.some((id) => spaceIds.has(id)) ||
      [...spaceIds].some((id) => SPANS[id]?.includes(venue.id)),
  );
  return [...venues, WHOLE_PARK];
}

/** Every single venue is taken that day (so is the whole park): nothing is left to hire. */
export const fullyBooked = (venues: readonly Venue[]) =>
  VENUES.every((venue) => venues.includes(venue));
