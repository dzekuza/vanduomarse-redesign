import "server-only";
import { pageContentSchema, type PageContentOverride } from "@/lib/page-content";
import { hasPermission, hasSaunaCalendarOnly, isPermissionId, type StaffAccess } from "@/lib/admin/permissions";
import type { ServerSupabase } from "@/lib/supabase/server";
import { toBlock, toBooking, toManagedEventPreset, toSpaceBooking, toSpace, toCoupon, toExternalBlock, toExternalCalendar, toCouponProduct, toDiscountCode, toInquiry, toLessonInstructor, toManagedEvent, toNotificationRecipient, toPaymentInfo, toPriceItem, toQuadTourAccessory, toSaunaMaster, toQuadTourRoute, toPlanPass, toPurchase, toQuadRental, toQuadSettings, toQuadType, toReview, toStayType, toRider, toRiderCard, toRiderComment, toRiderDocument, toRiderSession, toRiderWaiver, toRidePlan, toSauna, toSaunaProgram, toStaffMember, toStaffNotification, toStaffRole, toTourTicket, toUpsell } from "./mappers";
import { withPhotoUrl } from "@/lib/staff-photo";
import { supabaseEnv } from "@/lib/supabase/env";
import { COMMUNITY_PHOTO_COLUMNS, toCommunityPhoto } from "@/lib/community-wall";
import type { AdminData, OwnReview, SaunaBusySlot, SiteSettings } from "./types";

/**
 * Who is signed in, their staff row (everyone can read their own) and what their
 * role lets them open. `staff.active` false means switched off by an owner.
 */
export async function currentStaff(supabase: ServerSupabase) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { user: null, staff: null, access: null } as const;
  const { data: staff } = await supabase
    .from("staff")
    .select("user_id, display_name, email, active, role_id, staff_roles(name, is_owner, permissions)")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!staff) return { user: auth.user, staff: null, access: null } as const;

  const role = staff.staff_roles;
  const access: StaffAccess = {
    userId: staff.user_id,
    name: staff.display_name,
    email: staff.email || auth.user.email || "",
    roleId: staff.role_id,
    roleName: role?.name ?? "",
    isOwner: role?.is_owner ?? false,
    permissions: (role?.permissions ?? []).filter(isPermissionId),
  };
  return { user: auth.user, staff, access } as const;
}

async function readQuadRentals(supabase: ServerSupabase) {
  const result = await supabase
    .from("quad_rentals")
    .select("*, quad_rental_items(quad_type_id, units)")
    .order("date").order("start_hour");

  // Keep single-type rentals readable until the mixed-rental relationship reaches the schema cache.
  return result.error?.code === "PGRST200"
    ? supabase.from("quad_rentals").select("*").order("date").order("start_hour")
    : result;
}

/**
 * Staff SMS recipients, owners only. Optional like discount codes: before the migration is applied the
 * table is missing and the screen shows an empty list (staff alerts then keep using STAFF_NOTIFY_PHONE).
 */
async function readNotificationRecipients(supabase: ServerSupabase, me: StaffAccess) {
  if (!me.isOwner) return [];
  const { data, error } = await supabase.from("notification_recipients").select("*").order("created_at");
  if (error) {
    console.error("Admin data: notification recipients", error.message);
    return [];
  }
  return data.map(toNotificationRecipient);
}

/** How many notifications the bell loads. */
const NOTIFICATION_LIMIT = 30;

/**
 * The bell's feed and this staff member's read marker. Optional: before the staff_notifications migration the bell is just empty.
 * RLS returns only the rows this role may see.
 */
async function readNotifications(supabase: ServerSupabase, me: StaffAccess) {
  const [feed, marker] = await Promise.all([
    supabase.from("staff_notifications").select("*").order("created_at", { ascending: false }).limit(NOTIFICATION_LIMIT),
    supabase.from("staff_notification_reads").select("read_at").eq("user_id", me.userId).maybeSingle(),
  ]);
  if (feed.error) {
    console.error("Admin data: notifications", feed.error.message);
    return { notifications: [], notificationsReadAt: null };
  }
  return { notifications: feed.data.map(toStaffNotification), notificationsReadAt: marker.data?.read_at ?? null };
}

/** Site switches, owners only. Optional: before the site_settings migration the screen reads "unavailable". */
async function readSiteSettings(supabase: ServerSupabase, me: StaffAccess): Promise<SiteSettings | null> {
  if (!me.isOwner) return null;
  const { data, error } = await supabase.from("site_settings").select("coming_soon").limit(1).maybeSingle();
  if (error) {
    console.error("Admin data: site settings", error.message);
    return null;
  }
  return data ? { comingSoon: data.coming_soon } : null;
}

