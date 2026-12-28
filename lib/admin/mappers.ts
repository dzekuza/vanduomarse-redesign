import { isPermissionId } from "@/lib/admin/permissions";
import type { StaySeason, StayType } from "@/lib/cabin";
import type { CouponProduct } from "@/lib/coupons";
import { isReviewService } from "@/lib/review-text";
import { isDiscountService, type DiscountCode } from "@/lib/discount-codes";
import { PASS_STATUS, type PassStatus } from "@/lib/plan-pass";
import { DEFAULT_QUAD_TOUR_MAX_UNITS, type QuadSettings, type QuadTourAccessory, type QuadTourRoute, type QuadType } from "@/lib/quads";
import type { Tables } from "@/lib/supabase/database.types";
import { allLengths, saunaPhotoUrl, type PriceTable, type Sauna, type SaunaRates, type SaunaSeason } from "@/lib/sauna";
import type { SaunaProgram } from "@/lib/sauna-programs";
import type { LessonInstructor } from "@/lib/lessons";
import type { SaunaMaster } from "@/lib/sauna-masters";
import type { Upsell } from "@/lib/sauna-upsells";
import { isNotificationTopic } from "@/lib/notification-topics";
import type { EventPreset } from "@/lib/event-pricing";
import type { ManagedSpace } from "@/lib/space-booking";
import type { Block, Booking, ManagedEventPreset, SpaceBooking, ExternalBlock, ExternalCalendar, Coupon, Inquiry, ManagedEvent, PaymentInfo, PaymentStatus, PlanPass, PriceItem, Purchase, NotificationRecipient, StaffNotification, QuadRental, Rider, RiderCard, RiderComment, RiderDocument, RiderSession, RiderWaiver, RidePlan, RidePlanCategory, StaffMember, StaffPaymentMethod, Review, StaffRole, TourTicket } from "./types";

/**
 * Database rows (snake_case, nulls) -> app models (camelCase, optionals).
 * Pure functions, shared by the admin loader and the public data layer.
 */

type BookingRow = Tables<"bookings"> & { booking_extras: Pick<Tables<"booking_extras">, "name" | "unit" | "quantity">[] };
type CouponRow = Tables<"coupons"> & { coupon_redemptions: Pick<Tables<"coupon_redemptions">, "id" | "amount" | "note" | "created_at">[] };
type TicketRow = Tables<"event_tickets"> & { events: Pick<Tables<"events">, "title" | "date" | "start_time"> };
type InquiryRow = Tables<"inquiries"> & { inquiry_notes: Pick<Tables<"inquiry_notes">, "text" | "created_at">[] };
type QuadRentalRow = Tables<"quad_rentals"> & { quad_rental_items?: Pick<Tables<"quad_rental_items">, "quad_type_id" | "units">[] };

const PAYMENT_STATUSES: readonly string[] = ["laukia", "apmoketa", "pasibaige", "nepavyko", "grazinta"];
const isPaymentStatus = (value: string): value is PaymentStatus => PAYMENT_STATUSES.includes(value);

export function toPaymentInfo(r: Tables<"payments">): PaymentInfo | null {
  if (!isPaymentStatus(r.status)) return null;
  return { id: r.id, status: r.status, amount: r.amount, refunded: r.refunded, pointsDiscount: r.points_discount, couponDiscount: r.coupon_discount, paidAt: r.paid_at ?? undefined, needsReview: r.needs_review };
}

/** "19:00:00" -> "19:00" */
export const toHHMM = (time: string) => time.slice(0, 5);

/** How a staff-entered request was paid at entry; nothing for a request that was not (or was paid online). */
function staffPaid(r: { paid_at: string | null; payment_method: string | null }): { paidAt?: string; paymentMethod?: StaffPaymentMethod } {
  if (!r.paid_at) return {};
  return { paidAt: r.paid_at, paymentMethod: r.payment_method === "kortele" || r.payment_method === "grynais" ? r.payment_method : undefined };
}

