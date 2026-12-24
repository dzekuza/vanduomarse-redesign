import { SPACES } from "@/lib/event-pricing";
import type { Money } from "@/lib/event-pricing";
import { DEFAULT_QUAD_TOUR_MAX_UNITS, quadTourUnitPrice, type QuadTourRoute } from "@/lib/quads";
import { guestSurcharge, hoursLabel, isWeekendDay, pricesFor, type PriceTable, type SaunaRates } from "@/lib/sauna";

/**
 * CIONGO x Vanduo Marse packages (ADR-0142), from the offer sheet the owner sent on 2026-11-27 (Mergvakaris, Draugų savaitgalis and
 * the build-your-own "Individualus paketas" added 2026-11-28).
 * Quads are priced by `CIONGO_QUADS` below (the Mini / Midi / Maxi tours are going away, ADR-0177) and the Finnish sauna from its `saunas` row;
 * the sheet's own figures (food, dome, cabins) live here, the one place; a sauna master costs a flat `CIONGO_MASTER_PRICE`; the wood-fired sauna is always with one.
 * Every package is a request to the team (`create_inquiry`), never a booking. All prices include 21% PVM.
 */

export type CiongoSaunaChoice = "suomiska" | "malkine";

/** `saunas.id` of each sauna choice. */
export const CIONGO_SAUNA_IDS: Record<CiongoSaunaChoice, string> = { suomiska: "suomiska-sauna", malkine: "pirtis-marse" };

/** Hours of sauna in every package. */
export const CIONGO_SAUNA_HOURS = 3;
/**
 * The package's quad ride (owner, 2026-12-07): 80 € a quad with PVM, 72 € each from 10 quads; 5 to 15 quads for the group
 * (two more for the guides from 11), two hours.
 */
export const CIONGO_QUADS = { price: 80, groupFrom: 10, groupPrice: 72, minUnits: 5, maxUnits: 15, guidesFrom: 11, guideUnits: 2, hours: 2 } as const;
/** The sauna master of a package, one price whoever leads (the person is agreed later; owner, 2026-12-07). */
export const CIONGO_MASTER_PRICE = 200;


/** Cabins for the whole group, EUR per person per night (offer sheet). */
export const CIONGO_OVERNIGHT_PER_PERSON: Money = { min: 50, max: 60 };

/** A quad carries a driver and at most one passenger, and the price is per quad. */
export const CIONGO_RIDERS_PER_QUAD = 2;

/** Paid spaces a package group can add; rents and minimum bills are the event calculator's sheet (`SPACES`). */
export const CIONGO_VENUE_IDS = ["terasa", "kupolas-svente", "restoranas", "corona"] as const;
export type CiongoVenueId = (typeof CIONGO_VENUE_IDS)[number];

/** Packages that already come with the dome offer no further space. */
export const ciongoHasOwnVenue = (pkg: CiongoPackage) => pkg.items.some((item) => item.kind === "group" && item.id === "kupolas");

/** The package's food line, if it has one. */
export const ciongoFoodItem = (pkg: CiongoPackage) =>
  pkg.items.find((item): item is Extract<PackageItem, { id: string }> => (item.kind === "group" || item.kind === "perPerson") && Boolean(item.food));

/** Restoranas is hired privately only from October to May. */
const inSummer = (day: string) => Number(day.slice(5, 7)) >= 6 && Number(day.slice(5, 7)) <= 9;

/**
 * A paid space for the group on that day (both day rates while no day is chosen): its rent and minimum food-and-drinks bill.
 * Null when it cannot take the group or is not hired that day.
 */
export function ciongoVenue(id: CiongoVenueId, people: number, day: string | null, weekendOnly = false) {
  const space = SPACES.find((candidate) => candidate.id === id);
  if (!space || people > space.maxGuests || (id === "restoranas" && day && inSummer(day))) return null;
  const types = day ? [isWeekendDay(day) ? "weekend" : "weekday"] as const : weekendOnly ? ["weekend"] as const : ["weekday", "weekend"] as const;
  const rents = types.map((type) => space.rent(type, people));
  if (rents.some((rent) => rent === null)) return null;
  const spends = types.map((type) => space.minSpend(type, people));
  return {
    space,
    rent: range(Math.min(...(rents as number[])), Math.max(...(rents as number[]))),
    minSpend: range(Math.min(...spends), Math.max(...spends)),
  };
}

/** Fewest quads a tour departs with when the route does not say. */
const DEFAULT_MIN_QUADS = 5;

type RouteLimits = Pick<QuadTourRoute, "minUnits" | "maxUnits"> | null;

