import type { PageContentOverride } from "@/lib/page-content";
import type { DiscountCode } from "@/lib/discount-codes";
import type { CommunityPhoto } from "@/lib/community-wall";
import type { ReviewService } from "@/lib/review-text";
import type { NotificationTopic } from "@/lib/notification-topics";
import type { CouponKind, CouponProduct, CouponService, CouponStatus } from "@/lib/coupons";
import type { EventCategory } from "@/lib/park-events";
import type { EventPreset } from "@/lib/event-pricing";
import type { ManagedSpace } from "@/lib/space-booking";
import type { PermissionId, StaffAccess } from "@/lib/admin/permissions";
import type { PassPaymentPlan, PassStatus } from "@/lib/plan-pass";
import type { PURCHASE_PAYMENT_METHODS, RIDE_PLAN_CATEGORIES } from "@/lib/ride-plans";
import type { StayType } from "@/lib/cabin";
import type { QuadSettings, QuadTourAccessory, QuadTourRoute, QuadType } from "@/lib/quads";
import type { Sauna } from "@/lib/sauna";
import type { SaunaProgram } from "@/lib/sauna-programs";
import type { LessonInstructor } from "@/lib/lessons";
import type { SaunaMaster } from "@/lib/sauna-masters";
import type { Upsell } from "@/lib/sauna-upsells";

/**
 * Admin domain models. Mapped from Supabase rows in `lib/admin/mappers.ts`
 * (snake_case at the DB edge, camelCase here).
 */

export interface Customer {
  name: string;
  email: string;
  phone: string;
}

export type BookingKind = "pirtis" | "namelis" | "kemperis";
/** Where the booking came from; seeded/public ones are "svetaine". */
export type BookingSource = "svetaine" | "telefonu" | "vietoje";
export type BookingStatus = "laukia" | "patvirtinta" | "ivykdyta" | "atsaukta";

/** How staff recorded a reservation as paid at entry. */
export type StaffPaymentMethod = "grynais" | "kortele";

export type PaymentStatus = "laukia" | "apmoketa" | "pasibaige" | "nepavyko" | "grazinta";

/** The Stripe payment a web reservation was paid with (one payment covers all requests of that reservation). */
export interface PaymentInfo {
  id: string;
  status: PaymentStatus;
  amount: number;
  refunded: number;
  /** Euros of this payment paid with points (ADR-0122); `amount` is the cash charged after it. */
  pointsDiscount: number;
  /** Euros of this payment paid with a gift coupon (ADR-0206); all of it when `amount` is 0. */
  couponDiscount: number;
  paidAt?: string;
  /** Paid late or for an unexpected amount: staff should check it in Stripe. */
  needsReview: boolean;
}

export interface Booking {
  /** The customer cancelled it on /paskyra: the admin keeps showing it (ADR-0181). */
  cancelledByCustomer?: boolean;
  id: string;
  reference: string;
  kind: BookingKind;
  customer: Customer;
  /** yyyy-mm-dd */
  date: string;
  /** Sauna only. */
  startHour?: number;
  hours?: number;
  /** Stays only. */
  nights?: number;
  /** Stays only: `namelis-2`, `namelis-4` or `kemperis` (public.stay_types). */
  stayTypeId?: string;
  /** Number of cabins or camper pitches in this stay. */
  stayUnits?: number;
  /** Sauna only: `public.saunas` id. */
  saunaId?: string;
  /** Null when the guest count was not requested for a stay. */
  guests: number | null;
  extras: string[];
  total: number;
  status: BookingStatus;
  createdAt: string;
  source?: BookingSource;
  /** Internal note from staff (manual bookings). */
  note?: string;
  payment?: PaymentInfo;
  /** Paid at entry (staff-entered): when and how. Online payments are in `payment`. */
  paidAt?: string;
  paymentMethod?: StaffPaymentMethod;
  /** Linked customer (Klientai), when matched or created. ADR-0042 */
  riderId?: string;
}