export function toBooking(r: BookingRow): Booking {
  return {
    id: r.id,
    reference: r.reference,
    kind: r.kind,
    customer: { name: r.customer_name, email: r.customer_email ?? "", phone: r.customer_phone ?? "" },
    date: r.date,
    startHour: r.start_hour ?? undefined,
    hours: r.hours ?? undefined,
    nights: r.nights ?? undefined,
    stayTypeId: r.stay_type_id ?? undefined,
    stayUnits: r.kind === "pirtis" ? undefined : (r.stay_units ?? 1),
    saunaId: r.sauna_id ?? undefined,
    guests: r.guests,
    extras: r.booking_extras.map((x) => (x.unit === "vienetui" ? `${x.name} × ${x.quantity}` : x.name)),
    total: r.total,
    status: r.status,
    cancelledByCustomer: r.cancelled_by_customer || undefined,
    createdAt: r.created_at,
    source: r.source,
    note: r.note ?? undefined,
    ...staffPaid(r),
    riderId: r.rider_id ?? undefined,
  };
}

export function toBlock(r: Tables<"sauna_blocks">): Block {
  return { id: r.id, saunaId: r.sauna_id, date: r.date, hour: r.hour, reason: r.reason };
}

const hhmm = (t: string) => t.slice(0, 5);

export function toSpaceBooking(r: Tables<"space_bookings">): SpaceBooking {
  return {
    id: r.id,
    date: r.date,
    endDate: r.end_date,
    startTime: hhmm(r.start_time),
    endTime: hhmm(r.end_time),
    spaces: r.spaces,
    customer: { name: r.customer_name, surname: r.customer_surname, phone: r.customer_phone, email: r.customer_email ?? "" },
    guests: r.guests,
    price: Number(r.price),
    status: r.status,
    note: r.note,
    createdAt: r.created_at,
  };
}

export function toSpace(r: Tables<"spaces">): ManagedSpace {
  return {
    id: r.id,
    label: r.label,
    blurb: r.blurb,
    maxGuests: r.max_guests,
    priceWeekday: r.price_weekday === null ? null : Number(r.price_weekday),
    priceWeekend: r.price_weekend === null ? null : Number(r.price_weekend),
    wholePark: r.whole_park,
    active: r.active,
    sortOrder: r.sort_order,
  };
}

export function toInquiry(r: InquiryRow): Inquiry {
  return {
    id: r.id,
    createdAt: r.created_at,
    customer: { name: r.customer_name, email: r.customer_email ?? "", phone: r.customer_phone ?? "" },
    source: r.source,
    eventType: r.event_type,
    date: r.date ?? "",
    guests: r.guests,
    space: r.space,
    estimate: r.estimate_min !== null && r.estimate_max !== null ? { min: r.estimate_min, max: r.estimate_max } : null,
    message: r.message,
    status: r.status,
    notes: r.inquiry_notes
      .toSorted((a, b) => a.created_at.localeCompare(b.created_at))
      .map((n) => ({ at: n.created_at, text: n.text })),
    ...inquiryStays(r.calculator_input),
    saunas: inquirySaunas(r.calculator_input),
    acceptedAt: r.accepted_at ?? undefined,
  };
}

function pickExtras(extras: unknown): Record<string, number> {
  if (typeof extras !== "object" || extras === null || Array.isArray(extras)) return {};
  return Object.fromEntries(Object.entries(extras).flatMap(([id, qty]) => (Number.isInteger(qty) && Number(qty) > 0 ? [[id, Number(qty)] as const] : [])));
}

