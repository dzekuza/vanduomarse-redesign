import "server-only";
import { contactFor, requestDate, requestHeading, requestTime, staffCustomer, staffExtras, type PaidRequest } from "@/lib/paid-request";
import { MAIN_CONTACT, SAUNA_CONTACT, STAFF_BOOKING_COPY, STAFF_INBOX, serviceOfReference, type NotifyService } from "@/lib/contacts";
import { formatEuro } from "@/lib/coupons";
import { formatPassCode } from "@/lib/plan-pass";
import { bookingTopics, paymentTopics, type MessageTopic } from "@/lib/notification-topics";
import { staffEmailsFor } from "@/lib/staff-recipients";
import { SITE_URL } from "@/lib/site";
import { brandedEmailHtml, type EmailParagraph } from "./layout";
import { emailList, sendEmail } from "./resend";

/**
 * Customer and staff notification emails, sent next to the SMS in `lib/notify.ts`.
 * Plain text plus a minimal HTML copy; the request summary is the same line the SMS uses.
 */

const siteUrl = () => (process.env.SITE_URL ?? "").replace(/\/$/, "");

const footer = [`Klausimai? ${MAIN_CONTACT.email}, ${MAIN_CONTACT.phone}`, "Vanduo Marse"];

/** Every customer mail ends with this button: the account page lists the booking and its cancel option. */
const CANCEL_BUTTON = { label: "Atšaukti rezervaciją", href: `${SITE_URL}/paskyra` };

/**
 * Builds the text and HTML bodies from paragraphs; `strong` paragraphs are bold in HTML. `cancel` adds the
 * "Atšaukti rezervaciją" button (customer mails only). The HTML has its own contact band, so the text footer is text only.
 */
function body(paragraphs: EmailParagraph[], withFooter = true, cancel = false) {
  const all = withFooter ? [...paragraphs, footer.join("\n")] : paragraphs;
  const textParts = all.map((p) => (typeof p === "string" ? p : p.strong));
  if (cancel) textParts.push(`${CANCEL_BUTTON.label}: ${CANCEL_BUTTON.href}`);
  const html = brandedEmailHtml({ paragraphs, button: cancel ? CANCEL_BUTTON : undefined });
  return { text: textParts.join("\n\n"), html };
}

/** Arrival instructions added to the confirmation of a sauna reservation (sauna session or program); the owner's wording. */
const SAUNA_DAY_NOTE: EmailParagraph[] = [
  { strong: "Atvykimas ir parkavimas" },
  "Prašome atvykti ne anksčiau nei 10 min. iki jūsų rezervuoto laiko pradžios. Automobilį palikite pagrindinėje „Vanduo Marse“ stovėjimo aikštelėje: prie pačios pirties parkuotis negalima.",
  { strong: "Kelias iki pirties" },
  "Išėję iš aikštelės, įeikite į parko vidinį kiemą ir eikite tiesiai link vandens telkinio. Priėję vandenį, laikykitės dešinės jo pusės ir taku eikite iki pirties. Įėjimas į pirtį yra iš dešinės vidinės kiemo pusės, durys bus atrakintos.",
  { strong: "Viduje" },
  "Vos įėjus į pirties vidų, prašome būtinai nusiauti lauko avalynę ir pasikabinti lauko drabužius (striukes, paltus) tam skirtoje vietoje prie įėjimo. Tik nusiavę batus, eikite toliau į priepirtį: taip išlaikysime švarą.",
  { strong: "Rūbinė ir persirengimas" },
  "Praėję prieangį ir įėję į priepirtį, po dešine puse rasite rūbinę.",
  { strong: "Papildomos paslaugos ir atsiskaitymas" },
  "Jei pamiršote reikmenis ar norite atsigaivinti, vietoje galite įsigyti arba išsinuomoti gėrimų, rankšluosčių bei šlepečių. Už visas pasirinktas prekes ir nuomą atsiskaitoma savitarnoje per „Greet“ sistemą: nuskenuokite QR kodą (atsiskaitymas galimas tik kortele).",
  { strong: "Tvarka ir išvykimas" },
  "Baigiantis jūsų laikui, prašome viską po savęs susitvarkyti, nepalikti asmeninių daiktų (už paliktus daiktus neatsakome) ir išvykti iš pirties ne vėliau nei 10 min. po rezervacijos pabaigos.",
  `Kilus klausimams ar neradus pirties, skambinkite: ${SAUNA_CONTACT.phone}`,
];