/** Sauna hours closed by staff (maintenance, private use). */
export interface Block {
  id: string;
  saunaId: string;
  date: string;
  hour: number;
  reason: string;
}

/** A staff-entered hire of one or more event spaces (erdvės) on a day and time window, with the agreed price. */
export interface SpaceBooking {
  id: string;
  /** First day, yyyy-mm-dd. */
  date: string;
  /** Last day, inclusive; equals `date` for a one-day hire. */
  endDate: string;
  /** HH:MM on the first day. */
  startTime: string;
  /** HH:MM on the last day. */
  endTime: string;
  /** Ids of `public.spaces` (AdminData.spaces), one or several hired together. */
  spaces: string[];
  /** When the hire was entered (for the sales list). */
  createdAt: string;
  customer: Customer & { surname: string };
  guests: number;
  price: number;
  status: BookingStatus;
  note: string;
}

/** An event type of the price calculator, with what staff manage (shown or hidden, order). */
export interface ManagedEventPreset extends EventPreset {
  active: boolean;
  sortOrder: number;
}

export type InquiryStatus = "nauja" | "susisiekta" | "pasiulymas";
export type InquirySource = "skaiciuokle" | "renginys" | "kontaktai";

export interface Inquiry {
  id: string;
  createdAt: string;
  customer: Customer;
  source: InquirySource;
  eventType: string;
  date: string;
  guests: number;
  space: string;
  estimate: { min: number; max: number } | null;
  message: string;
  status: InquiryStatus;
  notes: { at: string; text: string }[];
  /** Cabins the calculator quote asked for (stay type id and count), arriving on `date`. */
  stays: { typeId: string; units: number }[];
  stayNights: number;
  /** Saunas of the quote; one with a start hour is booked on accept, the rest are quote lines. */
  saunas: { saunaId: string; hours: number; startHour: number | null; programId: string | null; extras: Record<string, number> }[];
  /** Set once staff accepted the inquiry and its cabins were booked. */
  acceptedAt?: string;
}

export interface ManagedEvent {
  id: string;
  title: string;
  category: EventCategory;
  date: string;
  /** HH:MM */
  time: string;
  /** Set for public sauna sessions. */
  durationMinutes?: number;
  place: string;
  blurb: string;
  /** null = free entry. What a ticket costs (the sale price while a sale runs). */
  price: number | null;
  /** Pre-sale price, shown struck through next to `price`; unset = no sale. Always above `price`. */
  regularPrice?: number;
  /** null = no ticket limit */
  capacity: number | null;
  sold: number;
  /** Places staff set aside without a booking (family, friends); counted as taken on the site. */
  held: number;
  published: boolean;
  calendarPrivate?: boolean;
  /**
   * A published sauna session left out of every public listing (ADR-0152): only visitors with its link
   * (`saunaSessionShareHref`) can see and book it. Unset on an old row = listed.
   */
  unlisted?: boolean;
  /** Long description ("Platus aprašymas"), shown in the session popup below `blurb`; unset or "" = none. */
  description?: string;
  /** Sauna program this session belongs to (its price then follows the program). */
  programId?: string;
  /** Sauna master (pirtininkas, `sauna_masters.id`) leading a public sauna session; unset = "Be pirtininko". */
  saunaMasterId?: string;
  /** Instructor (`lesson_instructors.id`) leading a lesson (category akademija); unset = "Be instruktoriaus". */
  instructorId?: string;
  /**
   * Saunas a sauna session uses (`events.sauna_ids`, ADR-0151); each is closed to private bookings while it runs. Unset
   * or empty on an old row: read through `sessionSaunaIds`, which falls back to the sauna its place names.
   */
  saunaIds?: string[];
  /** Set for a dated departure of a quad tour product (`quad_tour_routes`); capacity is then in quads. */
  tourRouteId?: string;
  /** Event space (`spaces.id`) this event books for its duration (ADR-0136); unset = no space. */
  spaceId?: string;
}