/**
 * Saved service page overrides and the pages switched off, owners only. An invalid row is left out (the public page
 * falls back to its defaults); an empty override (a row kept only for `hidden`) is not reported as an edit.
 */
async function readPageContent(supabase: ServerSupabase, me: StaffAccess): Promise<{ pageContent: Record<string, PageContentOverride>; hiddenPages: string[] }> {
  if (!me.isOwner) return { pageContent: {}, hiddenPages: [] };
  const { data, error } = await supabase.from("page_content").select("slug, content, hidden");
  if (error) {
    console.error("Admin data: page content", error.message);
    return { pageContent: {}, hiddenPages: [] };
  }
  const pageContent: Record<string, PageContentOverride> = {};
  for (const row of data) {
    const parsed = pageContentSchema.safeParse(row.content);
    if (parsed.success && Object.keys(parsed.data).length) pageContent[row.slug] = parsed.data;
  }
  return { pageContent, hiddenPages: data.filter((row) => row.hidden).map((row) => row.slug) };
}

/** Private sauna bookings without customer data, for the Pirtininkas calendar; empty for every role that reads bookings itself (ADR-0186). */
async function readSaunaBusy(supabase: ServerSupabase, me: StaffAccess): Promise<SaunaBusySlot[]> {
  if (me.isOwner || !hasSaunaCalendarOnly(me)) return [];
  const { data, error } = await supabase.rpc("pirtis_calendar_bookings");
  if (error) {
    console.error("Admin data: sauna calendar", error.message);
    return [];
  }
  return data.map((r) => ({ id: r.id, saunaId: r.sauna_id, date: r.date, startHour: r.start_hour, hours: r.hours, status: r.status }));
}

/** Ids of customers who have a site account; empty without the Klientai / Apyrankės page or before the migration. */
async function readRiderAccountIds(supabase: ServerSupabase, me: StaffAccess): Promise<string[]> {
  if (!hasPermission(me, "klientai") && !hasPermission(me, "apyrankes")) return [];
  const { data, error } = await supabase.rpc("rider_accounts");
  if (error) {
    console.error("Admin data: rider accounts", error.message);
    return [];
  }
  return data.map((r) => r.rider_id);
}

/** Which pirtininkas record belongs to which account; only the sauna pages and owners use it. */
async function readSaunaMasterLinks(supabase: ServerSupabase, me: StaffAccess): Promise<Record<string, string>> {
  if (!hasPermission(me, "pirtis")) return {};
  const { data, error } = await supabase.from("sauna_master_staff").select("master_id, user_id");
  if (error) {
    console.error("Admin data: sauna master links", error.message);
    return {};
  }
  return Object.fromEntries(data.map((l) => [l.master_id, l.user_id]));
}

/** A Pirtininkas sees only their own pirtininkas record, not the other pirtininkai. Every sauna session stays loaded: the calendar shows when each sauna is taken, and the sauna page narrows the lists to their own. */
export const isPirtininkasAccess = (me: StaffAccess) => !me.isOwner && hasSaunaCalendarOnly(me);

/** The signed-in pirtininkas's and instruktorius's own answered reviews (first names only), newest first; empty without a linked record. */
async function readOwnReviews(supabase: ServerSupabase, me: StaffAccess): Promise<OwnReview[]> {
  const [sauna, lessons] = await Promise.all([
    hasPermission(me, "pirtis") ? supabase.rpc("my_sauna_reviews") : null,
    hasPermission(me, "instruktorius") ? supabase.rpc("my_lesson_reviews") : null,
  ]);
  const rows: { review: OwnReview; submittedAt: string }[] = [];
  for (const result of [sauna, lessons]) {
    if (!result) continue;
    if (result.error) {
      console.error("Admin data: own reviews", result.error.message);
      continue;
    }
    for (const r of result.data) {
      rows.push({ submittedAt: r.submitted_at, review: { id: r.id, visitDate: r.visit_date, rating: r.rating, comment: r.comment, customer: r.customer, sessionTitle: r.session_title } });
    }
  }
  return rows.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).map((row) => row.review);
}

/** Community wall photos, for staff with the `klientai` page; empty before the community photos migration. */
async function readCommunityPhotos(supabase: ServerSupabase, me: StaffAccess) {
  if (!hasPermission(me, "klientai")) return [];
  const { data, error } = await supabase.from("community_photos").select(COMMUNITY_PHOTO_COLUMNS).order("created_at", { ascending: false }).limit(500);
  if (error) {
    console.error("Admin data: community photos", error.message);
    return [];
  }
  return data.map((r) => toCommunityPhoto(r, supabaseEnv().url));
}