const accountLink = () => (siteUrl() ? [`Savo rezervacijas matote paskyroje: ${siteUrl()}/paskyra`] : []);

/* ---------------- customer ---------------- */

/** Right after a visitor submits; the slot is not confirmed yet. */
export const emailReceived = (to: string | null | undefined, reference: string | undefined, summary: string) =>
  to
    ? sendEmail({
        to,
        subject: reference ? `Gavome jūsų užklausą ${reference}` : "Gavome jūsų užklausą",
        ...body([
          "Sveiki,",
          `gavome jūsų užklausą${reference ? ` ${reference}` : ""}.`,
          { strong: summary },
          "Ji dar nepatvirtinta: patvirtinsime netrukus ir pranešime atskirai.",
          ...accountLink(),
        ], true, true),
      })
    : Promise.resolve(false);

/** Staff confirmed or cancelled a website request. */
export const emailOutcome = (
  to: string | null | undefined,
  reference: string,
  outcome: "patvirtinta" | "atsaukta",
  summary: string,
  // A `PR-` ticket may be a training, not a sauna, so only the caller knows.
  sauna = reference.startsWith("PM-"),
) =>
  to
    ? sendEmail({
        to,
        subject: outcome === "patvirtinta" ? `Rezervacija ${reference} patvirtinta` : `Rezervacija ${reference} atšaukta`,
        ...body(
          outcome === "patvirtinta"
            ? [
                "Sveiki,",
                `jūsų rezervacija ${reference} patvirtinta.`,
                { strong: summary },
                ...(sauna ? SAUNA_DAY_NOTE : []),
                "Iki pasimatymo Vanduo Marse!",
                ...accountLink(),
              ]
            : ["Sveiki,", `jūsų rezervacija ${reference} atšaukta.`, { strong: summary }, "Jei tai klaida arba norite kito laiko, susisiekite su mumis."],
          true,
          outcome === "patvirtinta",
        ),
      })
    : Promise.resolve(false);

/**
 * Stripe confirmed the payment. A paid reservation is confirmed by the database at once (no staff step), so with
 * `confirmed` the mail lists it; otherwise (a payment that needs a manual look) staff confirm it later.
 */
export const emailPaid = (to: string | null | undefined, references: string[], amount: number, requests: PaidRequest[] = [], confirmed = false) => {
  if (!to) return Promise.resolve(false);
  if (!confirmed || requests.length === 0) {
    return sendEmail({
      to,
      subject: `Apmokėjimas gautas (${references.join(", ")})`,
      ...body([
        "Sveiki,",
        `gavome jūsų apmokėjimą: ${formatEuro(amount)} už ${references.join(", ")}.`,
        confirmed ? "Rezervacija patvirtinta." : "Patikrinsime ir patvirtinsime netrukus, pranešime atskirai.",
        ...accountLink(),
      ], true, true),
    });
  }
  const contact = contactFor(requests);
  return sendEmail({
    to,
    subject: `Jūsų mokėjimas gautas (${references.join(", ")})`,
    ...body([
      "Jūsų mokėjimas gautas. Jūsų rezervacija:",
      ...requests.map((r) => ({
        strong: [
          requestHeading(r),
          `Data: ${requestDate(r)}`,
          ...(requestTime(r) ? [`Laikas: ${requestTime(r)}`] : []),
          ...(r.service === "pirtis" ? [`Rezervacijos kodas: ${r.reference}`] : []),
        ].join("\n"),
      })),
      ...(requests.some((r) => r.service === "pirtis") ? SAUNA_DAY_NOTE : []),
      `Turite klausimų? Skambinkite ${contact.phone} arba rašykite ${contact.email}`,
      ...accountLink(),
    ], false, true),
  });
};

