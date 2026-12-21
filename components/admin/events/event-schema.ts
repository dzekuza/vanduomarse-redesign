import { z } from "zod";
import { EVENT_CATEGORIES } from "@/lib/park-events";
import { MAX_REPEATS, repeatDays, type RepeatMode } from "@/lib/session-repeat";

const optionalAmount = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 0), "Įveskite skaičių arba palikite tuščią.");

/** The event column is a PostgreSQL smallint. */
export const eventDurationMinutes = z.number().int().positive().max(32_767);

/** Form values are strings (inputs); converted to a ManagedEvent on submit. */
export const eventSchema = z.object({
  title: z.string().trim().min(3, "Pavadinimas per trumpas.").max(80),
  category: z.enum(EVENT_CATEGORIES.map((c) => c.id) as [string, ...string[]]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pasirinkite datą."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pasirinkite laiką."),
  durationMinutes: z.string().trim(),
  /** Free text for an event; a sauna session's place is built from its saunas on submit (ADR-0151). */
  place: z.string().trim().max(80),
  price: optionalAmount,
  /** Sale price ("akcijos kaina"), "" = no sale; must be below `price`. */
  salePrice: optionalAmount,
  capacity: optionalAmount,
  blurb: z.string().trim().min(10, "Aprašymas per trumpas.").max(240),
  /** Long description ("Platus aprašymas"), sauna sessions only; "" = none. */
  description: z.string().trim().max(4000, "Ne daugiau kaip 4000 simbolių."),
  /** Sauna session runs from its start until its saunas close ("Visa diena"); the length is computed on submit. */
  fullDay: z.boolean(),
  /** "link" = a published sauna session left out of the public listings (ADR-0152). */
  visibility: z.enum(["draft", "public", "private", "link"]),
  /** Sauna program id, or "" for none. */
  programId: z.string(),
  /** Sauna master id for a sauna session, or "" for "Be pirtininko". */
  saunaMasterId: z.string(),
  /** Instructor of a lesson (category akademija), or "" for none. */
  instructorId: z.string(),
  /** Event space the event books, or "" for none (ADR-0136). */
  spaceId: z.string(),
  /** A sauna session's saunas (ADR-0151); ignored for other categories. */
  saunaIds: z.array(z.string()),
  /** "Dažnumas" of a new sauna session (only used when creating): see `lib/session-repeat.ts`. */
  repeat: z.enum(["none", "daily", "weekly", "dates"]),
  /** Last day of a daily / weekly repeat, or "". */
  repeatUntil: z.string(),
  /** Days picked for "Pasirinkti datas". */
  repeatDates: z.array(z.string()),
}).refine(
  ({ category, place }) => category === "pirtis" || place.length >= 2,
  { path: ["place"], message: "Nurodykite vietą." },
).refine(
  ({ category, saunaIds }) => !repeats(category) || saunaIds.length > 0,
  { path: ["saunaIds"], message: "Pasirinkite bent vieną pirtį." },
).refine(
  // An event in a space books it until it ends, so its length is required.
  ({ spaceId, durationMinutes }) => spaceId === "" || (/^\d+$/.test(durationMinutes) && eventDurationMinutes.safeParse(Number(durationMinutes)).success),
  { path: ["durationMinutes"], message: "Įveskite trukmę minutėmis: tiek laiko erdvė bus užimta." },
).refine(
  // A lesson's length is optional, but a typed one must be a whole number of minutes.
  ({ category, durationMinutes }) => category !== "akademija" || durationMinutes === "" || (/^\d+$/.test(durationMinutes) && eventDurationMinutes.safeParse(Number(durationMinutes)).success),
  { path: ["durationMinutes"], message: "Įveskite teigiamą sveiką minučių skaičių arba palikite tuščią." },
).refine(
  ({ category, durationMinutes, fullDay }) => !repeats(category) || fullDay || durationMinutes === "" ||
    (/^\d+$/.test(durationMinutes) && eventDurationMinutes.safeParse(Number(durationMinutes)).success),
  { path: ["durationMinutes"], message: "Įveskite teigiamą sveiką minučių skaičių arba palikite tuščią." },
).refine(
  // A program sets the price and hides the sale field, so a leftover sale value is ignored then (the dialog does not save it).
  ({ price, salePrice, programId }) => programId !== "" || salePrice === "" || (price !== "" && Number(salePrice) < Number(price)),
  { path: ["salePrice"], message: "Akcijos kaina turi būti mažesnė už kainą." },
).refine(
  ({ category, repeat, repeatUntil, date }) => !repeats(category) || (repeat !== "daily" && repeat !== "weekly") || (repeatUntil > date),
  { path: ["repeatUntil"], message: "Pasirinkite dieną po pirmos datos." },
).refine(
  ({ category, repeat, repeatDates, date }) => !repeats(category) || repeat !== "dates" || repeatDays({ start: date, mode: repeat as RepeatMode, until: "", picked: repeatDates }).length > 0,
  { path: ["repeatDates"], message: "Pažymėkite bent vieną dieną kalendoriuje." },
).refine(
  ({ category, repeat, repeatUntil, repeatDates, date }) => !repeats(category) || repeatDays({ start: date, mode: repeat as RepeatMode, until: repeatUntil, picked: repeatDates }).length <= MAX_REPEATS,
  { path: ["repeat"], message: `Vienu kartu galima sukurti ne daugiau kaip ${MAX_REPEATS} papildomų pasikartojimų.` },
);

/** Only new sauna sessions and group lessons can repeat ("Dažnumas"). */
export const repeats = (category: string) => category === "pirtis" || category === "akademija";

export type EventFormValues = z.infer<typeof eventSchema>;