/** The saunas in a calculator quote (`saunas`: sauna id -> hours, start hour or null). */
function inquirySaunas(input: Tables<"inquiries">["calculator_input"]): Inquiry["saunas"] {
  const record = typeof input === "object" && input !== null && !Array.isArray(input) ? input : {};
  const picked = record.saunas;
  if (typeof picked !== "object" || picked === null || Array.isArray(picked)) return [];
  return Object.entries(picked).flatMap(([saunaId, pick]) => {
    if (typeof pick !== "object" || pick === null || Array.isArray(pick)) return [];
    const hours = Number(pick.hours);
    const start = pick.startHour;
    return Number.isInteger(hours) && hours > 0
      ? [{ saunaId, hours, startHour: typeof start === "number" && Number.isInteger(start) ? start : null, programId: typeof pick.programId === "string" && pick.programId ? pick.programId : null, extras: pickExtras(pick.extras) }]
      : [];
  });
}

/** The cabins in a calculator quote: `cabinUnits` (stay type id -> count; the first calculator keyed by size, "2" / "4") and `cabinNights`. */
function inquiryStays(input: Tables<"inquiries">["calculator_input"]): Pick<Inquiry, "stays" | "stayNights"> {
  const record = typeof input === "object" && input !== null && !Array.isArray(input) ? input : {};
  const units = record.cabinUnits;
  const nights = Number(record.cabinNights);
  const stays = typeof units === "object" && units !== null && !Array.isArray(units)
    ? Object.entries(units).flatMap(([key, count]) => {
        const n = Number(count);
        return Number.isInteger(n) && n > 0 ? [{ typeId: /^\d+$/.test(key) ? `namelis-${key}` : key, units: n }] : [];
      })
    : [];
  return { stays, stayNights: Number.isInteger(nights) && nights >= 1 ? nights : 1 };
}

export function toManagedEvent(r: Tables<"events">): ManagedEvent {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    date: r.date,
    time: toHHMM(r.start_time),
    durationMinutes: r.duration_minutes ?? undefined,
    place: r.place,
    blurb: r.blurb,
    price: r.price,
    regularPrice: r.regular_price ?? undefined,
    capacity: r.capacity,
    sold: r.sold,
    held: r.held,
    published: r.published,
    calendarPrivate: r.calendar_private ?? false,
    unlisted: r.unlisted ?? false,
    description: r.description ?? "",
    programId: r.program_id ?? undefined,
    saunaMasterId: r.sauna_master_id ?? undefined,
    instructorId: r.instructor_id ?? undefined,
    saunaIds: r.category === "pirtis" ? (r.sauna_ids ?? []) : undefined,
    tourRouteId: r.tour_route_id ?? undefined,
    spaceId: r.space_id ?? undefined,
  };
}

export function toEventPreset(r: Tables<"event_presets">): EventPreset {
  return { id: r.id, label: r.label, perGuest: { min: Number(r.per_guest_min), max: Number(r.per_guest_max) }, adults: r.adults, kids: r.kids };
}

export function toManagedEventPreset(r: Tables<"event_presets">): ManagedEventPreset {
  return { ...toEventPreset(r), active: r.active, sortOrder: r.sort_order };
}

export function toPriceItem(r: Tables<"price_items">): PriceItem {
  return { id: r.id, group: r.group, label: r.label, unit: r.unit, value: r.value, max: r.max ?? undefined };
}

type RatesRow = Pick<
  Tables<"saunas">,
  | "weekday_prices" | "weekend_prices" | "included_guests" | "extra_guest_fee" | "turnaround_hours"
  | "max_party" | "min_hours" | "max_hours" | "open_hour" | "close_hour"
>;

/** `{ "2": 160 }` from the database -> `{ 2: 160 }`; anything that is not a price is dropped. */
function toPriceTable(value: Tables<"saunas">["weekday_prices"]): PriceTable {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const table: PriceTable = {};
  for (const [hours, price] of Object.entries(value)) if (typeof price === "number") table[Number(hours)] = price;
  return table;
}

export function toSaunaSeason(r: Tables<"sauna_seasons">): SaunaSeason {
  return { id: r.id, startsOn: r.starts_on, endsOn: r.ends_on, weekdayPrices: toPriceTable(r.weekday_prices), weekendPrices: toPriceTable(r.weekend_prices) };
}