/** Most quad runs a big event (a `maxGuests` package) can split its riders into. */
export const CIONGO_MAX_RUNS = 3;

/** Runs a big event needs so every guest can ride: one per full load of the tour cap (two on each quad), at most `CIONGO_MAX_RUNS`. */
export function ciongoDefaultRuns(people: number, route: RouteLimits): number {
  const seats = (route?.maxUnits ?? DEFAULT_QUAD_TOUR_MAX_UNITS) * CIONGO_RIDERS_PER_QUAD;
  return Math.min(CIONGO_MAX_RUNS, Math.max(1, Math.ceil(people / seats)));
}

/**
 * How many people a package takes: the route's minimum (one per quad) up to two on each of its most quads, or the package's
 * own `maxGuests` when only some of the guests ride (an event in the dome).
 */
export function ciongoPeopleRange(route: RouteLimits, pkg?: Pick<CiongoPackage, "maxGuests"> | null): { min: number; max: number } {
  const riders = (route?.maxUnits ?? DEFAULT_QUAD_TOUR_MAX_UNITS) * CIONGO_RIDERS_PER_QUAD;
  return { min: route?.minUnits ?? DEFAULT_MIN_QUADS, max: Math.max(riders, pkg?.maxGuests ?? 0) };
}

/**
 * How many quads a group can take: one each at the most (never over the tour cap); at the fewest two on each (never under
 * the tour minimum), or just the tour minimum when not every guest rides (`maxGuests` packages).
 */
export function ciongoQuadRange(people: number, route: RouteLimits, pkg?: Pick<CiongoPackage, "maxGuests"> | null): { min: number; max: number } {
  const floor = route?.minUnits ?? DEFAULT_MIN_QUADS;
  const max = Math.min(people, route?.maxUnits ?? DEFAULT_QUAD_TOUR_MAX_UNITS);
  const min = pkg?.maxGuests ? floor : Math.max(floor, Math.ceil(people / CIONGO_RIDERS_PER_QUAD));
  return { min: Math.min(min, max), max };
}

/** The quads a group starts with: two riders on each, never under the fewest or over the most (10 people: 5, 11: 6). */
export function ciongoDefaultQuads(people: number, route: RouteLimits, pkg?: Pick<CiongoPackage, "maxGuests"> | null): number {
  const { min, max } = ciongoQuadRange(people, route, pkg);
  return Math.min(max, Math.max(min, Math.ceil(people / CIONGO_RIDERS_PER_QUAD)));
}

/** `optional` items are left out of the price until the visitor adds them (`CiongoChoice.extras`). */
type PackageItem =
  | { kind: "quads" }
  | { kind: "sauna"; optional?: boolean }
  | { kind: "overnight" }
  | { kind: "group" | "perPerson"; id: string; title: string; note: string; price: Money; optional?: boolean; food?: boolean };

/** The key an optional item goes by in `CiongoChoice.extras`: the sauna is "pirtis", the rest their own id. */
export const CIONGO_SAUNA_KEY = "pirtis";

export interface CiongoProgramStep {
  /** Day heading for programs over several days ("Penktadienis"); shown once above its steps. */
  day?: string;
  time: string;
  title: string;
  note?: string;
}

export interface CiongoPackage {
  id: string;
  tag: string;
  title: string;
  /** What the package holds, in full (package card, popup; carries the search words). */
  summary: string;
  /** The same in a few words for the booking tile. */
  tileSummary: string;
  /** Nights in the cabins when the group stays. */
  nights: number;
  /** "Individualus paketas": the visitor adds what they want; listed last whatever its price. */
  custom?: boolean;
  /** Guests beyond the quad riders (an event in the dome): the panel takes up to this many people, the quads stay 5–15. */
  maxGuests?: number;
  /** The sauna the package is built around: its "nuo" price and the panel's starting choice. Default Finnish. */
  sauna?: CiongoSaunaChoice;
  /** Always on a weekend (Fri–Sun): the sauna is priced at the weekend rate when no date is picked. */
  weekend?: boolean;
  items: PackageItem[];
  /** Cabins for everyone: part of the package, a choice, or not offered. */
  overnight: "included" | "optional" | "none";
  /** Sauna start in the suggested day, so staff can book it from the request; null = agreed later. */
  saunaStart: number | null;
  program: CiongoProgramStep[];
  photos: { src: string; alt: string }[];
}

const range = (min: number, max: number): Money => ({ min, max });

const SAUNA_STEP = "Panoraminė elektrinė pirtis arba lietuviška malkinė pirtis su pirtininku";

