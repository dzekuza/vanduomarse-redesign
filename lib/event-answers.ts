import { SPACES, VENUES, WHOLE_PARK, formatMoney, type DayType, type Space } from "@/lib/event-pricing";

const DAY_TYPES: readonly DayType[] = ["weekday", "weekend"];

/**
 * The price headline the calculator card shows for a space ("nuo 700 €"), read from the same sheet in `lib/event-pricing.ts`
 * so the page copy and the calculator never disagree. Prices include PVM.
 */
function priceLabel(space: Space): string {
  if (space.cardFrom) return `nuo ${formatMoney({ min: space.cardFrom, max: space.cardFrom })}`;
  const rents = DAY_TYPES.map((day) => space.rent(day, 1)).filter((rent): rent is number => rent !== null);
  const cheapest = rents.length ? Math.min(...rents) : 0;
  if (cheapest > 0) return `nuo ${formatMoney({ min: cheapest, max: cheapest })}`;
  const minSpend = Math.min(...DAY_TYPES.map((day) => space.minSpend(day, 1)));
  return minSpend > 0 ? `be nuomos mokesčio, minimali sąskaita nuo ${formatMoney({ min: minSpend, max: minSpend })}` : "kaina pagal užklausą";
}

/** The spaces the calculator offers (the four venues and the whole park), each with its guest limit and "nuo" price. */
function offeredSpaces(): { label: string; maxGuests: number; price: string }[] {
  return [...VENUES, WHOLE_PARK].flatMap((venue) => {
    const space = SPACES.find(({ id }) => id === venue.spaces[0]);
    return space ? [{ label: venue.label, maxGuests: space.maxGuests, price: priceLabel(space) }] : [];
  });
}

/** One sentence per space: "Kupolas: iki 250 žm., nuo 700 €." */
export function spaceSummary(): string {
  return offeredSpaces().map(({ label, maxGuests, price }) => `${label}: iki ${maxGuests} žm., ${price}.`).join(" ");
}

/** The largest group any single space takes, for a one-line "Talpa" fact. */
export function largestCapacity(): number {
  return Math.max(...offeredSpaces().map(({ maxGuests }) => maxGuests));
}

/** The "Kiek žmonių telpa ir kiek kainuoja?" answer shared by the celebration pages. Prices include PVM. */
export function capacityAndPriceAnswer(): string {
  return `${spaceSummary()} Kainos nurodytos su PVM. Galutinę kainą pamatysi šventės skaičiuoklėje: pasirink renginio tipą, datą ir svečių skaičių.`;
}