export function toSaunaRates(r: RatesRow, seasons: Tables<"sauna_seasons">[] = []): SaunaRates {
  return {
    weekdayPrices: toPriceTable(r.weekday_prices),
    weekendPrices: toPriceTable(r.weekend_prices),
    includedGuests: r.included_guests,
    extraGuestFee: r.extra_guest_fee,
    turnaroundHours: r.turnaround_hours,
    maxParty: r.max_party,
    minHours: r.min_hours,
    maxHours: r.max_hours,
    openHour: r.open_hour,
    closeHour: r.close_hour,
    seasons: seasons.map(toSaunaSeason).toSorted((a, b) => a.startsOn.localeCompare(b.startsOn)),
  };
}

/** Model -> `saunas` rate columns (seasons are saved apart). The shortest and longest length are derived from all tables. */
export function fromSaunaRates(r: SaunaRates): RatesRow {
  const lengths = allLengths(r);
  return {
    weekday_prices: r.weekdayPrices,
    weekend_prices: r.weekendPrices,
    included_guests: r.includedGuests,
    extra_guest_fee: r.extraGuestFee,
    turnaround_hours: r.turnaroundHours,
    max_party: r.maxParty,
    min_hours: Math.min(...lengths),
    max_hours: Math.max(...lengths),
    open_hour: r.openHour,
    close_hour: r.closeHour,
  };
}

/** `links` are the sauna's rows of `sauna_upsell_links`; photo paths become public URLs of `supabaseUrl`. */
export function toSauna(r: Tables<"saunas"> & { sauna_seasons?: Tables<"sauna_seasons">[] }, links: Pick<Tables<"sauna_upsell_links">, "upsell_id">[], supabaseUrl: string): Sauna {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    features: r.features,
    photos: r.photos.map((path) => ({ path, url: saunaPhotoUrl(supabaseUrl, path) })),
    rates: toSaunaRates(r, r.sauna_seasons),
    lastBookableOn: r.last_bookable_on,
    upsellIds: links.map((l) => l.upsell_id),
    active: r.active,
    comingSoon: r.coming_soon,
    sortOrder: r.sort_order,
  };
}

export function toUpsell(r: Tables<"sauna_upsells">): Upsell {
  return { id: r.id, name: r.name, description: r.description, price: r.price, unit: r.unit, maxQty: r.max_qty, minHours: r.min_hours, active: r.active };
}

export function toSaunaMaster(r: Tables<"sauna_masters">): SaunaMaster {
  return { id: r.id, name: r.name, description: r.description, photoPath: r.photo_path ?? undefined, price: r.price, minHours: r.min_hours, active: r.active, sortOrder: r.sort_order };
}

export function toLessonInstructor(r: Tables<"lesson_instructors">): LessonInstructor {
  return { id: r.id, name: r.name, active: r.active, sortOrder: r.sort_order, userId: r.user_id ?? undefined };
}

export function toSaunaProgram(r: Tables<"sauna_programs">): SaunaProgram {
  return {
    id: r.id,
    name: r.name,
    label: r.label,
    description: r.description,
    kind: r.kind as SaunaProgram["kind"],
    pricing: r.pricing as SaunaProgram["pricing"],
    price: r.price,
    childPrice: r.child_price,
    durationMinutes: r.duration_minutes,
    capacity: r.capacity,
    saunaId: r.sauna_id,
    active: r.active,
    sortOrder: r.sort_order,
  };
}

export function toCouponProduct(r: Tables<"coupon_products">): CouponProduct {
  return { id: r.id, kind: r.kind, service: r.service, name: r.name, description: r.description, value: r.value, active: r.active };
}

export function toReview(r: Tables<"reviews">): Review {
  return {
    id: r.id,
    reference: r.reference,
    service: isReviewService(r.service) ? r.service : "renginys",
    visitDate: r.visit_date,
    customerName: r.customer_name,
    sentVia: r.sent_via,
    sentAt: r.sent_at,
    rating: r.rating,
    comment: r.comment,
    submittedAt: r.submitted_at,
    showOnSite: r.show_on_site,
  };
}