export const CIONGO_PACKAGES: readonly CiongoPackage[] = [
  {
    id: "adrenalinas-ir-pirtis",
    tag: "Bernvakario idėjos",
    title: "Bernvakaris",
    summary: "Bernvakaris prie Kauno su adrenalinu: CIONGO keturračių turas su gidu miško trasa, privati pirtis ir vaišės įstiklintoje terasoje ar priešpirtyje. Bernvakario idėja, kai norisi daugiau nei vakarienės: pramogos, pirtis ir nakvynė nameliuose vienoje vietoje.",
    tileSummary: "Keturračiai, privati pirtis ir vaišės terasoje.",
    nights: 1,
    items: [
      { kind: "quads" },
      { kind: "sauna" },
      { kind: "group", id: "terasa", title: "Maistas ir gėrimai", note: "Minimalus maisto ir gėrimų užsakymas.", price: range(600, 600), food: true },
      { kind: "overnight" },
    ],
    overnight: "optional",
    saunaStart: 16,
    // Draft program (the offer sheet had none for this package); the owner will refine it with the team.
    program: [
      { time: "14:00-16:00", title: "Keturračiai", note: "Turas su gidu miško trasa" },
      { time: "16:00-19:00", title: "Pirtis", note: SAUNA_STEP },
      { time: "Nuo 19:00", title: "Vaišės", note: "Įstiklintoje terasoje arba priešpirtyje" },
      { time: "Po vakarėlio", title: "Nakvynė · pasirinktinai", note: "Nameliuose visiems dalyviams" },
    ],
    photos: [
      { src: "/quads/marse/forest-mud-pair.webp", alt: "Du keturračiai brenda per purvą miške" },
      { src: "/quads/marse/forest-trail-group.webp", alt: "Grupė keturračiais važiuoja rudeniniu miško taku" },
      { src: "/quads/marse/field-dust-pair.webp", alt: "Du keturračiai kelia žemes rudeninėje pievoje" },
      { src: "/landing/pirtis-02.webp", alt: "Pirties panoraminiai langai su vaizdu į vandenį" },
      { src: "/landing/food.webp", alt: "Užkandžiai šventės stalui" },
    ],
  },
  {
    id: "mergvakaris",
    tag: "Mergvakario pramogos",
    title: "Mergvakaris",
    summary: "Mergvakaris prie vandens netoli Kauno: keturračių turas su gidu, pirties ritualas su pirtininku ir vakarienė terasoje. Mergvakario pramogos merginų kompanijai: nuo nuotykio miške iki ramaus vakaro prie vandens; nakvynė nameliuose pasirinktinai.",
    tileSummary: "Keturračiai, pirties ritualas ir vakarienė terasoje.",
    nights: 1,
    sauna: "malkine",
    items: [
      { kind: "quads" },
      { kind: "sauna" },
      { kind: "group", id: "terasa", title: "Maistas ir gėrimai", note: "Minimalus maisto ir gėrimų užsakymas.", price: range(600, 600), food: true },
      { kind: "overnight" },
    ],
    overnight: "optional",
    saunaStart: 16,
    // Draft program for the hen party; the owner will refine it with the team.
    program: [
      { time: "14:00-16:00", title: "Keturračiai", note: "Turas su gidu; galima važiuoti po dvi" },
      { time: "16:00-19:00", title: "Pirties ritualas", note: "Lietuviška malkinė pirtis su pirtininku arba panoraminė elektrinė pirtis" },
      { time: "Nuo 19:00", title: "Vakarienė terasoje", note: "Užkandžiai, gėrimai ir laikas šventei prie vandens" },
      { time: "Po vakarėlio", title: "Nakvynė · pasirinktinai", note: "Nameliuose visoms dalyvėms" },
    ],
    photos: [
      { src: "/quads/marse/riders-cabins-chat.webp", alt: "Dvi vairuotojos ant keturračių kalbasi prie namelių" },
      { src: "/quads/marse/riders-start.webp", alt: "Dvi vairuotojos ant keturračių prie vandens prieš turą" },
      { src: "/landing/pirtis-03.webp", alt: "Pirties gultai ir krosnis prie lango į vandenį" },
      { src: "/landing/nameliai-terasa-prie-vandens.webp", alt: "Namelio terasa prie vandens" },
      { src: "/landing/nameliai-miegamasis.webp", alt: "Dvigulė lova šviesiame namelio miegamajame" },
    ],
  },
  {
    id: "svesk-su-veiksmu",
    tag: "Gimtadienio šventė",
    title: "Gimtadienis",
    summary: "Gimtadienio šventė su keturračiais prie Kauno: CIONGO keturračių turas su gidu miške, privati pirtis ir vakarienė terasoje prie vandens. Gimtadienio idėja suaugusiems ir draugų kompanijai; nakvynė nameliuose pasirinktinai.",
    tileSummary: "Keturračiai, pirtis ir vakarienė.",
    nights: 1,
    items: [
      { kind: "quads" },
      { kind: "sauna" },
      { kind: "perPerson", id: "vakariene", title: "Vakarienė", note: "Užkandžiai, karštasis patiekalas, gaivieji gėrimai / kava.", price: range(35, 50), food: true },
      { kind: "overnight" },
    ],
    overnight: "optional",
    saunaStart: 16,
    program: [
      { time: "14:00-16:00", title: "Keturračiai", note: "Visa grupė, po vieną ar po du ant keturračio" },
      { time: "16:00-19:00", title: "Pirtis", note: SAUNA_STEP },
      { time: "Nuo 19:00", title: "Vakarienė terasoje", note: "Maisto minimumas derinamas" },
      { time: "Po vakarėlio", title: "Nakvynė · pasirinktinai", note: "Nameliuose visiems dalyviams" },
    ],
    photos: [
      { src: "/quads/marse/dust-headlights.webp", alt: "Keturratis įjungtais žibintais kelia dulkes miške" },
      { src: "/quads/marse/lake-drift.webp", alt: "Keturratis sukasi pievoje prie vandens ir namelių" },
      { src: "/quads/marse/meadow-ride.webp", alt: "Keturratis važiuoja pieva, fone nameliai" },
      { src: "/landing/pirtis-01.webp", alt: "Apšviesta Vanduo Marse pirtis vakare" },
      { src: "/landing/food.webp", alt: "Užkandžiai šventės stalui" },
    ],
  },
  {
    id: "komandos-diena",
    tag: "Įmonių renginiai",
    title: "Įmonėms",
    summary: "Įmonių renginys ir team building prie Kauno: darbinė sesija ar mokymai kupole, pietūs, CIONGO keturračių turas su gidu ir pirtis. Komandos formavimo diena, kuri suburia kolegas: nuo susitikimo iki poilsio vienoje vietoje.",
    tileSummary: "Darbinė sesija kupole, pietūs, keturračiai ir pirtis.",
    nights: 1,
    items: [
      { kind: "quads" },
      { kind: "group", id: "kupolas", title: "Kupolas darbinei sesijai", note: "Erdvė pristatymui ar mokymams.", price: range(300, 500) },
      { kind: "perPerson", id: "pietus", title: "Pietūs komandai", note: "Karštasis patiekalas, salotos, kava / arbata, stalo vanduo.", price: range(15, 25), food: true },
      { kind: "sauna" },
    ],
    overnight: "none",
    saunaStart: 15,
    program: [
      { time: "09:30-12:00", title: "Atvykimas ir darbinė sesija", note: "Kava, pristatymas arba mokymai kupole" },
      { time: "12:00-13:00", title: "Pietūs komandai", note: "Sotūs pietūs restorane arba terasoje" },
      { time: "13:00-15:00", title: "CIONGO keturračių programa", note: "Instruktažas ir aktyvus laikas komandai" },
      { time: "15:00-18:00", title: "Pirtis ir poilsis", note: SAUNA_STEP },
    ],
    photos: [
      { src: "/quads/marse/group-lineup.webp", alt: "Grupė prie keturračių eilės prie vandens" },
      { src: "/quads/marse/fleet-walk.webp", alt: "Dalyviai eina prie keturračių eilės prieš turą" },
      { src: "/quads/marse/field-drift.webp", alt: "Loncin keturratis pievoje taško žemes" },
      { src: "/landing/dome.webp", alt: "Kupolas, paruoštas renginiui" },
      { src: "/landing/pirtis-05.webp", alt: "Įkaitę pirties krosnies akmenys" },
    ],
  },
  {
    id: "komandos-vakaras",
    tag: "Įmonės renginys · iki 250 asm.",
    title: "Komandos vakaras. Iki ryto.",
    summary: "Įmonės šventė iki ryto: šildomas kupolas iki 250 svečių, CIONGO keturračiai, pirtis, šventinė vakarienė ir DJ be garso apribojimų. Vienu metu keturračiais važiuoja iki 30 asmenų (po du ant keturračio); didesnei komandai suplanuosime du ar tris reisus grupėmis. Tinka kalėdiniam vakarėliui, metų šventei ar įmonės jubiliejui prie Kauno.",
    tileSummary: "Kupolas, keturračiai, pirtis, vakarienė ir DJ.",
    nights: 1,
    maxGuests: 250,
    items: [
      { kind: "group", id: "kupolas", title: "Šildomas kupolas · iki 250 asm.", note: "Scena ir erdvė be garso apribojimų. 500 € + 21 % PVM.", price: range(605, 605) },
      { kind: "quads" },
      { kind: "sauna" },
      { kind: "perPerson", id: "vakariene", title: "Šventinė vakarienė ir gėrimai", note: "Užkandžiai, karštasis patiekalas, gaivieji gėrimai ir pasitikimo gėrimas.", price: range(55, 80), food: true },
      { kind: "overnight" },
    ],
    overnight: "optional",
    saunaStart: 15,
    program: [
      { time: "13:00-15:00", title: "Atvykimas ir keturračiai", note: "1,5-2 val. išvyka miške; didesnė komanda važiuoja keliais reisais" },
      { time: "15:00-18:00", title: "Pirtis", note: SAUNA_STEP },
      { time: "18:00-22:00", title: "Šventinė vakarienė kupole", note: "Vakaro programa su vedėju arba gyva muzika" },
      { time: "Nuo 22:00", title: "Šokiai ir DJ programa", note: "Be garso ir laiko apribojimų" },
    ],
    photos: [
      { src: "/quads/marse/fleet-row.webp", alt: "Keturračių eilė pievoje įjungtais žibintais" },
      { src: "/landing/night.webp", alt: "Vakarėlio muzika ir šviesos Vanduo Marse" },
      { src: "/landing/dome.webp", alt: "Kupolas, paruoštas renginiui" },
      { src: "/quads/marse/park-aerial.webp", alt: "Vanduo Marse vandens telkinys, pieva ir nameliai iš viršaus" },
      { src: "/landing/food.webp", alt: "Užkandžiai šventės stalui" },
    ],
  },
  {
    id: "draugu-savaitgalis",
    tag: "Savaitgalis su draugais",
    title: "Draugų savaitgalis",
    summary: "Savaitgalio išvyka su draugais prie Kauno: dvi naktys nameliuose prie vandens, CIONGO keturračių turas su gidu, pirtis ir vakarienė terasoje. Idėja savaitgaliui, kai norisi ir nuotykio, ir poilsio gamtoje.",
    tileSummary: "Dvi naktys nameliuose, keturračiai, pirtis ir vakarienė.",
    nights: 2,
    weekend: true,
    items: [
      { kind: "quads" },
      { kind: "sauna" },
      { kind: "perPerson", id: "vakariene", title: "Vakarienė", note: "Užkandžiai, karštasis patiekalas, gaivieji gėrimai / kava.", price: range(35, 50), food: true },
      { kind: "overnight" },
    ],
    overnight: "included",
    saunaStart: 16,
    program: [
      { day: "Penktadienis", time: "Nuo 17:00", title: "Atvykimas ir įsikūrimas", note: "Nameliai prie vandens visai grupei" },
      { day: "Šeštadienis", time: "13:00-15:00", title: "Keturračiai", note: "Turas su gidu miške" },
      { day: "Šeštadienis", time: "16:00-19:00", title: "Pirtis", note: SAUNA_STEP },
      { day: "Šeštadienis", time: "Nuo 19:00", title: "Vakarienė terasoje", note: "Laikas kartu prie vandens" },
      { day: "Sekmadienis", time: "Iki 12:00", title: "Ramus rytas ir išvykimas" },
    ],
    photos: [
      { src: "/quads/marse/riders-start.webp", alt: "Dvi vairuotojos ant keturračių prie vandens prieš turą" },
      { src: "/quads/marse/quad-meadow.webp", alt: "Keturratis su šalmu ant sėdynės pievoje prie namelių" },
      { src: "/landing/nameliai-terasa-ir-kambarys.webp", alt: "Namelio terasa ir kambarys" },
      { src: "/landing/pirtis-04.webp", alt: "Vanduo Marse pirtis" },
      { src: "/landing/nameliai-vaizdas-nuo-terasos.webp", alt: "Vaizdas į vandenį nuo namelio terasos" },
    ],
  },
  {
    id: "sudek-pats",
    tag: "Pagal jūsų norus",
    title: "Individualus paketas",
    summary: "Nerandi tinkamo paketo? Užsisakyk CIONGO keturračių turą su gidu ir pridėk tai, ko reikia jūsų grupei: panoraminę elektrinę ar lietuvišką malkinę pirtį su pirtininku, vakarienę ar nakvynę nameliuose prie vandens.",
    tileSummary: "Keturračiai ir tai, ko norite: pirtis, vakarienė, nakvynė.",
    nights: 1,
    custom: true,
    items: [
      { kind: "quads" },
      { kind: "sauna", optional: true },
      { kind: "perPerson", id: "vakariene", title: "Vakarienė", note: "Užkandžiai, karštasis patiekalas, gaivieji gėrimai / kava.", price: range(35, 50), food: true, optional: true },
      { kind: "overnight" },
    ],
    overnight: "optional",
    saunaStart: null,
    program: [],
    photos: [
      { src: "/quads/marse/forest-charge.webp", alt: "Keturratis veržiasi miško takeliu pro šakas" },
      { src: "/quads/marse/quads-cabins-field.webp", alt: "Keturračiai pievoje, fone nameliai prie vandens" },
      { src: "/quads/marse/field-splash.webp", alt: "Vairuotojas mėlyna striuke pievoje taško žemes" },
      { src: "/landing/pirtis-02.webp", alt: "Pirties panoraminiai langai su vaizdu į vandenį" },
      { src: "/landing/nameliai-isore.webp", alt: "Nameliai prie vandens" },
    ],
  },
];