export type PriceGroup = "Erdvės" | "Maitinimas" | "Paslaugos" | "Pramogos" | "Nakvynė";

export interface PriceItem {
  id: string;
  group: PriceGroup;
  label: string;
  unit: string;
  value: number;
  /** Upper bound when the sheet gives a range. */
  max?: number;
}

/** A named set of admin pages. The Owner role has every page and manages staff. */
export interface StaffRole {
  id: string;
  name: string;
  description: string;
  isOwner: boolean;
  /** People with this role are pirtininkai: their profile can be offered on the sauna pages. */
  isSaunaMaster: boolean;
  permissions: PermissionId[];
}

/** A person with an admin login. Only owners receive the full list. */
export interface StaffMember {
  userId: string;
  name: string;
  /** Profile description; shown publicly only for a pirtininkas. */
  bio: string;
  /** Where this person's SMS go (bookings on sessions they created). */
  phone?: string;
  photoPath?: string;
  photoUrl?: string;
  /** SMS and e-mail about bookings on the sessions this person created (a pirtininkas chooses; bell rows always stay). */
  notifyOwnSessions: boolean;
  email: string;
  roleId: string;
  active: boolean;
  createdAt: string;
}

/** A person who receives staff SMS (phone) and/or e-mail (email), and the topics they are told about. Owners only. */
/** Site-wide switches owners flip at /admin/svetaine. */
export interface SiteSettings {
  /** The public site shows the "coming soon" page (503) instead of its pages. */
  comingSoon: boolean;
}

export interface NotificationRecipient {
  id: string;
  name: string;
  /** E.164, e.g. +37061234567. Null for an e-mail-only recipient. */
  phone: string | null;
  /** Null for an SMS-only recipient. At least one of phone and email is set. */
  email: string | null;
  topics: NotificationTopic[];
  active: boolean;
}

/** One line of the admin notification bell (`staff_notifications`, ADR-0088). */
export interface StaffNotification {
  id: string;
  kind: "uzklausa" | "mokejimas" | "mokejimas_patikrinti" | "dvigubas" | "atsaukta" | "prenumerata";
  title: string;
  body: string;
  reference: string | null;
  /** An admin path. */
  href: string;
  /** ISO timestamp */
  createdAt: string;
}

/** An hourly quad rental request or booking. */
export interface QuadRental {
  /** The customer cancelled it on /paskyra: the admin keeps showing it (ADR-0181). */
  cancelledByCustomer?: boolean;
  id: string;
  reference: string;
  items: { quadTypeId: string; units: number }[];
  /** yyyy-mm-dd */
  date: string;
  startHour: number;
  hours: number;
  /** Total vehicles across the rental items. */
  units: number;
  riders: number;
  customer: Customer;
  total: number;
  status: BookingStatus;
  source: BookingSource;
  note?: string;
  createdAt: string;
  payment?: PaymentInfo;
  /** Paid at entry (staff-entered): when and how. Online payments are in `payment`. */
  paidAt?: string;
  paymentMethod?: StaffPaymentMethod;
  /** Linked customer (Klientai), when matched or created. ADR-0042 */
  riderId?: string;
  /** Tour bookings: the tour product, and the dated departure (an event) it joined. */
  tourRouteId?: string;
  tourEventId?: string;
}

/** A ticket for an event (a row of event_tickets); quad tours and other events share the shape. */
export interface TourTicket {
  /** The customer cancelled it on /paskyra: the admin keeps showing it (ADR-0181). */
  cancelledByCustomer?: boolean;
  id: string;
  reference: string;
  eventId: string;
  eventTitle: string;
  /** yyyy-mm-dd */
  eventDate: string;
  /** HH:MM */
  eventTime: string;
  people: number;
  customer: Customer;
  total: number;
  status: BookingStatus;
  /** "svetaine" = bought on the site; "telefonu" / "vietoje" = added by staff. */
  source: BookingSource;
  createdAt: string;
  payment?: PaymentInfo;
  /** Paid at entry (staff-entered): when and how. Online payments are in `payment`. */
  paidAt?: string;
  paymentMethod?: StaffPaymentMethod;
  /** Linked customer (Klientai), when matched or created. ADR-0042 */
  riderId?: string;
}