/** `usage` null = the usage query failed (shown as unknown, never as zero). */
export function toDiscountCode(r: Tables<"discount_codes">, usage: { uses: number; discount_total: number } | null | undefined): DiscountCode {
  return {
    id: r.id,
    code: r.code,
    kind: r.kind,
    value: Number(r.value),
    services: r.services.filter(isDiscountService),
    validFrom: r.valid_from,
    validUntil: r.valid_until,
    maxUses: r.max_uses,
    active: r.active,
    note: r.note ?? "",
    createdAt: r.created_at,
    uses: usage === null ? null : (usage?.uses ?? 0),
    discountTotal: usage === null ? null : Number(usage?.discount_total ?? 0),
  };
}

export function toCoupon(r: CouponRow): Coupon {
  return {
    id: r.id,
    reference: r.reference,
    code: r.code ?? undefined,
    productName: r.product_name,
    kind: r.kind,
    service: r.service,
    faceValue: r.face_value,
    balance: r.balance,
    status: r.status,
    buyer: { name: r.buyer_name, email: r.buyer_email },
    recipientName: r.recipient_name,
    recipientEmail: r.recipient_email,
    message: r.message,
    createdAt: r.created_at,
    paidAt: r.paid_at ?? undefined,
    expiresAt: r.expires_at ?? undefined,
    redemptions: r.coupon_redemptions
      .toSorted((a, b) => a.created_at.localeCompare(b.created_at))
      .map((x) => ({ id: x.id, amount: x.amount, note: x.note, at: x.created_at })),
    paidOnline: !!r.stripe_payment_intent_id,
    paidAmount: r.paid_amount ?? Math.round((r.face_value - r.discount_amount) * 100) / 100,
    refundedAmount: r.refunded_amount,
    riderId: r.rider_id ?? undefined,
  };
}

export function toRidePlan(r: Tables<"ride_plans">): RidePlan {
  return { id: r.id, name: r.name, description: r.description, price: r.price, category: r.category as RidePlanCategory, active: r.active, soldOnline: r.sold_online, sortOrder: r.sort_order };
}

export function toRider(r: Tables<"riders">): Rider {
  return {
    id: r.id,
    name: r.name,
    surname: r.surname,
    phone: r.phone,
    phone2: r.phone2,
    email: r.email,
    birthdate: r.birthdate,
    avatarPath: r.avatar_path,
    planId: r.plan_id,
    createdAt: r.created_at,
    selfRegistered: r.self_registered,
    pointsBalance: r.points_balance,
  };
}

export function toRiderCard(r: Tables<"rider_cards">): RiderCard {
  return { cardNumber: r.card_number, riderId: r.rider_id, boundAt: r.bound_at };
}

export function toRiderSession(r: Tables<"rider_sessions">): RiderSession {
  return { id: r.id, riderId: r.rider_id, cardNumber: r.card_number, startedAt: r.started_at, endedAt: r.ended_at };
}

export function toPurchase(r: Tables<"purchases">): Purchase {
  return { id: r.id, riderId: r.rider_id, planId: r.plan_id, planName: r.plan_name, planCategory: r.plan_category as RidePlanCategory, price: r.price, paymentMethod: r.payment_method === "kortele" || r.payment_method === "grynais" ? r.payment_method : null, soldAt: r.sold_at };
}