export function ciongoPackage(id: string | null | undefined): CiongoPackage | null {
  return CIONGO_PACKAGES.find((pkg) => pkg.id === id) ?? null;
}

/** What prices a package live: the two saunas (left out when not offered right now). */
export interface CiongoPriceSources {
  saunas: Partial<Record<CiongoSaunaChoice, SaunaRates>>;
}

export interface CiongoChoice {
  people: number;
  /** The visitor switched the quads off; the package is then priced without them. */
  noQuads?: boolean;
  /** The visitor switched the sauna off. */
  noSauna?: boolean;
  /** The visitor takes care of food themselves. */
  noFood?: boolean;
  /** Sauna hire: `CIONGO_SAUNA_HOURS` (default) or the full day (`FULL_DAY_HOURS`), which keeps it for this group alone. */
  saunaHours?: number;
  /** A paid space; without one the sauna's own room serves (free). */
  venue?: CiongoVenueId | null;
  /** Quads booked, 1 or 2 people on each (`ciongoQuadRange`); defaults to one per person. */
  quads?: number;
  /** Runs of the tour for a big event (`maxGuests` packages), each with `quads`; default 1. */
  runs?: number;
  sauna: CiongoSaunaChoice;
  /** A sauna master for the panoramic sauna; the wood-fired one always has one. */
  master?: boolean;
  /** How many of the group go to the sauna (not everyone who rides does); defaults to the whole group, up to what it holds. */
  saunaPeople?: number;
  /** Cabins for an "optional" package; ignored otherwise. */
  overnight: boolean;
  /** How many stay the night (not everyone does); defaults to the whole group. */
  overnightPeople?: number;
  /** Optional items the visitor added, by `ciongoItemKey`. */
  extras?: readonly string[];
  /** yyyy-mm-dd, or null: the sauna is then a weekday-weekend range. */
  day: string | null;
}

