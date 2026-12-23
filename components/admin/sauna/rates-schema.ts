import { z } from "zod";
import { allLengths, FULL_DAY_HOURS, type PriceTable, type SaunaRates } from "@/lib/sauna";
import { MAX_SEASONS, seasonsProblem } from "@/lib/seasons";

/** Lengths the price tables offer a field for (the last is the full day); an empty field means that length is not sold. */
export const LENGTH_SLOTS = [1, 2, 3, 4, 5, 6, FULL_DAY_HOURS] as const;

const whole = (min: number, max: number) => z.number({ error: "Įveskite skaičių." }).int("Tik sveikas skaičius.").min(min).max(max);
const money = z.number({ error: "Įveskite sumą." }).min(0, "Kaina negali būti neigiama.").max(100000);
/** One price per slot; `null` = not offered. */
const priceSlots = z.array(money.nullable()).length(LENGTH_SLOTS.length);

const NO_LENGTH = "Nurodykite bent vieną trukmę.";
const soldLengths = priceSlots.refine((slots) => slots.some((price) => price !== null), NO_LENGTH);
const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pasirinkite datą.");

const seasonSchema = z
  .object({ id: z.uuid(), startsOn: dateField, endsOn: dateField, weekdayPrices: soldLengths, weekendPrices: soldLengths })
  .refine((s) => s.endsOn >= s.startsOn, { path: ["endsOn"], message: "Pabaiga negali būti prieš pradžią." });

/** Sauna pricing and booking rules, with the cross-field checks the booking relies on. */
export const ratesSchema = z
  .object({
    weekdayPrices: priceSlots,
    weekendPrices: priceSlots,
    includedGuests: whole(1, 100),
    extraGuestFee: money,
    turnaroundHours: whole(0, 6),
    maxParty: whole(1, 100),
    openHour: whole(0, 23),
    closeHour: whole(1, 24),
    seasons: z
      .array(seasonSchema)
      .max(MAX_SEASONS, `Daugiausia ${MAX_SEASONS} sezonai.`)
      .superRefine((seasons, ctx) => {
        // Only complete rows; a row missing a date already shows its own error.
        const problem = seasonsProblem(seasons.filter((s) => s.startsOn && s.endsOn));
        if (problem) ctx.addIssue({ code: "custom", message: problem });
      }),
  })
  .superRefine((r, ctx) => {
    const rates = ratesFromValues(r);
    if (Object.keys(rates.weekdayPrices).length === 0) ctx.addIssue({ code: "custom", path: ["weekdayPrices"], message: NO_LENGTH });
    if (Object.keys(rates.weekendPrices).length === 0) ctx.addIssue({ code: "custom", path: ["weekendPrices"], message: NO_LENGTH });
    if (r.maxParty < r.includedGuests) ctx.addIssue({ code: "custom", path: ["maxParty"], message: "Negali būti mažiau nei kaina apima." });
    if (rates.minHours > 0 && r.closeHour - r.openHour < rates.minHours)
      ctx.addIssue({ code: "custom", path: ["closeHour"], message: "Darbo laikas trumpesnis už trumpiausią seansą." });
  });

export type RatesValues = z.infer<typeof ratesSchema>;

function toSlots(table: PriceTable): (number | null)[] {
  return LENGTH_SLOTS.map((hours) => table[hours] ?? null);
}

function fromSlots(slots: readonly (number | null)[]): PriceTable {
  const table: PriceTable = {};
  LENGTH_SLOTS.forEach((hours, i) => {
    const price = slots[i];
    if (typeof price === "number" && Number.isFinite(price)) table[hours] = price;
  });
  return table;
}

/** Model -> form values (a field per length). */
export function ratesToValues(r: SaunaRates): RatesValues {
  return {
    weekdayPrices: toSlots(r.weekdayPrices),
    weekendPrices: toSlots(r.weekendPrices),
    includedGuests: r.includedGuests,
    extraGuestFee: r.extraGuestFee,
    turnaroundHours: r.turnaroundHours,
    maxParty: r.maxParty,
    openHour: r.openHour,
    closeHour: r.closeHour,
    seasons: (r.seasons ?? []).map((s) => ({
      id: s.id, startsOn: s.startsOn, endsOn: s.endsOn, weekdayPrices: toSlots(s.weekdayPrices), weekendPrices: toSlots(s.weekendPrices),
    })),
  };
}

/** Form values -> model; `minHours` / `maxHours` are the shortest and longest length in any table, seasons included. */
export function ratesFromValues(v: RatesValues): SaunaRates {
  const weekdayPrices = fromSlots(v.weekdayPrices);
  const weekendPrices = fromSlots(v.weekendPrices);
  const seasons = v.seasons.map((s) => ({ ...s, weekdayPrices: fromSlots(s.weekdayPrices), weekendPrices: fromSlots(s.weekendPrices) }));
  const rates = {
    weekdayPrices,
    weekendPrices,
    seasons,
    includedGuests: v.includedGuests,
    extraGuestFee: v.extraGuestFee,
    turnaroundHours: v.turnaroundHours,
    maxParty: v.maxParty,
    minHours: 0,
    maxHours: 0,
    openHour: v.openHour,
    closeHour: v.closeHour,
  };
  const lengths = allLengths(rates);
  return { ...rates, minHours: lengths[0] ?? 0, maxHours: lengths.at(-1) ?? 0 };
}