/**
 * Staff entered a reservation that is not paid yet (ADR-0112): the customer gets the Stripe Checkout link. It lasts a day
 * (Stripe's maximum); the reservation is confirmed by the payment itself.
 */
export function emailPaymentRequest(to: string, reference: string, summary: string, amount: number, url: string): Promise<boolean> {
  const paragraphs: EmailParagraph[] = [
    "Sveiki,",
    `užregistravome jūsų rezervaciją ${reference}.`,
    { strong: summary },
    `Prašome apmokėti ${formatEuro(amount)} per 24 val. paspaudus mygtuką žemiau. Apmokėjimas saugus, kortele per Stripe.`,
    "Jei nuoroda nebegalioja arba turite klausimų, susisiekite su mumis.",
  ];
  const button = { label: "Apmokėti", href: url };
  const text = [...paragraphs.map((p) => (typeof p === "string" ? p : p.strong)), `${button.label}: ${button.href}`, footer.join("\n")].join("\n\n");
  return sendEmail({ to, subject: `Apmokėjimas už rezervaciją ${reference}`, text, html: brandedEmailHtml({ paragraphs, button }) });
}

/* ---------------- staff: the people in /admin/pranesimai, else the service inbox (STAFF_INBOX), else STAFF_NOTIFY_EMAIL ---------------- */

/**
 * Who gets a staff e-mail. Owners' list first (`/admin/pranesimai`, filtered by topic); only while nobody
 * there has an e-mail address does it fall back to the inboxes for these services (services without one use
 * STAFF_NOTIFY_EMAIL, comma-separated), plus STAFF_BOOKING_COPY (marketing) once for booking mails.
 */
async function staffTo(topics: MessageTopic[], services: NotifyService[], withBookingCopy: boolean): Promise<string[]> {
  const listed = await staffEmailsFor(topics);
  if (listed) return [...new Set(listed)];
  const fallback = emailList(process.env.STAFF_NOTIFY_EMAIL);
  const to = services.flatMap((s) => (STAFF_INBOX[s] ? [STAFF_INBOX[s]] : fallback));
  return [...new Set(withBookingCopy ? [...to, STAFF_BOOKING_COPY] : to)];
}

const servicesOf = (references: string[]) => references.map(serviceOfReference);
/** Without SITE_URL a relative "/admin" would not work in a mail client, so the line is left out. */
const adminLink = () => (siteUrl() ? [`Atidaryti: ${siteUrl()}/admin`] : []);

async function toStaff(
  topics: MessageTopic[],
  services: NotifyService[],
  subject: string,
  paragraphs: (string | { strong: string })[],
  withBookingCopy = true,
) {
  const to = await staffTo(topics, services, withBookingCopy);
  if (to.length === 0) return false;
  return sendEmail({ to, subject, ...body([...paragraphs, ...adminLink()], false) });
}

export const emailStaffNew = (service: NotifyService, reference: string | undefined, summary: string) =>
  toStaff(bookingTopics(service), [service], `Nauja užklausa${reference ? ` ${reference}` : ""}`, [{ strong: summary }]);

/** "2026-11-13 14:05" in Vilnius time. */
const vilniusNow = () =>
  new Intl.DateTimeFormat("lt-LT", { timeZone: "Europe/Vilnius", dateStyle: "short", timeStyle: "short" }).format(new Date());