export interface CiongoLine {
  id: string;
  title: string;
  detail: string;
  amount: Money;
}

export interface CiongoEstimate {
  lines: CiongoLine[];
  total: Money;
  perPerson: Money;
}

/** The table price for `hours`, or the next longer length on offer. */
function tablePrice(table: PriceTable, hours: number): number | null {
  const length = Object.keys(table).map(Number).sort((a, b) => a - b).find((h) => h >= hours);
  return length === undefined ? null : table[length];
}

/**
 * The sauna for the group (3 hours, or `hours`): Mon-Thu and Fri-Sun prices (equal once the day is known, or the weekend one for a
 * `weekend` package). Guests are counted up to what the sauna holds (`maxParty`); a bigger group shares it in turns.
 * Null when that sauna is not offered.
 */
export function ciongoSaunaPrice(choice: CiongoSaunaChoice, people: number, sources: CiongoPriceSources, day: string | null, weekendOnly = false, hours = CIONGO_SAUNA_HOURS): Money | null {
  const rates = sources.saunas[choice];
  if (!rates) return null;
  const extra = guestSurcharge(Math.min(people, rates.maxParty || people), rates);
  const weekday = tablePrice(rates.weekdayPrices, hours);
  const weekend = tablePrice(rates.weekendPrices, hours);
  if (day) {
    // The day's own table, so a season's price applies.
    const price = tablePrice(pricesFor(rates, day), hours);
    return price === null ? null : range(price + extra, price + extra);
  }
  if (weekday === null || weekend === null) return null;
  if (weekendOnly) return range(weekend + extra, weekend + extra);
  return range(Math.min(weekday, weekend) + extra, Math.max(weekday, weekend) + extra);
}