/** Review requests and answers (newest 500), for staff with the `klientai` page; empty before the reviews migration. */
async function readReviews(supabase: ServerSupabase, me: StaffAccess) {
  if (!hasPermission(me, "klientai")) return [];
  const { data, error } = await supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) {
    console.error("Admin data: reviews", error.message);
    return [];
  }
  return data.map(toReview);
}

/**
 * Discount codes and their usage, only for staff with the `nuolaidos` page. Optional like payments:
 * before the discount migration is applied the table is missing and the screen just shows no codes.
 */
async function readDiscountCodes(supabase: ServerSupabase, me: StaffAccess) {
  if (!hasPermission(me, "nuolaidos")) return [];
  const [codes, usage] = await Promise.all([
    supabase.from("discount_codes").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
    supabase.rpc("discount_code_usage"),
  ]);
  if (codes.error) {
    console.error("Admin data: discount codes", codes.error.message);
    return [];
  }
  if (usage.error) console.error("Admin data: discount code usage", usage.error.message);
  const byId = new Map((usage.data ?? []).map((u) => [u.code_id, u]));
  return codes.data.map((r) => toDiscountCode(r, usage.error ? null : byId.get(r.id)));
}

/**
 * Open and recently-closed rider sessions, only for staff with the
 * `instruktorius` page. Bounded to the last day so the table (an append-only
 * scan log) never grows the payload — open sessions older than that are rare
 * (a lost/forgotten bracelet) and get closed by staff directly in the database.
 */
async function readRiderSessions(supabase: ServerSupabase, me: StaffAccess) {
  if (!hasPermission(me, "instruktorius")) return [];
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase.from("rider_sessions").select("*").gte("started_at", since).order("started_at", { ascending: false });
  if (error) {
    console.error("Admin data: rider sessions", error.message);
    return [];
  }
  return data.map(toRiderSession);
}

/**
 * The Sirvoy room feeds and what those rooms have taken. Optional like payments: before the external calendars
 * migration the tables are missing and the calendar simply shows no Sirvoy blocks. Blocks of rooms without a feed are skipped.
 */
async function readExternalCalendars(supabase: ServerSupabase) {
  const [calendars, blocks] = await Promise.all([
    supabase.from("external_calendars").select("*").order("label"),
    supabase.from("external_blocks").select("*").order("starts_on"),
  ]);
  if (calendars.error || blocks.error) {
    console.error("Admin data: external calendars", (calendars.error ?? blocks.error)?.message);
    return { externalCalendars: [], externalBlocks: [] };
  }
  const externalCalendars = calendars.data.map(toExternalCalendar).toSorted((a, b) => a.label.localeCompare(b.label, "lt", { numeric: true }));
  const byId = new Map(externalCalendars.map((c) => [c.id, c]));
  const externalBlocks = blocks.data.flatMap((row) => {
    const calendar = byId.get(row.calendar_id);
    return calendar?.active ? [toExternalBlock(row, calendar)] : [];
  });
  return { externalCalendars, externalBlocks };
}

/** Event-space hires; a database without the migration (or a role without access) just has none. */
async function readSpaceBookings(supabase: ServerSupabase) {
  const { data, error } = await supabase.from("space_bookings").select("*").order("date").order("start_time");
  if (error) {
    console.error("Admin data: space bookings", error.message);
    return [];
  }
  return data.map(toSpaceBooking);
}

/** Event spaces (erdvės); a role without access just has none. */
async function readSpaces(supabase: ServerSupabase) {
  const { data, error } = await supabase.from("spaces").select("*").order("sort_order").order("label");
  if (error) {
    console.error("Admin data: spaces", error.message);
    return [];
  }
  return data.map(toSpace);
}

/** Calculator event types; a database without the migration just has none. */
async function readEventPresets(supabase: ServerSupabase) {
  const { data, error } = await supabase.from("event_presets").select("*").order("sort_order");
  if (error) {
    console.error("Admin data: event presets", error.message);
    return [];
  }
  return data.map(toManagedEventPreset);
}

/** The most rows one REST response holds. */
const API_PAGE = 1000;

/**
 * Every customer, newest first. `riders` is far past the API's per-response cap (ADR-0041's Grabby import), so it is read
 * in pages: the first also asks for the row count, the rest load together. They are read oldest first, so a signup during
 * the load lands after the last row instead of pushing rows onto the next page; `id` breaks ties, as imported rows share
 * `created_at`.
 */
