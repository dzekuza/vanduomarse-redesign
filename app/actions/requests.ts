"use server";

import { after } from "next/server";
import type { ActionResult } from "@/app/admin/actions";
import {
  eventRegistrationSchema,
  eventTicketSchema,
  inquirySchema,
  programBookingSchema,
  programTicketSchema,
  saunaBookingSchema,
  stayBookingSchema,
  type EventRegistrationInput,
  type EventTicketInput,
  type InquiryInput,
  type ProgramBookingInput,
  type ProgramTicketInput,
  type SaunaBookingInput,
  type StayBookingInput,
} from "@/lib/request-schema";
import type { Json } from "@/lib/supabase/database.types";
import { UNVERIFIED } from "@/lib/phone-verification";
import { requester } from "@/lib/request-identity";
import type { NotifyService } from "@/lib/contacts";
import { confirmCashRequest, PHONE_REQUIRED } from "@/lib/cash-confirm";
import { notifyRequestFiled, notifyRequestOutcome } from "@/lib/notify";
import { describeRequest, saunaSummary } from "@/lib/sms/notify";
import { todayKey, vilniusHour } from "@/lib/sauna";
import { stayBookable } from "@/lib/cabin";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Public booking, ticket and inquiry actions. They run as the anonymous role:
 * the database only lets anon file these through security definer functions
 * (price, limits and availability come from the rows), never touch the tables.
 */

const fail = (message: string, code?: string): { error: { message: string; code?: string } } => ({ error: { message, code } });

interface DbError {
  code?: string;
  hint?: string | null;
}

const BY_HINT: Record<string, string> = {
  sauna_unavailable: "Ši pirtis šiuo metu nerezervuojama. Atnaujinkite puslapį.",
  sauna_closed: "Pasirinktas laikas už darbo valandų.",
  sauna_duration: "Tokios trukmės šią dieną pasirinkti negalima. Atnaujinkite puslapį.",
  master_unavailable: "Šis pirtininkas šiuo metu nepasiekiamas. Atnaujinkite puslapį.",
  sauna_party: "Netinkamas žmonių skaičius.",
  sauna_past: "Pasirinkta data jau praėjo arba yra per toli.",
  sauna_blocked: "Šis laikas pirtyje uždarytas. Pasirinkite kitą.",
  sauna_booked: "Šis laikas jau užimtas. Pasirinkite kitą.",
  sauna_session: "Šiuo laiku vyksta pirties seansas. Pasirinkite kitą laiką.",
  session_overlap: "Tuo metu vyksta pirties seansas (ir valandą po jo pirtis ruošiama). Pasirinkite vėlesnį laiką.",
  extra_unavailable: "Pasirinkto priedo šiuo metu nėra. Atnaujinkite puslapį.",
  coupon_invalid: "Kuponas negalioja šiai paslaugai.",
  discount_invalid: "Nuolaidos kodas negalioja šiai paslaugai arba datai.",
  discount_used_up: "Šis nuolaidos kodas jau išnaudotas.",
  stay_unavailable: "Šio nakvynės tipo šiuo metu nėra. Atnaujinkite puslapį.",
  stay_guests: "Per daug svečių pasirinktam nakvynės tipui.",
  stay_units: "Netinkamas namelių arba kemperių vietų skaičius.",
  stay_nights: "Netinkamas naktų skaičius.",
  stay_pet: "Su augintiniu šio nakvynės tipo rezervuoti negalima. Atnaujinkite puslapį.",
  stay_past: "Pasirinkta data jau praėjo arba yra per toli.",
  stay_full: "Šioms naktims nepakanka laisvų vietų. Pakeiskite pasirinkimą arba datą.",
  stay_closed: "Šias naktis rezervuoti internetu dar negalima. Pasirinkite ankstesnes datas arba skambinkite.",
  event_unavailable: "Šis renginys nebeprieinamas. Atnaujinkite puslapį.",
  program_unavailable: "Ši programa šiuo metu nerezervuojama. Atnaujinkite puslapį.",
  event_people: "Netinkamas žmonių skaičius.",
  event_full: "Renginyje nebeliko tiek vietų.",
  inquiry_guests: "Netinkamas asmenų skaičius.",
  inquiry_input: "Per daug duomenų užklausoje.",
  contact_invalid: "Nurodykite teisingą el. paštą arba telefoną (bent 8 skaitmenys).",
  too_many_pending: "Jau turite kelias nepatvirtintas užklausas. Palaukite patvirtinimo arba skambinkite.",
  too_many_requests: "Šiuo metu priimame per daug užklausų. Bandykite vėliau arba skambinkite.",
  phone_unverified: UNVERIFIED.error.message,
};

