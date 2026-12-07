import type { QuadPageData } from "@/lib/data/public-types";
import { freeAt, hourLabel, MAX_QUAD_RENTAL_UNITS, quadTourFirstDay, quadTourGuideUnits, quadTourMaxUnits, quadTourUnitPrice, type QuadTourAccessory, type QuadTourRoute } from "@/lib/quads";
import type { PlanLine, When } from "@/lib/reservation";
import { hoursLabel, longDateLabel, nextDays, pastHourOn } from "@/lib/sauna";

/** A chosen tour: route, start hour on the chosen day, quads and gear quantities by accessory id. */
export interface QuadTourPick {
  routeId: string;
  startHour: number;
  units: number;
  accessories?: Record<string, number>;
}

export interface QuadTourSlot {
  hour: number;
  free: number;
}

export const QUAD_TOUR_MAX_ACCESSORIES = MAX_QUAD_RENTAL_UNITS * 2;

export interface QuadTourAccessoryItem {
  id: string;
  name: string;
  units: number;
  price: number;
  total: number;
}

/** Gear priced from the catalogue the database serves; `create_quad_tour_rental` prices it again. */
export function quadTourAccessories(catalogue: readonly QuadTourAccessory[], accessories?: Record<string, number>): { items: QuadTourAccessoryItem[]; total: number; ok: boolean; count: number } {
  const items: QuadTourAccessoryItem[] = [];
  if (accessories === undefined) return { items, total: 0, ok: true, count: 0 };
  if (!accessories || typeof accessories !== "object" || Array.isArray(accessories)) return { items, total: 0, ok: false, count: 0 };

  let ok = true;
  for (const [id, units] of Object.entries(accessories)) {
    const accessory = catalogue.find((entry) => entry.id === id);
    if (!accessory && units === 0) continue;
    if (!accessory || !Number.isInteger(units) || units < 0 || units > QUAD_TOUR_MAX_ACCESSORIES) {
      ok = false;
      continue;
    }
    if (units > 0) items.push({ id, name: accessory.name, units, price: accessory.price, total: units * accessory.price });
  }
  return {
    items,
    total: ok ? items.reduce((sum, item) => sum + item.total, 0) : 0,
    ok,
    count: items.reduce((sum, item) => sum + item.units, 0),
  };
}

/** Future starts with per-type inventory held for the full route, including full slots. */
export function quadTourSlots(data: Pick<QuadPageData, "settings" | "types" | "taken" | "today" | "nowHour"> & Partial<Pick<QuadPageData, "partnerFree">>, day: string, hours: number, busy: readonly number[] = []): QuadTourSlot[] {
  const { settings, types, taken, today, nowHour } = data;
  if (day < today || !Number.isInteger(hours) || hours < 1) return [];
  const past = pastHourOn(day, today, nowHour);
  const first = Math.max(settings.openHour, past + 1);
  const fleet = types.filter(({ active }) => active);
  return Array.from({ length: Math.max(0, settings.closeHour - first - hours + 1) }, (_, index) => {
    const hour = first + index;
    const occupied = Array.from({ length: hours }, (_, offset) => hour + offset);
    // CIONGO's own bookings cap the day too: their quads are the ones brought to the park (ADR-0144).
    const free = occupied.some((part) => busy.includes(part)) ? 0 : Math.min(
      MAX_QUAD_RENTAL_UNITS,
      data.partnerFree?.[day] ?? Number.POSITIVE_INFINITY,
      fleet.reduce((sum, type) => sum + Math.min(...occupied.map((part) => freeAt(type, taken, day, part))), 0),
    );
    return { hour, free };
  });
}

/**
 * Starts of a route on a day: any hour the free fleet covers the whole route with at least its minimum number of quads (plus guides' quads).
 * None before `quadTourFirstDay`: CIONGO needs two days to bring the quads.
 */
export function quadTourStarts(data: Pick<QuadPageData, "settings" | "types" | "taken" | "today" | "nowHour"> & Partial<Pick<QuadPageData, "partnerFree">>, day: string, route: Pick<QuadTourRoute, "hours" | "price" | "minUnits" | "maxUnits" | "groupFrom" | "groupPrice" | "guidesFrom" | "guideUnits">, busy: readonly number[] = []) {
  if (day < quadTourFirstDay(data.today)) return [];
  return quadTourSlots(data, day, route.hours, busy).filter(({ free }) => quadTourMaxUnits(route, free) >= route.minUnits);
}

/** The plan line of a chosen tour. The database prices the request again when it is filed. */
export function quadTourPlan(data: QuadPageData, when: When, pick: QuadTourPick | null, busy: readonly number[] = []): { line: PlanLine; ok: boolean; hours: number[]; maxUnits: number; route: QuadTourRoute } | null {
  const route = data.tourRoutes.find(({ id }) => id === pick?.routeId);
  if (!pick || !route) return null;
  const start = quadTourStarts(data, when.day, route, busy).find(({ hour }) => hour === pick.startHour);
  const maxUnits = quadTourMaxUnits(route, start?.free ?? 0);
  const validUnits = Number.isInteger(pick.units) && pick.units >= 1 && pick.units <= route.maxUnits;
  const guides = validUnits ? quadTourGuideUnits(route, pick.units) : 0;
  const accessories = quadTourAccessories(data.tourAccessories, pick.accessories);
  const ok = validUnits && pick.units >= route.minUnits && pick.units <= maxUnits && accessories.ok;
  const time = Number.isInteger(pick.startHour) && pick.startHour >= 0 && pick.startHour + route.hours <= 24
    ? `${hourLabel(pick.startHour)}-${hourLabel(pick.startHour + route.hours)}`
    : "Pasirink laiką";
  return {
    line: {
      id: "keturraciai",
      title: `${route.name} turas`,
      detail: [
        `${pick.units} × Keturratis · ${hoursLabel(route.hours)}`,
        ...(guides > 0 ? [`${guides} vedliai (be papildomo mokesčio)`] : []),
        ...accessories.items.map((item) => `${item.units} × ${item.name}`)].join(" · "),
      schedule: `${longDateLabel(nextDays(when.day, 1)[0])}, ${time}`,
      price: validUnits && accessories.ok ? quadTourUnitPrice(route, pick.units) * pick.units + accessories.total : 0,
    },
    ok,
    hours: ok ? Array.from({ length: route.hours }, (_, offset) => pick.startHour + offset) : [],
    maxUnits,
    route,
  };
}

/** The gear of a pick as the request wants it: only the items with a quantity. */
export function quadTourGear(accessories?: Record<string, number>): { id: string; units: number }[] {
  return Object.entries(accessories ?? {}).flatMap(([id, units]) => (units > 0 ? [{ id, units }] : []));
}