export const CIONGO_SAUNA_LABEL: Record<CiongoSaunaChoice, { title: string; note: string }> = {
  suomiska: { title: "Panoraminė elektrinė pirtis", note: "Privati." },
  malkine: { title: "Lietuviška malkinė pirtis", note: "Kūrenama malkomis." },
};

/** Whether the package's sauna comes with a master: always in the wood-fired one, by choice in the panoramic one. */
export const ciongoWithMaster = (sauna: CiongoSaunaChoice, master = false) => sauna === "malkine" || master;

/** How many can be in the sauna: from one up to the group, never over what the sauna holds (`maxParty`). */
export function ciongoSaunaPeopleRange(people: number, rates: SaunaRates | undefined): { min: number; max: number } {
  return { min: 1, max: Math.max(1, Math.min(people, rates?.maxParty || people)) };
}

/** The key of an optional item in `CiongoChoice.extras`. */
export function ciongoItemKey(item: PackageItem): string | null {
  if (item.kind === "sauna") return CIONGO_SAUNA_KEY;
  return item.kind === "group" || item.kind === "perPerson" ? item.id : null;
}

/** The optional items of a package (the sauna and food a visitor may add), with a short price label for the switch. */
export function ciongoOptionalItems(pkg: CiongoPackage): { key: string; title: string; note: string; priceLabel: string }[] {
  return pkg.items.flatMap((item) => {
    if (!("optional" in item) || !item.optional) return [];
    if (item.kind === "sauna") return [{ key: CIONGO_SAUNA_KEY, title: "Pirtis", note: `${CIONGO_SAUNA_HOURS} val. panoraminė elektrinė arba lietuviška malkinė su pirtininku`, priceLabel: "" }];
    if (item.kind !== "group" && item.kind !== "perPerson") return [];
    const amount = item.price.min === item.price.max ? `${item.price.min}` : `${item.price.min}-${item.price.max}`;
    return [{ key: item.id, title: item.title, note: item.note, priceLabel: `${amount} €${item.kind === "perPerson" ? " asmeniui" : " grupei"}` }];
  });
}