/** The staff mail of a paid reservation: amount and time, who booked (name, phone, e-mail) and each request with date, time, people, price and any code. */
export const emailStaffPaid = (
  references: string[],
  amount: number,
  review: boolean,
  requests: PaidRequest[] = [],
  contact: { phone?: string | null; email?: string | null } = {},
) => {
  const customer = staffCustomer(requests, contact);
  const { discountCodes, notes } = staffExtras(requests);
  return toStaff(paymentTopics(servicesOf(references)), servicesOf(references), `${review ? "PATIKRINTI APMOKĖJIMĄ" : "Apmokėta ir patvirtinta"} ${references.join(", ")}`, [
    { strong: `${formatEuro(amount)} už ${references.join(", ")}` },
    ...(review ? ["Apmokėta pavėluotai arba kita suma: patikrinkite ir, jei reikia, grąžinkite per Stripe."] : []),
    `Apmokėjimo laikas: ${vilniusNow()}`,
    ...(customer
      ? [["Klientas:", customer.name, customer.phone ? `Tel.: ${customer.phone}` : null, customer.email ? `El. paštas: ${customer.email}` : null].filter(Boolean).join("\n")]
      : []),
    ...requests.map((r) =>
      [
        r.reference,
        requestHeading(r),
        `Data: ${requestDate(r)}`,
        ...(requestTime(r) ? [`Laikas: ${requestTime(r)}`] : []),
        ...(r.staff?.people ? [`Žmonių: ${r.staff.people}`] : []),
        ...(r.staff?.units && r.service !== "pirtis" ? [`Kiekis: ${r.staff.units}`] : []),
        ...(r.staff ? [`Kaina: ${formatEuro(r.staff.total)}`] : []),
      ].join("\n"),
    ),
    ...(discountCodes.length ? [`Nuolaidos kodas: ${discountCodes.join(", ")}`] : []),
    ...(notes.length ? [`Pastabos:\n${notes.join("\n")}`] : []),
  ]);
};

/** The customer cancelled their own request (`refund` says what happened to the money). Booking mail rules apply: the service's people, else its inbox. */
export const emailStaffCancelled = (service: NotifyService, reference: string, summary: string, refund: string) =>
  toStaff(bookingTopics(service), [service], `Klientas atšaukė ${reference}`, [{ strong: summary }, refund]);

export const emailStaffDuplicate = (references: string[], amount: number) =>
  toStaff(paymentTopics(servicesOf(references)), servicesOf(references), `DVIGUBAS MOKĖJIMAS ${references.join(", ")}`, [
    { strong: `Antras mokėjimas ${formatEuro(amount)} už jau apmokėtą rezervaciją ${references.join(", ")}.` },
    "Grąžinkite papildomą mokėjimą per Stripe.",
  ], false); // a refund task for the service's staff, not a booking

/* ---------------- gift coupon orders (/kuponai) ---------------- */

export interface CouponPaidNotice {
  reference: string;
  amount: number;
  productName: string;
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  recipientEmail: string;
}

/** Coupon and plan staff alerts are payments: the people on `mokejimai` in /admin/pranesimai, else STAFF_NOTIFY_EMAIL (else info@) plus the marketing copy. */
const couponStaffTo = async () => {
  const listed = await staffEmailsFor(["mokejimai"]);
  if (listed) return [...new Set(listed)];
  const configured = emailList(process.env.STAFF_NOTIFY_EMAIL);
  return [...new Set([...(configured.length ? configured : [MAIN_CONTACT.email]), STAFF_BOOKING_COPY])];
};

/** A coupon was paid online and issued (or, with `problem`, needs a look). */
export const emailStaffCouponPaid = async (o: CouponPaidNotice & { problem?: string }) =>
  sendEmail({
    to: await couponStaffTo(),
    subject: o.problem ? `PATIKRINTI KUPONO MOKĖJIMĄ ${o.reference}` : `Apmokėtas kuponas ${o.reference}`,
    ...body(
      [
        { strong: `${o.productName}, ${formatEuro(o.amount)}` },
        `Pirkėjas: ${o.buyerName}, ${o.buyerEmail}`,
        ...(o.recipientName || o.recipientEmail ? [`Gavėjas: ${[o.recipientName, o.recipientEmail].filter(Boolean).join(", ")}`] : []),
        o.problem ?? "Apmokėta per Stripe, kodas išduotas ir išsiųstas automatiškai.",
        ...(siteUrl() ? [`Atidaryti: ${siteUrl()}/admin/kuponai`] : []),
      ],
      false,
    ),
  });