export function toPlanPass(r: Tables<"plan_passes">): PlanPass {
  const status = (PASS_STATUS as readonly string[]).includes(r.status) ? (r.status as PassStatus) : "atsauktas";
  return {
    id: r.id, reference: r.reference, code: r.code, planId: r.plan_id, planName: r.plan_name, price: r.price, discountCode: r.discount_code,
    buyerName: r.buyer_name, buyerEmail: r.buyer_email, gift: r.gift, recipientName: r.recipient_name, status,
    paidAt: r.paid_at, riderId: r.rider_id, redeemedAt: r.redeemed_at, purchaseId: r.purchase_id, createdAt: r.created_at,
    paymentPlan: r.payment_plan === "dalimis" ? "dalimis" : "visa",
    depositAmount: r.deposit_amount === null ? null : Number(r.deposit_amount),
    balanceAmount: r.balance_amount === null ? null : Number(r.balance_amount),
    balancePaidAt: r.balance_paid_at, balanceSessionId: r.balance_stripe_session_id,
    refundedAt: r.refunded_at, depositRefundedAt: r.deposit_refunded_at, balanceRefundedAt: r.balance_refunded_at,
  };
}

export function toRiderComment(r: Tables<"rider_comments">): RiderComment {
  return { id: r.id, riderId: r.rider_id, text: r.text, authorName: r.author_name, createdAt: r.created_at };
}

export function toRiderDocument(r: Tables<"rider_documents">): RiderDocument {
  return { id: r.id, riderId: r.rider_id, filePath: r.file_path, fileName: r.file_name, uploadedAt: r.uploaded_at };
}

export function toRiderWaiver(r: Tables<"rider_waivers">): RiderWaiver {
  return { id: r.id, riderId: r.rider_id, termsVersion: r.terms_version, signaturePath: r.signature_path, signedAt: r.signed_at };
}

export function toQuadType(r: Tables<"quad_types">): QuadType {
  return { id: r.id, name: r.name, description: r.description, seats: r.seats, units: r.units, pricePerHour: r.price_per_hour, active: r.active };
}

export function toStaySeason(r: Tables<"stay_type_seasons">): StaySeason {
  return {
    id: r.id,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    pricePerNight: Number(r.price_per_night),
    pricePerNight2: Number(r.price_per_night_2),
    pricePerNight3: Number(r.price_per_night_3),
  };
}

export function toStayType(r: Tables<"stay_types"> & { stay_type_seasons?: Tables<"stay_type_seasons">[] }): StayType {
  return {
    id: r.id,
    kind: r.kind === "kemperis" ? "kemperis" : "namelis",
    label: r.label,
    note: r.note,
    maxGuests: r.max_guests,
    pricePerNight: Number(r.price_per_night),
    pricePerNight2: Number(r.price_per_night_2),
    pricePerNight3: Number(r.price_per_night_3),
    seasons: (r.stay_type_seasons ?? []).map(toStaySeason).toSorted((a, b) => a.startsOn.localeCompare(b.startsOn)),
    petFee: Number(r.pet_fee),
    units: r.units,
    bookableUntil: r.bookable_until,
    active: r.active,
    sortOrder: r.sort_order,
  };
}

export function toQuadSettings(r: Tables<"quad_settings">): QuadSettings {
  return { openHour: r.open_hour, closeHour: r.close_hour, maxHours: r.max_hours, deposit: r.deposit, minAge: r.min_age, rules: r.rules, tourCancellationNote: r.tour_cancellation_note };
}

export function toQuadTourRoute(r: Tables<"quad_tour_routes">): QuadTourRoute {
  return {
    id: r.id,
    name: r.name,
    kilometres: r.kilometres,
    hours: r.hours,
    durationLabel: r.duration_label,
    price: r.price,
    minUnits: r.min_units,
    // Fallbacks keep the site working until the 2026-11-27 tour migration has run.
    maxUnits: r.max_units ?? DEFAULT_QUAD_TOUR_MAX_UNITS,
    groupFrom: r.group_from ?? null,
    groupPrice: r.group_price ?? null,
    guidesFrom: r.guides_from ?? null,
    guideUnits: r.guide_units ?? 0,
    description: r.description,
    longDescription: r.long_description,
    photo: r.photo,
    badge: r.badge,
    active: r.active,
    sortOrder: r.sort_order,
  };
}

export function toQuadTourAccessory(r: Tables<"quad_tour_accessories">): QuadTourAccessory {
  return { id: r.id, name: r.name, description: r.description, price: r.price, active: r.active, sortOrder: r.sort_order };
}

