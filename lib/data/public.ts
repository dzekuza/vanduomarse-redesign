import "server-only";
import { getCiongoFreeQuads } from "@/lib/data/ciongo";
import { cache } from "react";
import type { Sauna } from "@/lib/sauna";
import type { SaunaProgram } from "@/lib/sauna-programs";
import type { Upsell } from "@/lib/sauna-upsells";
import type { CalculatorCatalog, EventPreset } from "@/lib/event-pricing";
import {
  toCouponProduct,
  toEventPreset,
  toHHMM,
  toQuadSettings,
  toQuadTourAccessory,
  toQuadTourRoute,
  toQuadType,
  toSauna,
  toSaunaMaster,
  toSaunaProgram,
  toStayType,
  toUpsell,
} from "@/lib/admin/mappers";
import { getMasterReviews } from "@/lib/data/public-reviews";
import {
  MAX_STAY_NIGHTS,
  STAY_BOOKING_DAYS,
  type CabinAvailability,
  type StayType,
} from "@/lib/cabin";
import type { CouponProduct, WakeOffer } from "@/lib/coupons";
import type {
  CabinPageData,
  QuadPageData,
  SaunaPageData,
} from "./public-types";
import { QUAD_DAYS, quadTourLastDay, type QuadTaken } from "@/lib/quads";
import {
  CELEBRATION_WINDOW_DAYS,
  EVENTS_WINDOW_DAYS,
  type CelebrationScheduleData,
  type ParkEventData,
} from "@/lib/park-events";
import { saunaBookingDays, todayKey, vilniusHour } from "@/lib/sauna";
import { EVENT_WINDOW_DAYS, saunaSessionHref, sessionSaunaIds } from "@/lib/sauna-events";
import type { Tables } from "@/lib/supabase/database.types";
import { withPhotoUrl } from "@/lib/staff-photo";
import { supabaseEnv } from "@/lib/supabase/env";
import { saunaMasterHref } from "@/lib/sauna-masters";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Reads for the public pages. Each returns plain, serializable data (dates as
 * yyyy-mm-dd) for Client Components. They do not opt a page into per-request
 * rendering: a page that must be fresh on every request calls `connection()`
 * itself, and cached pages (ISR) get their live availability from
 * `/api/availability`.
 */

/** Days the sauna and cabin pickers show. */
export const SAUNA_DAYS = 14;
export const CABIN_DAYS = STAY_BOOKING_DAYS;
const ROW_PAGE_SIZE = 1000;

interface AvailabilityWindow {
  days: number;
  now: Date;
}

function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

function must<T>(
  res: { data: T | null; error: { message: string } | null },
  what: string,
): T {
  if (res.error || res.data === null)
    throw new Error(`${what}: ${res.error?.message ?? "no data"}`);
  return res.data;
}

/** Longest span (days after the first) `quad_taken` accepts in one call. */
const QUAD_TAKEN_MAX_SPAN = 59;

/** Splits from…to (yyyy-mm-dd, inclusive) into pieces of at most `span` days after their first day. */
function dayChunks(from: string, to: string, span: number): [string, string][] {
  const chunks: [string, string][] = [];
  for (let start = from; start <= to; start = addDays(start, span + 1)) {
    const end = addDays(start, span);
    chunks.push([start, end < to ? end : to]);
  }
  return chunks;
}

/** Busy ranges can exceed Supabase's response limit. Callers order by a unique row key. */
async function readAvailabilityRows<T>(
  read: (
    from: number,
    to: number,
  ) => PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
    count: number | null;
  }>,
  what: string,
): Promise<T[]> {
  const rows: T[] = [];
  while (true) {
    const result = await read(rows.length, rows.length + ROW_PAGE_SIZE - 1);
    const page = must(result, what);
    rows.push(...page);
    if (
      !page.length ||
      (result.count === null
        ? page.length < ROW_PAGE_SIZE
        : rows.length >= result.count)
    )
      return rows;
  }
}

const spotsLeft = (e: Tables<"events">) =>
  e.capacity === null ? undefined : Math.max(0, e.capacity - e.sold - e.held);