/** The plan catalogue's category: which /admin/apyrankes tab (and which till tab) it belongs to. */
export type RidePlanCategory = (typeof RIDE_PLAN_CATEGORIES)[number];
export type PurchasePaymentMethod = (typeof PURCHASE_PAYMENT_METHODS)[number];

/** A plan a rider can be sold: a day pass, an hour slot, a subscription, … */
export interface RidePlan {
  id: string;
  name: string;
  description: string;
  /** EUR incl. 21% PVM; null = no charge (e.g. staff). */
  price: number | null;
  category: RidePlanCategory;
  active: boolean;
  /** Also sold on the public site (register, pay with Stripe); needs a price above 0. */
  soldOnline: boolean;
  sortOrder: number;
}

/** A park rider: contact details and the plan they're currently on, with an optional bound bracelet. */
export interface Rider {
  id: string;
  name: string;
  surname: string;
  phone: string | null;
  phone2: string | null;
  email: string | null;
  /** yyyy-mm-dd */
  birthdate: string | null;
  /** Path in the private `rider-photos` bucket; resolve to a signed URL on demand. */
  avatarPath: string | null;
  /** Null until staff sells them a plan (e.g. a bulk-imported contact). */
  planId: string | null;
  createdAt: string;
  /** Created through /registracija rather than by staff (ADR-0043). */
  selfRegistered: boolean;
  /** Points / kreditai balance (ADR-0121). */
  pointsBalance: number;
}

/** A physical bracelet (USB IC/RFID reader UID) bound to a rider. One bracelet -> one rider. */
export interface RiderCard {
  cardNumber: string;
  riderId: string;
  boundAt: string;
}

/** One open/closed interval of a rider being out on the water, started and ended by scanning their bracelet (/admin/instruktorius). `endedAt` null = still out. */
export interface RiderSession {
  id: string;
  riderId: string;
  cardNumber: string;
  startedAt: string;
  endedAt: string | null;
}

/** One plan sold to a rider ("sales"): a snapshot, so later plan edits/deletes never rewrite history. */
export interface Purchase {
  id: string;
  riderId: string;
  planId: string | null;
  planName: string;
  planCategory: RidePlanCategory;
  price: number | null;
  /** How it was paid at the till; null until staff record it. */
  paymentMethod: PurchasePaymentMethod | null;
  soldAt: string;
}

/** A WAKE pass bought online without registering (ADR-0109): paid, with a code, waiting to be attached to a registered rider. */
export interface PlanPass {
  id: string;
  reference: string;
  /** Null until payment is confirmed. */
  code: string | null;
  planId: string | null;
  planName: string;
  price: number;
  discountCode: string | null;
  buyerName: string;
  buyerEmail: string;
  gift: boolean;
  recipientName: string;
  status: PassStatus;
  /** When the first payment (the full price, or the deposit of a split pass) arrived. */
  paidAt: string | null;
  /** The rider it was attached to; null before that, or after that rider was deleted. */
  riderId: string | null;
  redeemedAt: string | null;
  /** The till purchase logged when staff attached it; the sales list counts the pass instead. */
  purchaseId: string | null;
  createdAt: string;
  /** "dalimis": half now, half later by a link staff send (ADR-0139). The amounts are null for a full payment. */
  paymentPlan: PassPaymentPlan;
  depositAmount: number | null;
  balanceAmount: number | null;
  balancePaidAt: string | null;
  /** The balance link made last (reused while open). */
  balanceSessionId: string | null;
  refundedAt: string | null;
  depositRefundedAt: string | null;
  balanceRefundedAt: string | null;
}

/** A staff note on a rider. */
export interface RiderComment {
  id: string;
  riderId: string;
  text: string;
  authorName: string;
  createdAt: string;
}