export function toQuadRental(r: QuadRentalRow): QuadRental {
  const items = r.quad_type_id
    ? [{ quadTypeId: r.quad_type_id, units: r.units }]
    : (r.quad_rental_items ?? [])
        .toSorted((a, b) => a.quad_type_id.localeCompare(b.quad_type_id))
        .map((item) => ({ quadTypeId: item.quad_type_id, units: item.units }));

  return {
    id: r.id,
    reference: r.reference,
    items,
    date: r.date,
    startHour: r.start_hour,
    hours: r.hours,
    units: r.units,
    riders: r.riders,
    customer: { name: r.customer_name, email: r.customer_email ?? "", phone: r.customer_phone ?? "" },
    total: r.total,
    status: r.status,
    cancelledByCustomer: r.cancelled_by_customer || undefined,
    source: r.source,
    note: r.note ?? undefined,
    createdAt: r.created_at,
    ...staffPaid(r),
    riderId: r.rider_id ?? undefined,
    tourRouteId: r.tour_route_id ?? undefined,
    tourEventId: r.tour_event_id ?? undefined,
  };
}

export function toTourTicket(r: TicketRow): TourTicket {
  return {
    id: r.id,
    reference: r.reference,
    eventId: r.event_id,
    eventTitle: r.events.title,
    eventDate: r.events.date,
    eventTime: toHHMM(r.events.start_time),
    people: r.people,
    customer: { name: r.customer_name, email: r.customer_email ?? "", phone: r.customer_phone ?? "" },
    total: r.total,
    status: r.status,
    cancelledByCustomer: r.cancelled_by_customer || undefined,
    source: r.source,
    createdAt: r.created_at,
    ...staffPaid(r),
    riderId: r.rider_id ?? undefined,
  };
}

export function toStaffRole(r: Tables<"staff_roles">): StaffRole {
  return { id: r.id, name: r.name, description: r.description, isOwner: r.is_owner, isSaunaMaster: r.is_sauna_master, permissions: r.permissions.filter(isPermissionId) };
}

export function toStaffMember(r: Tables<"staff">): StaffMember {
  return { userId: r.user_id, name: r.display_name, bio: r.bio, photoPath: r.photo_path ?? undefined, notifyOwnSessions: r.notify_own_sessions, phone: r.phone ?? undefined, email: r.email, roleId: r.role_id, active: r.active, createdAt: r.created_at };
}

export function toNotificationRecipient(r: Tables<"notification_recipients">): NotificationRecipient {
  return { id: r.id, name: r.name, phone: r.phone, email: r.email, topics: r.topics.filter(isNotificationTopic), active: r.active };
}

const NOTIFICATION_KINDS: StaffNotification["kind"][] = ["uzklausa", "mokejimas", "mokejimas_patikrinti", "dvigubas", "atsaukta", "prenumerata"];

export function toStaffNotification(r: Tables<"staff_notifications">): StaffNotification {
  const kind = NOTIFICATION_KINDS.find((k) => k === r.kind) ?? "uzklausa";
  return { id: r.id, kind, title: r.title, body: r.body, reference: r.reference, href: r.href, createdAt: r.created_at };
}

export function toExternalCalendar(r: Tables<"external_calendars">): ExternalCalendar {
  return { id: r.id, stayTypeId: r.stay_type_id, label: r.label, active: r.active, lastSyncedAt: r.last_synced_at ?? undefined, lastError: r.last_error ?? undefined };
}

/** A block row joined to its calendar's room number and stay type. */
export function toExternalBlock(r: Tables<"external_blocks">, calendar: ExternalCalendar): ExternalBlock {
  return { id: r.id, calendarId: r.calendar_id, stayTypeId: calendar.stayTypeId, label: calendar.label, startsOn: r.starts_on, nights: r.nights, bookingNo: r.booking_no ?? undefined };
}