function dbFail(e: DbError, taken?: string) {
  const message = BY_HINT[e.hint ?? ""];
  if (message) return fail(message, e.hint ?? undefined);
  // The sauna overlap exclusion constraint has no hint.
  if (e.code === "23P01" && taken) return fail(taken, "taken");
  return fail("Nepavyko pateikti užklausos. Bandykite dar kartą.", "db");
}

export interface BookingReceipt {
  reference: string;
  total: number;
  discount: number;
}

export interface TicketReceipt {
  reference: string;
  total: number;
}

/** "Pay on site" from a signed-in account: confirm the request just filed (see `confirmCashRequest`). */
const cashConfirmed = (v: { payOnSite?: boolean; viaAccount?: boolean }, supabase: Parameters<typeof confirmCashRequest>[0], reference: string) =>
  v.payOnSite && v.viaAccount ? confirmCashRequest(supabase, reference) : Promise.resolve(false);

const TAKEN = "Šis laikas jau užimtas. Pasirinkite kitą.";

/**
 * Text the visitor's verified phone and email only a signed-in account's confirmed address (`notifyEmail`;
 * null for anonymous requests, whose typed email is unproven), and always alert staff once the request is
 * stored; never delays or fails the booking.
 */
function notify(
  service: NotifyService,
  phone: string | null | undefined,
  email: string | null | undefined,
  reference: string | undefined,
  summary: string,
  variant: "request" | "booking" = "request",
  confirmed = false,
) {
  // Confirmed on the spot (pay on site): staff still hear of it, the customer gets the confirmation instead of "received".
  if (confirmed && reference) {
    after(() => Promise.all([notifyRequestFiled(service, { phone: null, email: null }, reference, summary, variant), notifyRequestOutcome({ phone, email }, reference, "patvirtinta", summary)]));
    return;
  }
  after(() => notifyRequestFiled(service, { phone, email }, reference, summary, variant));
}

export async function createSaunaBooking(input: SaunaBookingInput): Promise<ActionResult<BookingReceipt>> {
  const parsed = saunaBookingSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  // A bot that filled the honeypot gets the same answer as a person, and nothing is stored.
  if (v.website) return { data: { reference: "PM-0000", total: 0, discount: 0 } };
  // The page may have been open for hours: a start that has passed since is refused here too.
  const today = todayKey();
  if (v.date < today || (v.date === today && v.startHour <= vilniusHour())) {
    return fail("Šis laikas jau praėjo. Pasirinkite kitą.", "taken");
  }
  const who = await requester(v);
  if (!who) return UNVERIFIED;
  const { supabase, phone, email, notifyEmail } = who;
  if (v.payOnSite && v.viaAccount && !phone) return PHONE_REQUIRED;

  const { data, error } = await supabase.rpc("create_sauna_booking", {
    p_sauna_id: v.saunaId,
    p_date: v.date,
    p_start_hour: v.startHour,
    p_hours: v.hours,
    p_party: v.party,
    p_extras: v.extras,
    p_master_id: v.masterId || undefined,
    p_name: v.customerName,
    p_email: email,
    p_phone: phone ?? undefined,
    p_coupon: v.coupon || undefined,
    p_discount_code: v.discountCode || undefined,
  });
  if (error) return dbFail(error, TAKEN);
  const confirmed = await cashConfirmed(v, supabase, data[0].reference);
  if (!v.awaitingPayment) {
    notify(
      "pirtis",
      phone,
      notifyEmail,
      data[0].reference,
      saunaSummary({ date: v.date, startHour: v.startHour, hours: v.hours, party: v.party, total: data[0].total }),
      "booking",
      confirmed,
    );
  }
  return { data: { reference: data[0].reference, total: data[0].total, discount: data[0].discount } };
}