/** A paid coupon was fully refunded in Stripe, so it was cancelled. */
export const emailStaffCouponCancelled = async (reference: string) =>
  sendEmail({
    to: await couponStaffTo(),
    subject: `Kuponas ${reference} atšauktas (grąžinti pinigai)`,
    ...body([{ strong: `Kuponas ${reference} atšauktas, nes mokėjimas grąžintas per Stripe.` }, ...(siteUrl() ? [`Atidaryti: ${siteUrl()}/admin/kuponai`] : [])], false),
  });

/* ---------------- bracelet plan orders (WAKE season passes, /registracija) ---------------- */

export interface PlanPaidNotice {
  reference: string;
  planName: string;
  amount: number;
  riderName: string;
  riderEmail: string;
}

/** The buyer's receipt: the plan is on their profile and staff bind the bracelet at the park. Returns true when sent. */
export const emailPlanPaidCustomer = (o: { to: string; riderName: string; planName: string; amount: number; reference: string }) =>
  sendEmail({
    to: o.to,
    subject: `Apmokėta: ${o.planName} (${o.reference})`,
    ...body([
      `Sveiki, ${o.riderName}!`,
      { strong: `${o.planName}, ${formatEuro(o.amount)}: apmokėta. Dėkojame!` },
      "Planas priskirtas jūsų profiliui. Atvykę į parką, kasoje pasakykite savo vardą: darbuotojas priskirs jums apyrankę.",
    ]),
  });

/** A plan was paid online and attached (or, with `problem`, needs a look). */
export const emailStaffPlanPaid = async (o: PlanPaidNotice & { problem?: string }) =>
  sendEmail({
    to: await couponStaffTo(),
    subject: o.problem ? `PATIKRINTI PLANO MOKĖJIMĄ ${o.reference}` : `Apmokėtas planas ${o.reference}`,
    ...body(
      [
        { strong: `${o.planName}, ${formatEuro(o.amount)}` },
        `Pirkėjas: ${o.riderName}, ${o.riderEmail}`,
        o.problem ?? "Apmokėta per Stripe, planas priskirtas. Reikia tik priskirti apyrankę parke.",
        ...(siteUrl() ? [`Atidaryti: ${siteUrl()}/admin/wake?skiltis=plaukimas`] : []),
      ],
      false,
    ),
  });

/** A paid plan order was fully refunded in Stripe, so the order was cancelled (the rider's plan needs a manual change). */
export const emailStaffPlanCancelled = async (reference: string) =>
  sendEmail({
    to: await couponStaffTo(),
    subject: `Plano užsakymas ${reference} atšauktas (grąžinti pinigai)`,
    ...body([{ strong: `Užsakymas ${reference} atšauktas, nes mokėjimas grąžintas per Stripe.` }, "Pakeiskite kliento planą skiltyje Apyrankės, jei jis dar galioja.", ...(siteUrl() ? [`Atidaryti: ${siteUrl()}/admin/wake?skiltis=plaukimas`] : [])], false),
  });

/* ---------------- plan passes (bought without registering, ADR-0109) ---------------- */

export interface PlanPassPaidNotice {
  reference: string;
  planName: string;
  amount: number;
  buyerName: string;
  buyerEmail: string;
  gift: boolean;
  recipientName: string;
}

/**
 * The buyer's pass: the code to say at the park, and what to do before then. For a gift the same mail says the code can be
 * passed on; it works once, for one person.
 */