/**
 * A link-only sauna session (ADR-0152) by its id: RLS keeps it out of every listing read, so only this RPC returns it.
 * A malformed id, an unknown or past session, or a database without the migration all mean "no session".
 */
async function loadSharedSaunaSession(
  supabase: ReturnType<typeof createPublicClient>,
  id: string | undefined,
): Promise<Tables<"events">[]> {
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return [];
  const { data, error } = await supabase.rpc("shared_sauna_session", { p_id: id });
  if (error) {
    console.error("Shared sauna session:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * Saunas, extras, availability and the published sessions of the window. `sharedSessionId` (the `seansas` of a
 * /rezervacija link) adds that link-only session for this visitor; listings never pass it.
 */
export async function getSaunaPageData(
  availabilityWindow?: AvailabilityWindow,
  sharedSessionId?: string,
): Promise<SaunaPageData> {
  const supabase = createPublicClient();
  const now = availabilityWindow?.now ?? new Date();
  const today = todayKey(now);
  const { url } = supabaseEnv();
  // First: the saunas' seasons and end dates decide how many days of availability and sessions are needed.
  const allSaunas = must(
    await supabase
      // RLS limits anon to active and coming-soon saunas.
      .from("saunas")
      .select("*, sauna_upsell_links(upsell_id), sauna_seasons(*)")
      .or("active.eq.true,coming_soon.eq.true")
      .order("sort_order")
      .order("created_at"),
    "Saunas",
  ).map((r) => toSauna({ ...r, sauna_seasons: r.sauna_seasons.filter((s) => s.ends_on >= today) }, r.sauna_upsell_links, url));
  const days = availabilityWindow ? Math.max(availabilityWindow.days, saunaBookingDays(allSaunas.filter((s) => s.active), today)) : SAUNA_DAYS;
  const eventDays = availabilityWindow ? days : EVENT_WINDOW_DAYS;
  const last = addDays(
    today,
    Math.max(days, eventDays) - 1,
  );

  const [upsells, masters, programs, taken, events, shared] = await Promise.all(
    [
      supabase
        .from("sauna_upsells")
        .select("*")
        .eq("active", true)
        .order("sort_order"),
      supabase
        .from("sauna_masters")
        .select("*")
        .eq("active", true)
        .order("sort_order")
        .order("created_at"),
      supabase
        .from("sauna_programs")
        .select("*")
        .eq("active", true)
        .order("sort_order"),
      readAvailabilityRows(
        (from, to) =>
          supabase
            .rpc(
              "sauna_taken",
              { p_from: today, p_to: last },
              { count: "exact" },
            )
            .order("sauna_id")
            .order("day")
            .order("hour")
            .range(from, to),
        "Sauna availability",
      ),
      readAvailabilityRows(
        (from, to) =>
          supabase
            .from("events")
            .select("*", { count: "exact" })
            .eq("category", "pirtis")
            .eq("published", true)
            // Sessions without a capacity (unlimited places) are listed too: they take free registrations.
            .gte("date", today)
            .lte("date", addDays(today, eventDays - 1))
            .order("date")
            .order("start_time")
            .order("id")
            .range(from, to),
        "Sauna events",
      ),
      loadSharedSaunaSession(supabase, sharedSessionId),
    ],
  );
  // Inside the loaded window only (its availability is what the booking checks against), and never twice.
  const sharedEvents = shared.filter((e) => e.date <= last && !events.some((listed) => listed.id === e.id));

  const takenBySauna: Record<string, Record<string, number[]>> = {};
  for (const row of taken)
    ((takenBySauna[row.sauna_id] ??= {})[row.day] ??= []).push(row.hour);

  const activeUpsells = must(upsells, "Sauna upsells").map(toUpsell);
  const offered = new Set(activeUpsells.map((u) => u.id));
  const offeredSaunas = allSaunas.map((sauna) => ({ ...sauna, upsellIds: sauna.upsellIds.filter((id) => offered.has(id)) }));

  const masterById = new Map(must(masters, "Sauna masters").map((m) => [m.id, withPhotoUrl(toSaunaMaster(m), url)]));
  const masterReviews = await getMasterReviews();

  return {
    today,
    days,
    nowHour: vilniusHour(now),
    saunas: offeredSaunas.filter((s) => s.active),
    comingSoonSaunas: offeredSaunas.filter((s) => s.comingSoon),
    upsells: activeUpsells,
    masters: must(masters, "Sauna masters").map((m) => withPhotoUrl(toSaunaMaster(m), url)),
    programs: must(programs, "Sauna programs").map(toSaunaProgram),
    takenBySauna,
    events: [...events, ...sharedEvents].sort((a, b) => `${a.date}${a.start_time}`.localeCompare(`${b.date}${b.start_time}`)).map((e) => {
      const [venue, attendant] = e.place.split(" · ");
      // The chosen master (events.sauna_master_id) wins; older sessions carry the name as a "Pirtis · name" suffix.
      const master = e.sauna_master_id ? masterById.get(e.sauna_master_id) : undefined;
      const host = master?.name ?? attendant?.trim();
      return {
        key: e.id,
        title: e.title,
        host: host ?? e.place,
        venue: venue.trim(),
        hostName:
          host && !/^(atvira grupė|su pirtininku|be pirtininko)$/i.test(host)
            ? host
            : undefined,
        hostPhotoUrl: master?.photoUrl,
        hostBio: master?.description || undefined,
        hostRating: master ? masterReviews[master.id] && { average: masterReviews[master.id].average, total: masterReviews[master.id].total } : undefined,
        hostHref: master?.active ? saunaMasterHref(master.name) : undefined,
        date: e.date,
        time: toHHMM(e.start_time),
        minutes: e.duration_minutes,
        pricePerPerson: e.price ?? 0,
        regularPrice: e.regular_price ?? undefined,
        capacity: e.capacity ?? 0,
        spotsLeft: spotsLeft(e) ?? 0,
        blurb: e.blurb,
        description: e.description || undefined,
        programId: e.program_id,
        saunaIds: sessionSaunaIds({ saunaIds: e.sauna_ids, place: e.place }, allSaunas),
        registration: e.capacity === null ? true : undefined,
      };
    }),
  };
}

/** Listed (active) pirtininkai in their order, with their photo address. */
async function loadSaunaMasters() {
  const { data, error } = await createPublicClient().from("sauna_masters").select("*").eq("active", true).order("sort_order").order("created_at");
  if (error) {
    console.error("Pirtininkai", error.message);
    return [];
  }
  return data.map((m) => withPhotoUrl(toSaunaMaster(m), supabaseEnv().url));
}

export const getSaunaMasters = cache(loadSaunaMasters);

/** Active stay types (cabin sizes, camper pitches) in display order; RLS lets anon read inactive rows too, so filter here. */
async function loadStayTypes(): Promise<StayType[]> {
  const supabase = createPublicClient();
  return must(
    await supabase
      .from("stay_types")
      .select("*, stay_type_seasons(*)")
      .eq("active", true)
      .order("sort_order"),
    "Stay types",
  ).map(toStayType);
}

/** Memoised per request, so pages and readers that share it query Supabase once. */
export const getStayTypes = cache(loadStayTypes);

/** Active saunas for the event calculator: the same rows and rates as /pirtis, so quotes match real prices. */
async function getActiveSaunas(): Promise<Sauna[]> {
  const supabase = createPublicClient();
  const { url } = supabaseEnv();
  const rows = must(
    await supabase
      .from("saunas")
      .select("*, sauna_upsell_links(upsell_id), sauna_seasons(*)")
      .eq("active", true)
      .order("sort_order")
      .order("created_at"),
    "Saunas",
  );
  return rows.map((r) => toSauna(r, r.sauna_upsell_links, url));
}

/** Active private sauna programs (a whole sauna at a flat price), for the event calculator. */
async function getPrivatePrograms(): Promise<SaunaProgram[]> {
  const supabase = createPublicClient();
  const rows = must(
    await supabase
      .from("sauna_programs")
      .select("*")
      .eq("active", true)
      .eq("kind", "private")
      .order("sort_order"),
    "Sauna programs",
  );
  return rows.map(toSaunaProgram).filter((p) => p.saunaId !== null);
}

/** Active sauna extras (priedai), for the event calculator. */
async function getActiveUpsells(): Promise<Upsell[]> {
  const supabase = createPublicClient();
  return must(
    await supabase
      .from("sauna_upsells")
      .select("*")
      .eq("active", true)
      .order("sort_order"),
    "Sauna upsells",
  ).map(toUpsell);
}

/** Active event types of the calculator (renginio tipas), in the order set in /admin/kainos. */
async function getEventPresets(): Promise<EventPreset[]> {
  const supabase = createPublicClient();
  return must(
    await supabase
      .from("event_presets")
      .select("*")
      .eq("active", true)
      .order("sort_order"),
    "Event presets",
  ).map(toEventPreset);
}

/** How far ahead the public side reads hired event spaces (the database caps it at 400 days). */
const BOOKED_SPACE_DAYS = 400;

/**
 * Event spaces taken by staff hires and space events, per day (ADR-0161). Only day and space id leave the database.
 * Until the migration is applied nothing shows as taken.
 */
async function loadBookedSpaces(): Promise<Record<string, string[]>> {
  const today = todayKey();
  const result = await createPublicClient().rpc("booked_space_dates", { p_from: today, p_to: addDays(today, BOOKED_SPACE_DAYS) });
  const booked: Record<string, string[]> = {};
  if (result.error?.code === "PGRST202") return booked;
  for (const { booked_date, space_id } of must(result, "Booked spaces")) (booked[booked_date] ??= []).push(space_id);
  return booked;
}

/** Memoised per request: the calculator and the /sventes calendar share it. */
export const getBookedSpaces = cache(loadBookedSpaces);

/** Everything the event calculator reads from the database: cabin sizes, saunas, their private programs, extras, event types and taken spaces. */
async function loadCalculatorCatalog(): Promise<CalculatorCatalog> {
  const [stayTypes, saunas, programs, upsells, presets, bookedSpaces] = await Promise.all([
    getStayTypes(),
    getActiveSaunas(),
    getPrivatePrograms(),
    getActiveUpsells(),
    getEventPresets(),
    getBookedSpaces(),
  ]);
  return { stayTypes, saunas, programs, upsells, presets, bookedSpaces };
}

/** Memoised per request, so pages and readers that share it query Supabase once. */
export const getCalculatorCatalog = cache(loadCalculatorCatalog);

export async function getCabinPageData(
  availabilityWindow?: Pick<AvailabilityWindow, "now">,
): Promise<CabinPageData> {
  const supabase = createPublicClient();
  const today = todayKey(availabilityWindow?.now);
  // Last check-in day plus the longest stay.
  const last = addDays(today, STAY_BOOKING_DAYS + MAX_STAY_NIGHTS);
  const [stayTypes, rows] = await Promise.all([
    getStayTypes(),
    readAvailabilityRows(
      (from, to) =>
        supabase
          .rpc(
            "stay_occupancy",
            { p_from: today, p_to: last },
            { count: "exact" },
          )
          .order("day")
          .order("stay_type_id")
          .range(from, to),
      "Cabin availability",
    ),
  ]);

  const availability: CabinAvailability = {};
  for (const row of rows) {
    if (row.units === null) continue;
    (availability[row.day] ??= {})[row.stay_type_id] = Math.max(
      0,
      row.units - row.taken,
    );
  }
  return { today, stayTypes, availability };
}

/** "HH:MM" a start ("HH:MM[:SS]") plus `minutes` reaches, within the day. */
function endClock(start: string, minutes: number): string {
  const total = Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5)) + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

async function loadParkEvents(
  windowDays = EVENTS_WINDOW_DAYS,
  date?: string,
): Promise<ParkEventData[]> {
  const supabase = createPublicClient();
  const today = date ?? todayKey();
  // Sauna masters' names for the details popup; a failed read only leaves the name out.
  const masters = await supabase.from("sauna_masters").select("*");
  const masterById = new Map((masters.data ?? []).map((m) => [m.id, withPhotoUrl(toSaunaMaster(m), supabaseEnv().url)]));
  const rows = await readAvailabilityRows(
    (from, to) =>
      supabase
        .from("events")
        .select("*", { count: "exact" })
        .eq("published", true)
        .gte("date", today)
        .lte("date", addDays(today, windowDays - 1))
        .order("date")
        .order("start_time")
        .order("id")
        .range(from, to),
    "Events",
  );

  return rows.map((e) => ({
    key: e.id,
    title: e.title,
    category: e.category,
    date: e.date,
    time: toHHMM(e.start_time),
    place: e.place,
    blurb: e.blurb,
    price: e.price,
    regularPrice: e.regular_price ?? undefined,
    spotsLeft: spotsLeft(e),
    capacity: e.capacity ?? undefined,
    endTime: e.duration_minutes ? endClock(e.start_time, e.duration_minutes) : undefined,
    host: e.sauna_master_id ? masterById.get(e.sauna_master_id)?.name : undefined,
    hostPhotoUrl: e.sauna_master_id ? masterById.get(e.sauna_master_id)?.photoUrl : undefined,
    hostBio: e.sauna_master_id ? masterById.get(e.sauna_master_id)?.description || undefined : undefined,
    hostHref: e.sauna_master_id && masterById.get(e.sauna_master_id)?.active ? saunaMasterHref(masterById.get(e.sauna_master_id)!.name) : undefined,
    // A quad tour registers in place like every other event (ADR-0147): /rezervacija's CIONGO tab is a package inquiry with no
    // date, so it could not book that departure.
    cta:
      e.category === "pirtis" && e.capacity !== null
        ? { label: "Pirkti bilietą", href: saunaSessionHref(e.id) }
        : { label: "Registruotis" },
  }));
}

/** Memoised per request, so pages and readers that share it query Supabase once. */
export const getParkEvents = cache(loadParkEvents);

/** Public event details, the dates explicitly marked private by staff and the event spaces already hired. */
export async function getCelebrationSchedule(): Promise<CelebrationScheduleData> {
  const today = todayKey();
  const supabase = createPublicClient();
  const [events, dates, bookedSpaces] = await Promise.all([
    getParkEvents(CELEBRATION_WINDOW_DAYS, today),
    supabase.rpc("private_event_dates", {
      p_from: today,
      p_to: addDays(today, CELEBRATION_WINDOW_DAYS - 1),
    }),
    getBookedSpaces(),
  ]);
  // Until the calendar migration is applied the published event schedule can still render.
  const privateDates =
    dates.error?.code === "PGRST202"
      ? []
      : must(dates, "Private event dates").map(({ event_date }) => event_date);
  return { today, events, privateDates, bookedSpaces };
}

/** Active coupon products for /kuponai (RLS limits anon to active rows). */
async function loadCouponProducts(): Promise<CouponProduct[]> {
  const supabase = createPublicClient();
  return must(
    await supabase
      .from("coupon_products")
      .select("*")
      .eq("active", true)
      .order("sort_order"),
    "Coupon products",
  ).map(toCouponProduct);
}

/** Memoised per request, so pages and readers that share it query Supabase once. */
export const getCouponProducts = cache(loadCouponProducts);

/** Bracelet plans currently available to buy online. */
export const getOnlinePlans = cache(async () => {
  return createPublicClient().rpc("online_plans");
});

/** WAKE offers: coupon rides, plus the bracelet plans sold online (season passes). Plans need `online_plans()`; without it only coupons show. */
async function loadWakeOffers(): Promise<WakeOffer[]> {
  const [products, plans] = await Promise.all([
    getCouponProducts(),
    getOnlinePlans(),
  ]);
  // A missing function (migration not applied yet) is expected and quiet; any other failure must leave a trace.
  if (plans.error && plans.error.code !== "PGRST202")
    console.error("Public data: online_plans failed", plans.error.message);
  const planOffers: WakeOffer[] = (plans.data ?? []).map((plan) => ({
    id: plan.id,
    kind: "paslauga",
    service: "kabelis",
    name: plan.name,
    description: plan.description,
    value: plan.price,
    active: true,
    planId: plan.id,
    planCategory: plan.category,
  }));
  return [
    ...products.filter(({ service }) => service === "kabelis"),
    ...planOffers,
  ];
}

export const getWakeOffers = cache(loadWakeOffers);

/** Days of guided tours the quad page lists. */
const TOUR_DAYS = 60;

/** Fleet, opening hours, hourly availability and upcoming tours for /keturraciai. */
export async function getQuadPageData(
  availabilityWindow?: AvailabilityWindow,
): Promise<QuadPageData> {
  const supabase = createPublicClient();
  const now = availabilityWindow?.now ?? new Date();
  const today = todayKey(now);
  // Tours are requested up to QUAD_TOUR_BOOK_UNTIL, so availability (ours and CIONGO's) is loaded at least that far.
  const last = quadTourLastDay(addDays(
    today,
    availabilityWindow ? availabilityWindow.days - 1 : QUAD_DAYS,
  ));
  const partnerDays: string[] = [];
  for (let day = today; day <= last; day = addDays(day, 1)) partnerDays.push(day);
  const [types, settings, taken, tours, routes, accessories, partnerFree] =
    await Promise.all([
      supabase
        .from("quad_types")
        .select("*")
        .eq("active", true)
        .order("sort_order"),
      supabase.from("quad_settings").select("*").single(),
      // `quad_taken` reads at most 60 days per call; the tour calendar runs further (QUAD_TOUR_BOOK_UNTIL).
      Promise.all(
        dayChunks(today, last, QUAD_TAKEN_MAX_SPAN).map(([chunkFrom, chunkTo]) =>
          readAvailabilityRows(
            (from, to) =>
              supabase
                .rpc(
                  "quad_taken",
                  { p_from: chunkFrom, p_to: chunkTo },
                  { count: "exact" },
                )
                .order("day")
                .order("hour")
                .order("quad_type_id")
                .range(from, to),
            "Quad availability",
          ),
        ),
      ).then((chunks) => chunks.flat()),
      supabase
        .from("events")
        .select("*")
        .eq("category", "keturratis")
        .not("capacity", "is", null)
        .is("tour_route_id", null)
        .gte("date", today)
        .lte("date", addDays(today, TOUR_DAYS - 1))
        .order("date")
        .order("start_time"),
      // RLS limits anon to active rows.
      supabase
        .from("quad_tour_routes")
        .select("*")
        .eq("active", true)
        .order("sort_order")
        .order("id"),
      supabase
        .from("quad_tour_accessories")
        .select("*")
        .eq("active", true)
        .order("sort_order")
        .order("id"),
      getCiongoFreeQuads(partnerDays),
    ]);

  const takenMap: QuadTaken = {};
  for (const row of taken)
    ((takenMap[row.day] ??= {})[row.quad_type_id] ??= {})[row.hour] = row.taken;

  return {
    today,
    nowHour: vilniusHour(now),
    types: must(types, "Quad types").map(toQuadType),
    settings: toQuadSettings(must(settings, "Quad settings")),
    taken: takenMap,
    tourRoutes: must(routes, "Quad tour routes").map(toQuadTourRoute),
    tourAccessories: must(accessories, "Quad tour accessories").map(
      toQuadTourAccessory,
    ),
    partnerFree,
    tours: must(tours, "Quad tours").map((e) => ({
      key: e.id,
      title: e.title,
      date: e.date,
      time: toHHMM(e.start_time),
      minutes: e.duration_minutes,
      pricePerPerson: e.price ?? 0,
      spotsLeft: spotsLeft(e) ?? 0,
      blurb: e.blurb,
      place: e.place,
    })),
  };
}