export async function createStayBooking(input: StayBookingInput): Promise<ActionResult<BookingReceipt>> {
  const parsed = stayBookingSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  if (v.website) return { data: { reference: "MM-0000", total: 0, discount: 0 } };
  const who = await requester(v);
  if (!who) return UNVERIFIED;
  const { supabase, phone, email, notifyEmail } = who;
  if (v.payOnSite && v.viaAccount && !phone) return PHONE_REQUIRED;

  // "Rezervuoti galima iki" (ADR-0131): the database trigger refuses it too; checked here first for a clear message.
  const { data: type } = await supabase.from("stay_types").select("bookable_until").eq("id", v.stayTypeId).maybeSingle();
  if (type?.bookable_until && !stayBookable({ bookableUntil: type.bookable_until }, v.date, v.nights)) return fail(BY_HINT.stay_closed, "stay_closed");

  const units = v.units ?? 1;
  const args = {
    p_stay_type_id: v.stayTypeId,
    p_date: v.date,
    p_nights: v.nights,
    p_name: v.customerName,
    p_email: email,
    p_phone: phone ?? undefined,
    p_coupon: v.coupon || undefined,
    p_discount_code: v.discountCode || undefined,
    p_pet: v.pet || undefined,
  };
  const { data, error } = units === 1 && v.guests !== undefined
    ? await supabase.rpc("create_stay_booking", { ...args, p_guests: v.guests })
    : await supabase.rpc("create_stay_booking_with_units", { ...args, p_units: units, p_guests: v.guests });
  if (error) return dbFail(error, BY_HINT.stay_full);
  const quantity = units > 1 ? `${v.stayTypeId === "kemperis" ? "Kemperiu vietos" : "Nameliai"}: ${units}` : undefined;
  const confirmed = await cashConfirmed(v, supabase, data[0].reference);
  if (!v.awaitingPayment) notify("nakvyne", phone, notifyEmail, data[0].reference, describeRequest(["Nakvyne", v.date, `${v.nights} n.`, quantity, v.pet ? "su augintiniu" : undefined]), "request", confirmed);
  return { data: { reference: data[0].reference, total: data[0].total, discount: data[0].discount } };
}

export async function createEventTicket(input: EventTicketInput): Promise<ActionResult<TicketReceipt>> {
  const parsed = eventTicketSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  if (v.website) return { data: { reference: "PR-0000", total: 0 } };
  // An SMS-verified phone, or the signed-in account behind the booking gate (ADR-0160).
  const who = await requester(v);
  if (!who) return UNVERIFIED;
  const { supabase, phone, email, notifyEmail } = who;

  const { data, error } = await supabase.rpc("create_event_ticket", {
    p_event_id: v.eventId,
    p_people: v.people,
    p_name: v.customerName,
    p_email: email,
    p_phone: phone ?? undefined,
  });
  if (error) return dbFail(error, BY_HINT.event_full);
  notify("kita", phone, notifyEmail, data[0].reference, describeRequest(["Bilietai", `${v.people} asm.`]));
  return { data: { reference: data[0].reference, total: data[0].total } };
}

export async function createProgramTicket(input: ProgramTicketInput): Promise<ActionResult<TicketReceipt>> {
  const parsed = programTicketSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  if (v.website) return { data: { reference: "PR-0000", total: 0 } };
  const who = await requester(v);
  if (!who) return UNVERIFIED;
  const { supabase, phone, email, notifyEmail } = who;
  if (v.payOnSite && v.viaAccount && !phone) return PHONE_REQUIRED;

  const { data, error } = await supabase.rpc("create_program_ticket", {
    p_event_id: v.eventId,
    p_adults: v.adults,
    p_children: v.children,
    p_name: v.customerName,
    p_email: email,
    p_phone: phone ?? undefined,
    p_discount_code: v.discountCode || undefined,
  });
  if (error) return dbFail(error, BY_HINT.event_full);
  const confirmed = await cashConfirmed(v, supabase, data[0].reference);
  if (!v.awaitingPayment) notify("pirtis", phone, notifyEmail, data[0].reference, describeRequest(["Pirtis", `${v.adults + v.children} asm.`]), "request", confirmed);
  return { data: { reference: data[0].reference, total: data[0].total } };
}