export const emailPassPaidCustomer = (o: PlanPassPaidNotice & { code: string }) =>
  sendEmail({
    to: o.buyerEmail,
    subject: o.gift ? `Dovana draugui: ${o.planName} (${o.reference})` : `Apmokėta: ${o.planName} (${o.reference})`,
    ...body([
      `Sveiki, ${o.buyerName}!`,
      { strong: `${o.planName}, ${formatEuro(o.amount)}: apmokėta. Dėkojame!` },
      { strong: `Abonemento kodas: ${formatPassCode(o.code)}` },
      o.gift
        ? `Šį kodą galite perduoti ${o.recipientName ? o.recipientName : "draugui"}. Kodas veikia vieną kartą ir tik vienam žmogui, todėl nesidalinkite juo viešai.`
        : "Kodą pasilikite: jis patvirtina, kad abonementas apmokėtas.",
      "Kaip aktyvuoti abonementą:",
      `1. ${o.gift ? "Abonemento gavėjas užsiregistruoja" : "Jūs užsiregistruojate"}${siteUrl() ? `: ${siteUrl()}/registracija` : " svetainėje (/registracija)"}. Reikia kontaktų, nuotraukos ir pasirašytų taisyklių, užtrunka kelias minutes.`,
      "2. Atvykęs į parką kasoje pasako abonemento kodą: darbuotojas priskiria abonementą ir išduoda apyrankę.",
    ]),
  });

/**
 * The first half of a pass paid in parts arrived (ADR-0139): no code yet. The buyer is told the balance link will follow by
 * e-mail; staff send it from /admin (Apžvalga → Pardavimai, the pass's drawer) when they choose.
 */
export const emailPassDepositCustomer = (o: PlanPassPaidNotice & { deposit: number; balance: number }) =>
  sendEmail({
    to: o.buyerEmail,
    subject: `Apmokėta pirmoji dalis: ${o.planName} (${o.reference})`,
    ...body([
      `Sveiki, ${o.buyerName}!`,
      { strong: `${o.planName}: gavome pirmąją dalį, ${formatEuro(o.deposit)}. Dėkojame!` },
      `Liko sumokėti ${formatEuro(o.balance)} (visa kaina ${formatEuro(o.amount)}). Likučio apmokėjimo nuorodą atsiųsime šiuo el. pašto adresu vėliau.`,
      o.gift
        ? `Abonemento kodą atsiųsime, kai bus apmokėta visa suma: tada galėsite jį perduoti ${o.recipientName ? o.recipientName : "draugui"}.`
        : "Abonemento kodą atsiųsime, kai bus apmokėta visa suma. Su juo parke kasoje gausite abonementą ir apyrankę.",
      `Registraciją (kontaktai, nuotrauka, taisyklės) galima užpildyti jau dabar${siteUrl() ? `: ${siteUrl()}/registracija` : " svetainėje (/registracija)"}.`,
    ]),
  });

/** The balance link of a pass paid in parts; staff send it (again) from /admin. The link lasts about a day. */
export function emailPassBalanceRequest(o: { to: string; buyerName: string; reference: string; planName: string; balance: number; url: string }): Promise<boolean> {
  const paragraphs: EmailParagraph[] = [
    `Sveiki, ${o.buyerName}!`,
    { strong: `${o.planName} (${o.reference}): likutis ${formatEuro(o.balance)}.` },
    "Apmokėti galite paspaudę mygtuką žemiau. Apmokėjimas saugus, kortele per Stripe. Nuoroda galioja 24 val.",
    "Kai likutis bus apmokėtas, atsiųsime abonemento kodą. Jei nuoroda nebegalioja, parašykite mums ir atsiųsime naują.",
  ];
  const button = { label: "Apmokėti likutį", href: o.url };
  const text = [...paragraphs.map((p) => (typeof p === "string" ? p : p.strong)), `${button.label}: ${button.href}`, footer.join("\n")].join("\n\n");
  return sendEmail({ to: o.to, subject: `Abonemento likučio apmokėjimas ${o.reference}`, text, html: brandedEmailHtml({ paragraphs, button }) });
}

/**
 * A pass was paid online (or, with `problem`, needs a look). `stage` "depozitas": only the first half of a split pass
 * arrived; "likutis": its balance arrived and the code was issued.
 */
