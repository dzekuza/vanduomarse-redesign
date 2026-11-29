import { bookedHours } from "@/lib/admin/occupancy";
import { sessionPrice, type Sauna } from "@/lib/sauna";
import { upsellTotal, type Upsell } from "@/lib/sauna-upsells";

/**
 * A staff reservation of several private saunas for the same date, start and length (ADR-0144): one booking row per
 * sauna, each priced with its own sauna's rates through `sessionPrice`. Pure, so the dialog and the server action
 * price it the same way.
 */

/** Most saunas in one reservation (also the limit of `create_staff_sauna_bookings` and of one staff payment). */
export const MAX_GROUP_SAUNAS = 10;

/**
 * Splits a party across saunas as evenly as possible without going over any sauna's limit (`caps`, in order). Null
 * when it cannot be done: fewer people than saunas (each needs one), or more than all of them hold.
 */
export function splitGuests(
  party: number,
  caps: readonly number[],
): number[] | null {
  if (
    caps.length === 0 ||
    party < caps.length ||
    party > caps.reduce((a, b) => a + b, 0)
  )
    return null;
  const out = caps.map(() => 1);
  let left = party - caps.length;
  while (left > 0) {
    // The sauna with the fewest guests that still has room (the first one on a tie).
    let pick = -1;
    for (let i = 0; i < caps.length; i++)
      if (out[i] < caps[i] && (pick < 0 || out[i] < out[pick])) pick = i;
    out[pick] += 1;
    left -= 1;
  }
  return out;
}

/**
 * Splits `total` (euros) across lines in proportion to `parts`, in whole cents, the rounding remainder on the last line,
 * so the lines always add up to the total exactly. Equal shares when every part is 0.
 */
export function splitTotal(parts: readonly number[], total: number): number[] {
  if (parts.length === 0) return [];
  const cents = Math.round(Math.max(0, total) * 100);
  const sum = parts.reduce((a, b) => a + Math.max(0, b), 0);
  const shares = parts.map((p) =>
    sum > 0
      ? Math.floor((cents * Math.max(0, p)) / sum)
      : Math.floor(cents / parts.length),
  );
  shares[shares.length - 1] += cents - shares.reduce((a, b) => a + b, 0);
  return shares.map((c) => c / 100);
}

/** Values every list has, in the first list's order (start times or lengths free in every chosen sauna). */
export function commonOptions(lists: readonly (readonly number[])[]): number[] {
  if (lists.length === 0) return [];
  return lists[0].filter((v) => lists.every((l) => l.includes(v)));
}

export interface GroupExtraLine {
  upsell: Upsell;
  quantity: number;
  lineTotal: number;
}

export interface GroupLine {
  sauna: Sauna;
  /** Hours this row books (a whole day ends at this sauna's closing). */
  hours: number;
  guests: number;
  /** The sauna's own price for the length and its share of the party. */
  base: number;
  /** Extras this row carries (each picked extra goes on the first chosen sauna that offers it). */
  extras: GroupExtraLine[];
  /** base + extras */
  subtotal: number;
}

export interface GroupQuote {
  lines: GroupLine[];
  subtotal: number;
}

export interface GroupRequest {
  date: string;
  startHour: number;
  /** A length from the price table, or `FULL_DAY_HOURS` for "Visa diena". */
  length: number;
  party: number;
  /** Upsell id -> quantity. */
  extras: Readonly<Record<string, number>>;
  /** The extras catalogue. */
  upsells: readonly Upsell[];
}

/**
 * Prices the saunas (in the order chosen) for one request. Null when the party cannot be split across them (see
 * `splitGuests`). Extras are for the group: each one with a quantity is charged once, on the first sauna that offers it.
 */
export function quoteSaunaGroup(
  saunas: readonly Sauna[],
  request: GroupRequest,
): GroupQuote | null {
  const guests = splitGuests(
    request.party,
    saunas.map((s) => s.rates.maxParty),
  );
  if (!guests) return null;
  const placed = new Set<string>();
  const lines = saunas.map((sauna, i) => {
    const hours = bookedHours(sauna.rates, request.startHour, request.length);
    const base = sessionPrice(
      request.length,
      guests[i],
      sauna.rates,
      request.date,
    );
    const extras = request.upsells
      .filter(
        (u) =>
          u.active &&
          sauna.upsellIds.includes(u.id) &&
          (request.extras[u.id] ?? 0) > 0 &&
          !placed.has(u.id),
      )
      .map((upsell) => {
        placed.add(upsell.id);
        const quantity = request.extras[upsell.id] ?? 0;
        return {
          upsell,
          quantity,
          lineTotal: upsellTotal(upsell, quantity, {
            partySize: request.party,
            hours,
          }),
        };
      });
    const subtotal = base + extras.reduce((sum, x) => sum + x.lineTotal, 0);
    return { sauna, hours, guests: guests[i], base, extras, subtotal };
  });
  return { lines, subtotal: lines.reduce((sum, l) => sum + l.subtotal, 0) };
}

/**
 * Why the request cannot be booked in these saunas, before availability (which the dialog and the database check), or
 * null. Lithuanian, for the form.
 */
export function groupProblem(
  saunas: readonly Sauna[],
  request: Pick<GroupRequest, "startHour" | "length" | "party">,
): string | null {
  if (saunas.length === 0) return "Pasirinkite bent vieną pirtį.";
  if (saunas.length > MAX_GROUP_SAUNAS)
    return `Daugiausia ${MAX_GROUP_SAUNAS} pirčių vienoje rezervacijoje.`;
  if (new Set(saunas.map((s) => s.id)).size !== saunas.length)
    return "Pirtis pasirinkta du kartus.";
  const late = saunas.find(
    (s) =>
      request.startHour < s.rates.openHour ||
      request.startHour +
        bookedHours(s.rates, request.startHour, request.length) >
        s.rates.closeHour,
  );
  if (late)
    return `„${late.name}“ dirba ${late.rates.openHour}:00–${late.rates.closeHour}:00; toks laikas netinka.`;
  if (request.party < saunas.length)
    return `Kelioms pirtims reikia bent ${saunas.length} žm. (po vieną pirtyje).`;
  const room = saunas.reduce((sum, s) => sum + s.rates.maxParty, 0);
  if (request.party > room)
    return `Pasirinktose pirtyse telpa daugiausia ${room} žm.`;
  return null;
}

/**
 * What each row is charged: the quote, or staff's own price for the whole reservation ("Kita kaina"), less the
 * discount, split across the rows in proportion to their own prices.
 */
export function groupTotals(
  quote: GroupQuote,
  opts: { override?: number; discount?: number },
): number[] {
  const base = opts.override ?? quote.subtotal;
  return splitTotal(
    quote.lines.map((l) => l.subtotal),
    Math.max(0, base - (opts.discount ?? 0)),
  );
}