const sum = (lines: readonly CiongoLine[]): Money => lines.reduce((total, line) => range(total.min + line.amount.min, total.max + line.amount.max), range(0, 0));

/** The price of a package for a group. A sauna not offered right now leaves its line out. */
export function ciongoEstimate(pkg: CiongoPackage, choice: CiongoChoice, sources: CiongoPriceSources): CiongoEstimate {
  const people = choice.people;
  const extras = new Set(choice.extras ?? []);
  const lines = pkg.items.flatMap((item): CiongoLine[] => {
    if ("optional" in item && item.optional && !extras.has(ciongoItemKey(item) ?? "")) return [];
    if (choice.noFood && "food" in item && item.food) return [];
    switch (item.kind) {
      case "quads": {
        if (choice.noQuads) return [];
        const quads = choice.quads ?? ciongoQuadRange(people, CIONGO_QUADS, pkg).max;
        const runs = pkg.maxGuests ? Math.min(CIONGO_MAX_RUNS, Math.max(1, choice.runs ?? 1)) : 1;
        // The group price follows the quads in one run; every run is charged in full.
        const unit = quadTourUnitPrice(CIONGO_QUADS, quads);
        const seats = quads * CIONGO_RIDERS_PER_QUAD * runs;
        const riders = quads === people ? "po 1 asmenį" : people <= seats ? `${people} asm.` : `iki ${seats} asm. iš ${people}`;
        const amount = unit * quads * runs;
        return [{
          id: "keturraciai",
          title: runs > 1 ? `CIONGO keturračiai · ${runs} reisai` : "CIONGO keturračiai",
          detail: `${runs > 1 ? `${runs} × ` : ""}${quads} keturr. × ${unit} € · ${riders}`,
          amount: range(amount, amount),
        }];
      }
      case "sauna": {
        if (choice.noSauna) return [];
        const range = ciongoSaunaPeopleRange(people, sources.saunas[choice.sauna]);
        const bathers = Math.min(range.max, Math.max(range.min, choice.saunaPeople ?? range.max));
        const hours = choice.saunaHours ?? CIONGO_SAUNA_HOURS;
        const price = ciongoSaunaPrice(choice.sauna, bathers, sources, choice.day, pkg.weekend, hours);
        const label = CIONGO_SAUNA_LABEL[choice.sauna];
        if (!price) return [];
        const line = { id: "pirtis", title: `${label.title} · ${hoursLabel(hours).toLocaleLowerCase("lt-LT")}`, detail: `${bathers} asm. · ${label.note}`, amount: price };
        if (!ciongoWithMaster(choice.sauna, choice.master)) return [line];
        return [line, { id: "pirtininkas", title: "Pirtininkas", detail: "Veda pirties programą.", amount: { min: CIONGO_MASTER_PRICE, max: CIONGO_MASTER_PRICE } }];
      }
      case "overnight": {
        if (pkg.overnight === "none" || (pkg.overnight === "optional" && !choice.overnight)) return [];
        const nights = pkg.nights;
        const sleepers = Math.min(people, Math.max(1, choice.overnightPeople ?? people));
        return [{
          id: "nakvyne",
          title: nights > 1 ? `Nakvynė nameliuose · ${nights} naktys` : "Nakvynė nameliuose",
          detail: `${sleepers} asm.${nights > 1 ? ` × ${nights} n.` : ""} × ${CIONGO_OVERNIGHT_PER_PERSON.min}-${CIONGO_OVERNIGHT_PER_PERSON.max} €`,
          amount: range(CIONGO_OVERNIGHT_PER_PERSON.min * sleepers * nights, CIONGO_OVERNIGHT_PER_PERSON.max * sleepers * nights),
        }];
      }
      case "perPerson":
        return [{ id: item.id, title: item.title, detail: `${people} asm. × ${item.price.min === item.price.max ? item.price.min : `${item.price.min}-${item.price.max}`} €`, amount: range(item.price.min * people, item.price.max * people) }];
      case "group":
        return [{ id: item.id, title: item.title, detail: item.note, amount: item.price }];
    }
  });
  const venue = choice.venue && !ciongoHasOwnVenue(pkg) ? ciongoVenue(choice.venue, people, choice.day, pkg.weekend) : null;
  if (venue) {
    const foodId = ciongoFoodItem(pkg);
    const food = sum(lines.filter(({ id }) => id === foodId?.id));
    const gap = range(Math.max(0, venue.minSpend.min - food.max), Math.max(0, venue.minSpend.max - food.min));
    lines.push({ id: "erdve", title: venue.space.label, detail: venue.rent.max === 0 ? "Be nuomos mokesčio." : `Erdvės nuoma · ${venue.space.includedTime.toLocaleLowerCase("lt-LT")}`, amount: venue.rent });
    if (gap.max > 0) lines.push({ id: "erdve-min", title: "Iki minimalios sąskaitos", detail: "Maistui ir gėrimams šioje erdvėje.", amount: gap });
  }
  const total = sum(lines);
  return { lines, total, perPerson: range(Math.round(total.min / people), Math.round(total.max / people)) };
}