async function readRiders(supabase: ServerSupabase) {
  const page = (from: number, count?: "exact") =>
    supabase.from("riders").select("*", { count }).order("created_at").order("id").range(from, from + API_PAGE - 1);
  const first = await page(0, "exact");
  if (first.error) return first;
  const offsets = Array.from({ length: Math.max(0, Math.ceil((first.count ?? 0) / API_PAGE) - 1) }, (_, i) => (i + 1) * API_PAGE);
  const rest = await Promise.all(offsets.map((from) => page(from)));
  const failed = rest.find((r) => r.error);
  if (failed) return failed;
  return { ...first, data: [...first.data, ...rest.flatMap((r) => r.data ?? [])].reverse() };
}

/** All dashboard data, read as the signed-in staff user. Throws if any query fails. */
export async function loadAdminData(supabase: ServerSupabase, me: StaffAccess): Promise<AdminData> {
  const [bookings, blocks, inquiries, events, prices, saunas, upsells, programs, coupons, couponProducts, stayTypes, quadTypes, quadSettings, quadRentals, tourTickets, eventTickets, roles, staff, payments, discountCodes, ridePlans, riders, riderCards, riderSessions, purchases, riderComments, riderDocuments, riderWaivers, quadTourRoutes, quadTourAccessories, saunaMasters, lessonInstructors, planPassesWaiting, planPassesDone, saunaMasterLinks] = await Promise.all([
    supabase.from("bookings").select("*, booking_extras(name, unit, quantity)").order("date").order("start_hour"),
    supabase.from("sauna_blocks").select("*").order("date").order("hour"),
    supabase.from("inquiries").select("*, inquiry_notes(text, created_at)").order("created_at", { ascending: false }),
    supabase.from("events").select("*").order("date").order("start_time"),
    supabase.from("price_items").select("*").order("sort_order"),
    supabase.from("saunas").select("*, sauna_upsell_links(upsell_id), sauna_seasons(*)").order("sort_order").order("created_at"),
    supabase.from("sauna_upsells").select("*").order("sort_order"),
    supabase.from("sauna_programs").select("*").order("sort_order"),
    supabase.from("coupons").select("*, coupon_redemptions(id, amount, note, created_at)").order("created_at", { ascending: false }),
    supabase.from("coupon_products").select("*").order("sort_order"),
    supabase.from("stay_types").select("*, stay_type_seasons(*)").order("sort_order"),
    supabase.from("quad_types").select("*").order("sort_order"),
    supabase.from("quad_settings").select("*").single(),
    readQuadRentals(supabase),
    supabase
      .from("event_tickets")
      .select("*, events!inner(title, date, start_time, category)")
      .eq("events.category", "keturratis")
      .order("created_at", { ascending: false }),
    supabase
      .from("event_tickets")
      .select("*, events!inner(title, date, start_time, category)")
      .neq("events.category", "keturratis")
      .order("created_at", { ascending: false }),
    supabase.from("staff_roles").select("*").order("is_owner", { ascending: false }).order("name"),
    supabase.from("staff").select("*").order("created_at"),
    supabase.from("payments").select("*"),
    readDiscountCodes(supabase, me),
    supabase.from("ride_plans").select("*").order("sort_order"),
    readRiders(supabase),
    supabase.from("rider_cards").select("*"),
    readRiderSessions(supabase, me),
    supabase.from("purchases").select("*").order("sold_at", { ascending: false }),
    supabase.from("rider_comments").select("*").order("created_at", { ascending: false }),
    supabase.from("rider_documents").select("*").order("uploaded_at", { ascending: false }),
    supabase.from("rider_waivers").select("*").order("signed_at", { ascending: false }),
    supabase.from("quad_tour_routes").select("*").order("sort_order").order("id"),
    supabase.from("quad_tour_accessories").select("*").order("sort_order").order("id"),
    supabase.from("sauna_masters").select("*").order("sort_order").order("created_at"),
    supabase.from("lesson_instructors").select("*").order("sort_order").order("created_at"),
    // Every paid or part-paid, unattached pass (staff look these up by code, and send part-paid ones their balance link), then
    // the latest attached or cancelled ones for the history filters; unpaid passes are never needed. Two bounded queries, so
    // the 1000-row API limit cannot hide a code.
    supabase.from("plan_passes").select("*").in("status", ["apmoketa", "dalinai_apmoketa"]).order("created_at", { ascending: false }).limit(1000),
    supabase.from("plan_passes").select("*").in("status", ["priskirtas", "atsauktas"]).order("created_at", { ascending: false }).limit(300),
    readSaunaMasterLinks(supabase, me),
  ]);

  for (const res of [bookings, blocks, inquiries, events, prices, saunas, upsells, programs, coupons, couponProducts, stayTypes, quadTypes, quadSettings, quadRentals, tourTickets, eventTickets, roles, staff, ridePlans, riders, riderCards, purchases, riderComments, riderDocuments, riderWaivers, quadTourRoutes, quadTourAccessories, planPassesWaiting, planPassesDone]) {
    if (res.error) throw new Error(`Admin data: ${res.error.message}`);
  }

  // Payments are optional context: before the payments migration is applied the table is missing, and the lists just show no payment.
  const paymentById = new Map((payments.data ?? []).flatMap((row) => {
    const info = toPaymentInfo(row);
    return info ? [[row.id, info] as const] : [];
  }));
  const paymentOf = (id: string | null | undefined) => (id ? paymentById.get(id) : undefined);

  const ownMasterIds = isPirtininkasAccess(me) ? Object.entries(saunaMasterLinks).filter(([, userId]) => userId === me.userId).map(([masterId]) => masterId) : null;

  return {
    saunaBusy: await readSaunaBusy(supabase, me),
    ownReviews: await readOwnReviews(supabase, me),
    bookings: bookings.data!.map((r) => ({ ...toBooking(r), payment: paymentOf(r.payment_id) })),
    blocks: blocks.data!.map(toBlock),
    spaceBookings: await readSpaceBookings(supabase),
    spaces: await readSpaces(supabase),
    inquiries: inquiries.data!.map(toInquiry),
    events: events.data!.map(toManagedEvent),
    prices: prices.data!.map(toPriceItem),
    eventPresets: await readEventPresets(supabase),
    saunas: saunas.data!.map((r) => toSauna(r, r.sauna_upsell_links, supabaseEnv().url)),
    upsells: upsells.data!.map(toUpsell),
    // Optional context like payments: a database without the masters migration just has none.
    saunaMasters: (saunaMasters.data ?? []).filter((r) => !ownMasterIds || ownMasterIds.includes(r.id)).map((r) => withPhotoUrl(toSaunaMaster(r), supabaseEnv().url)),
    saunaMasterLinks: ownMasterIds ? Object.fromEntries(Object.entries(saunaMasterLinks).filter(([masterId]) => ownMasterIds.includes(masterId))) : saunaMasterLinks,
    // Optional context: a database without the instructors migration just has none.
    lessonInstructors: (lessonInstructors.data ?? []).map(toLessonInstructor),
    programs: programs.data!.map(toSaunaProgram),
    coupons: coupons.data!.map(toCoupon),
    couponProducts: couponProducts.data!.map(toCouponProduct),
    discountCodes,
    reviews: await readReviews(supabase, me),
    communityPhotos: await readCommunityPhotos(supabase, me),
    stayTypes: stayTypes.data!.map(toStayType),
    ...(await readExternalCalendars(supabase)),
    quadTypes: quadTypes.data!.map(toQuadType),
    quadSettings: toQuadSettings(quadSettings.data!),
    quadTourRoutes: quadTourRoutes.data!.map(toQuadTourRoute),
    quadTourAccessories: quadTourAccessories.data!.map(toQuadTourAccessory),
    quadRentals: quadRentals.data!.map((r) => ({ ...toQuadRental(r), payment: paymentOf(r.payment_id) })),
    tourTickets: tourTickets.data!.map((r) => ({ ...toTourTicket(r), payment: paymentOf(r.payment_id) })),
    eventTickets: eventTickets.data!.map((r) => ({ ...toTourTicket(r), payment: paymentOf(r.payment_id) })),
    me,
    roles: roles.data!.map(toStaffRole),
    // Everyone else reads only their own row (RLS), which the profile page needs.
    staff: staff.data!.map((r) => withPhotoUrl(toStaffMember(r), supabaseEnv().url)),
    notificationRecipients: await readNotificationRecipients(supabase, me),
    ...(await readNotifications(supabase, me)),
    siteSettings: await readSiteSettings(supabase, me),
    ...(await readPageContent(supabase, me)),
    ridePlans: ridePlans.data!.map(toRidePlan),
    riders: riders.data!.map(toRider),
    riderCards: riderCards.data!.map(toRiderCard),
    riderAccountIds: await readRiderAccountIds(supabase, me),
    riderSessions,
    purchases: purchases.data!.map(toPurchase),
    riderComments: riderComments.data!.map(toRiderComment),
    riderDocuments: riderDocuments.data!.map(toRiderDocument),
    riderWaivers: riderWaivers.data!.map(toRiderWaiver),
    planPasses: [...planPassesWaiting.data!, ...planPassesDone.data!].map(toPlanPass),
  };
}