/** A file attached to a rider (ID scan, signed waiver, …), stored in the private `rider-documents` bucket. */
export interface RiderDocument {
  id: string;
  riderId: string;
  filePath: string;
  fileName: string;
  uploadedAt: string;
}

/** A signed copy of the park rules from a /registracija self-registration (ADR-0043). */
export interface RiderWaiver {
  id: string;
  riderId: string;
  termsVersion: string;
  /** Path in the private `rider-waivers` bucket; null if the upload failed. */
  signaturePath: string | null;
  signedAt: string;
}

/** A coupon order or issued coupon. `code` stays unset until payment is confirmed. */
export interface Coupon {
  id: string;
  reference: string;
  code?: string;
  productName: string;
  kind: CouponKind;
  service: CouponService;
  faceValue: number;
  balance: number;
  status: CouponStatus;
  buyer: { name: string; email: string };
  recipientName: string;
  recipientEmail: string;
  message: string;
  createdAt: string;
  paidAt?: string;
  /** yyyy-mm-dd */
  expiresAt?: string;
  redemptions: { id: string; amount: number; note: string; at: string }[];
  /** Paid through Stripe Checkout, so the money can be returned there. */
  paidOnline: boolean;
  /** What the buyer paid: the face value minus any discount code. */
  paidAmount: number;
  /** Euros already returned to the buyer; 0 = nothing. */
  refundedAmount: number;
  /** Linked customer (Klientai), the buyer, when matched or created. ADR-0042 */
  riderId?: string;
}

/** Everything the dashboard renders, loaded once per request in the admin layout. */
/** One Sirvoy room feed (label = Sirvoy room number) and the stay type it occupies. The feed URL itself never reaches the browser. */
export interface ExternalCalendar {
  id: string;
  stayTypeId: string;
  label: string;
  /** True once a feed URL is stored. */
  active: boolean;
  lastSyncedAt?: string;
  lastError?: string;
}

/** A stretch a Sirvoy room is taken (a Booking.com or other reservation, or a closure): first night plus nights, check-out day free. */
export interface ExternalBlock {
  id: string;
  calendarId: string;
  stayTypeId: string;
  /** Sirvoy room number, from its calendar. */
  label: string;
  startsOn: string;
  nights: number;
  /** Sirvoy booking number ("26860"), to find the booking in Sirvoy; absent for a closure. */
  bookingNo?: string;
}

/** One private sauna booking as the Pirtininkas calendar sees it: when and where only, no customer or price (ADR-0186). */
export interface SaunaBusySlot {
  id: string;
  saunaId: string;
  /** yyyy-mm-dd */
  date: string;
  startHour: number;
  hours: number;
  status: BookingStatus;
}