/** The smallest group a package is quoted for: one rider on each of the fewest quads. */
export const CIONGO_MIN_PEOPLE: number = CIONGO_QUADS.minUnits;

/** The lowest price of a package (`CIONGO_MIN_PEOPLE`): its own sauna (Finnish by default) on a weekday unless it is a weekend package, no optional items or cabins. */
export function ciongoFromPrice(pkg: CiongoPackage, sources: CiongoPriceSources): Money {
  return ciongoEstimate(pkg, { people: CIONGO_MIN_PEOPLE, sauna: pkg.sauna ?? "suomiska", overnight: false, day: null }, sources).total;
}

/** The "nuo" price per person (packages are quoted for different group sizes). */
export function ciongoFromPerPerson(pkg: CiongoPackage, sources: CiongoPriceSources): number {
  return Math.round(ciongoFromPrice(pkg, sources).min / CIONGO_MIN_PEOPLE);
}

/** The packages from the cheapest to the dearest by the "nuo" price shown on them; "Individualus paketas" first (owner); ties keep the list's order. */
export function ciongoPackagesByPrice(sources: CiongoPriceSources): CiongoPackage[] {
  return CIONGO_PACKAGES.map((pkg, index) => ({ pkg, index, from: ciongoFromPrice(pkg, sources).min }))
    .toSorted((a, b) => Number(b.pkg.custom ?? false) - Number(a.pkg.custom ?? false) || a.from - b.from || a.index - b.index)
    .map(({ pkg }) => pkg);
}