export async function createProgramBooking(input: ProgramBookingInput): Promise<ActionResult<TicketReceipt>> {
  const parsed = programBookingSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  if (v.website) return { data: { reference: "PM-0000", total: 0 } };
  const today = todayKey();
  if (v.date < today || (v.date === today && v.startHour <= vilniusHour())) return fail("Šis laikas jau praėjo. Pasirinkite kitą.", "taken");
  const who = await requester(v);
  if (!who) return UNVERIFIED;
  const { supabase, phone, email, notifyEmail } = who;
  if (v.payOnSite && v.viaAccount && !phone) return PHONE_REQUIRED;

  const { data, error } = await supabase.rpc("create_program_booking", {
    p_program_id: v.programId,
    p_date: v.date,
    p_start_hour: v.startHour,
    p_party: v.party,
    p_master_id: v.masterId || undefined,
    p_name: v.customerName,
    p_email: email,
    p_phone: phone ?? undefined,
    p_discount_code: v.discountCode || undefined,
  });
  if (error) return dbFail(error, TAKEN);
  const confirmed = await cashConfirmed(v, supabase, data[0].reference);
  if (!v.awaitingPayment) notify("pirtis", phone, notifyEmail, data[0].reference, describeRequest(["Pirtis", v.date, `${String(v.startHour).padStart(2, "0")}:00`]), "request", confirmed);
  return { data: { reference: data[0].reference, total: data[0].total } };
}

export async function registerForEvent(input: EventRegistrationInput): Promise<ActionResult<TicketReceipt>> {
  const parsed = eventRegistrationSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  if (v.website) return { data: { reference: "PR-0000", total: 0 } };
  // An SMS-verified phone, or the signed-in account behind the booking gate (ADR-0160).
  const who = await requester(v);
  if (!who) return UNVERIFIED;
  const { supabase, phone, email, notifyEmail } = who;

  const { data, error } = await supabase.rpc("register_for_event", {
    p_event_id: v.eventId,
    p_people: v.people,
    p_name: v.customerName,
    p_email: email,
    p_phone: phone ?? undefined,
    p_message: v.message || undefined,
  });
  if (error) return dbFail(error);
  // A free registration is a confirmed ticket: staff hear of it and the customer gets the confirmation (ADR-0164).
  const { data: event } = await supabase.from("events").select("title, date, start_time, category").eq("id", v.eventId).maybeSingle();
  const summary = describeRequest([event?.title ?? "Registracija", event?.date, event?.start_time?.slice(0, 5), `${v.people} asm.`]);
  notify(event?.category === "pirtis" ? "pirtis" : "kita", phone, notifyEmail, data[0].reference, summary, "request", true);
  return { data: { reference: data[0].reference, total: 0 } };
}

export async function createInquiry(input: InquiryInput): Promise<ActionResult<null>> {
  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite užklausos duomenis.", "invalid");
  const v = parsed.data;
  if (v.website) return { data: null };

  const supabase = createPublicClient();
  const { error } = await supabase.rpc("create_inquiry", {
    p_event_type: v.eventType,
    p_date: v.date || null,
    p_guests: v.guests,
    p_space: v.space,
    p_estimate_min: v.estimateMin,
    p_estimate_max: v.estimateMax,
    p_input: v.calculatorInput as Json,
    p_message: v.message,
    p_name: v.customerName,
    p_email: v.customerEmail || undefined,
    p_phone: v.customerPhone || undefined,
  });
  if (error) return dbFail(error);
  // No phone check or sign-in on this form, so the typed phone and email are unproven: never text or email them
  // (anyone could make us SMS or mail any number or address). Staff still get the alert and reply themselves.
  notify("kita", null, null, undefined, describeRequest(["Skaiciuokle", `${v.guests} sv.`]));
  return { data: null };
}