export const emailStaffPassPaid = async (o: PlanPassPaidNotice & { problem?: string; stage?: "depozitas" | "likutis"; deposit?: number; balance?: number }) =>
  sendEmail({
    to: await couponStaffTo(),
    subject: o.problem
      ? `PATIKRINTI ABONEMENTO MOKĖJIMĄ ${o.reference}`
      : o.stage === "depozitas"
        ? `Apmokėta abonemento dalis ${o.reference} (be registracijos)`
        : o.stage === "likutis"
          ? `Apmokėtas abonemento likutis ${o.reference}`
          : `Apmokėtas abonementas ${o.reference} (be registracijos)`,
    ...body(
      [
        { strong: `${o.planName}, ${formatEuro(o.amount)}${o.gift ? " (dovana)" : ""}` },
        `Pirkėjas: ${o.buyerName}, ${o.buyerEmail}`,
        o.problem ??
          (o.stage === "depozitas"
            ? `Mokama dalimis: gauta pirmoji dalis ${formatEuro(o.deposit ?? 0)}, likutis ${formatEuro(o.balance ?? 0)}. Kodas bus išduotas, kai bus apmokėtas likutis. Likučio nuorodą siųskite skiltyje Apžvalga → Pardavimai (abonemento eilutė).`
            : `${o.stage === "likutis" ? "Likutis apmokėtas per Stripe, kodas išsiųstas pirkėjui." : "Apmokėta per Stripe."} Abonementas dar nepriskirtas: pirkėjas (ar jo draugas) užsiregistruos ir parke pasakys kodą, tada priskirkite skiltyje Apyrankės → Kodai.`),
        ...(siteUrl() ? [`Atidaryti: ${siteUrl()}/admin/wake?skiltis=plaukimas`] : []),
      ],
      false,
    ),
  });

/** What a refund did to a pass (`refund_plan_pass_payment`); without it, the full-payment wording. */
export type PassRefundOutcome = { part: "visa" | "depozitas" | "likutis"; outcome: "atsauktas" | "priskirtas" | "dalinai_apmoketa" | "grazinta" };

/** The refund lines staff read: what happened to the pass, and what they still have to do. */
export function passRefundLines(reference: string, wasAttached: boolean, refund?: PassRefundOutcome): [string, string] {
  const which = refund?.part === "depozitas" ? "pirmoji dalis" : refund?.part === "likutis" ? "likutis" : "mokėjimas";
  if (wasAttached) return [`Abonementas ${reference} jau priskirtas klientui, bet ${which} grąžintas per Stripe.`, "Pakeiskite kliento planą skiltyje Apyrankės, jei jis dar galioja."];
  if (refund?.outcome === "dalinai_apmoketa") return [`Abonemento ${reference} likutis grąžintas per Stripe: abonementas vėl apmokėtas tik dalinai.`, "Jo kodas neveikia, kol nebus vėl apmokėtas likutis (nuorodą galima siųsti iš naujo)."];
  if (refund?.outcome === "grazinta") return [`Abonemento ${reference} likučio mokėjimas grąžintas per Stripe.`, "Abonemento būsena nepakeista."];
  if (refund?.part === "depozitas") return [`Abonementas ${reference} atšauktas, nes pirmoji dalis grąžinta per Stripe.`, "Jo kodas nebeveikia. Jei likutis jau buvo apmokėtas, grąžinkite ir jį per Stripe."];
  return [`Abonementas ${reference} atšauktas, nes mokėjimas grąžintas per Stripe.`, "Jo kodas nebeveikia."];
}

/** A paid pass was refunded in Stripe: cancelled, back to part-paid (balance refund, ADR-0139), or attached (a manual plan change). */
export const emailStaffPassCancelled = async (reference: string, wasAttached: boolean, refund?: PassRefundOutcome) => {
  const [headline, todo] = passRefundLines(reference, wasAttached, refund);
  return sendEmail({
    to: await couponStaffTo(),
    subject: `Abonementas ${reference}: grąžinti pinigai`,
    ...body(
      [
        { strong: headline },
        todo,
        ...(siteUrl() ? [`Atidaryti: ${siteUrl()}/admin/wake?skiltis=plaukimas`] : []),
      ],
      false,
    ),
  });
};