export interface AdminData {
  bookings: Booking[];
  /** Private sauna bookings without customer data, for roles with `pirtis` but no booking access; empty for everyone else. */
  saunaBusy: SaunaBusySlot[];
  blocks: Block[];
  /** Event-space hires; empty before the space bookings migration or without calendar access. */
  spaceBookings: SpaceBooking[];
  /** Event spaces (erdvės) incl. switched-off ones, in display order; empty without access. */
  spaces: ManagedSpace[];
  inquiries: Inquiry[];
  events: ManagedEvent[];
  prices: PriceItem[];
  /** All event types of the calculator, hidden ones included (edited in /admin/kainos). */
  eventPresets: ManagedEventPreset[];
  /** All saunas incl. hidden ones, in display order. */
  saunas: Sauna[];
  upsells: Upsell[];
  /** All sauna masters (pirtininkai) incl. hidden ones, in display order. */
  saunaMasters: SaunaMaster[];
  /** All lesson instructors (instruktoriai) incl. switched-off ones, in display order. */
  lessonInstructors: LessonInstructor[];
  /** Pirtininkas id to the staff account it belongs to; readable with the `pirtis` permission. Unlinked records are missing. */
  saunaMasterLinks: Record<string, string>;
  /** All sauna programs incl. hidden ones, in display order. */
  programs: SaunaProgram[];
  coupons: Coupon[];
  couponProducts: CouponProduct[];
  /** Empty without the `nuolaidos` permission (or before its migration). */
  discountCodes: DiscountCode[];
  /** Review requests and answers, newest first; empty without the `klientai` permission (or before the reviews migration). */
  reviews: Review[];
  /** Community wall photos, newest first; empty without the `klientai` permission (or before its migration). */
  communityPhotos: CommunityPhoto[];
  /** Cabin sizes and camper pitches, hidden ones included (owner-managed at /admin/namukai). */
  stayTypes: StayType[];
  /** Sirvoy room feeds, for staff with Rezervacijos / Užimtumas / Apžvalga; empty before the external calendars migration. */
  externalCalendars: ExternalCalendar[];
  /** What the active Sirvoy rooms have taken; counted against the stay stock like bookings. */
  externalBlocks: ExternalBlock[];
  quadTypes: QuadType[];
  quadSettings: QuadSettings;
  /** Mini / Midi / Maxi, all of them (inactive too) for staff with `keturraciai`. */
  quadTourRoutes: QuadTourRoute[];
  quadTourAccessories: QuadTourAccessory[];
  quadRentals: QuadRental[];
  tourTickets: TourTicket[];
  /** Seat requests for public sauna sessions and other limited events (not quad tours). */
  eventTickets: TourTicket[];
  /** The signed-in staff member. */
  me: StaffAccess;
  roles: StaffRole[];
  /** Empty unless `me` is an owner. */
  staff: StaffMember[];
  /** Empty unless `me` is an owner (or before the notification_recipients migration). */
  notificationRecipients: NotificationRecipient[];
  /** The newest notifications this staff member may see, newest first (empty before the staff_notifications migration). */
  notifications: StaffNotification[];
  /** ISO time this staff member last opened the bell; null if never. Newer notifications are "new". */
  notificationsReadAt: string | null;
  /** Site-wide switches; owners only (null for everyone else, or before the site_settings migration). */
  siteSettings: SiteSettings | null;
  /** Saved overrides of the public service pages by slug; owners only (empty for everyone else, or before the page_content migration). */
  pageContent: Record<string, PageContentOverride>;
  /** Slugs of service pages the owner switched off (404, left out of every public link); owners only. */
  hiddenPages: string[];
  ridePlans: RidePlan[];
  riders: Rider[];
  riderCards: RiderCard[];
  /** Customers with a site account (a confirmed login matching their e-mail or phone). */
  riderAccountIds: string[];
  /** Empty without the `instruktorius` permission. */
  riderSessions: RiderSession[];
  purchases: Purchase[];
  riderComments: RiderComment[];
  riderDocuments: RiderDocument[];
  riderWaivers: RiderWaiver[];
  /** Readable with the Apyrankės page permission only (empty otherwise). */
  planPasses: PlanPass[];
  /** Reviews of the signed-in pirtininkas's own sessions; empty for anyone without a linked pirtininkas record. */
  ownReviews: OwnReview[];
}

/** An answered review of a ticket sold for one of the signed-in pirtininkas's own sessions or instruktorius's own lessons: first name only (ADR-0190). */
export interface OwnReview {
  id: string;
  visitDate: string;
  rating: number;
  comment: string | null;
  customer: string;
  sessionTitle: string;
}

/** One review request and, once the customer answered, the rating and comment (ADR-0165). */
export interface Review {
  id: string;
  reference: string;
  service: ReviewService;
  visitDate: string;
  customerName: string;
  /** Channels the request went out on; empty = nobody could be reached (yet). */
  sentVia: string[];
  sentAt: string | null;
  rating: number | null;
  comment: string | null;
  submittedAt: string | null;
  /** Shown on the public service page (only a 4-5 star review with a comment can be). */
  showOnSite: boolean;
}
