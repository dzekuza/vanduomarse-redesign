"use client";

import { SquaresFourIcon, TicketIcon, WavesIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { BookingPrice } from "@/components/booking/booking-price";
import { ChoiceStep } from "@/components/booking/choice-step";
import { Cta } from "@/components/cta";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { BookingDatePicker } from "@/components/reservation/booking-date-picker";
import { BookingDetailCard } from "@/components/reservation/booking-detail-card";
import type { ReservationDayDetails } from "@/components/reservation/day-cell";
import { PLAN_PRIMARY_CLASS } from "@/components/reservation/plan-actions";
import type { Contact } from "@/lib/contacts";
import { parseDay } from "@/lib/admin/format";
import type { ParkEventData } from "@/lib/park-events";
import { RESERVATION_DAYS } from "@/lib/reservation";
import { dateKey, nextDays, todayKey } from "@/lib/sauna";
import { formatEuro, isWakeSeasonPass, type WakeOffer } from "@/lib/coupons";
import { LessonBookingDialog } from "./lesson-booking-dialog";
import { LessonDetailsDialog } from "./lesson-details-dialog";
import { SaunaServiceSessions } from "./sauna-service-sessions";
import { SaunaSessionDayIndicator } from "./sauna-session-day-details";
import { ServiceBookingHelp } from "./service-booking-help";
import { WakeCheckoutDialog } from "./wake-checkout-dialog";

// "Treniruotės" (scheduled lessons, ADR-0197) come first, only when some are published; then the season pass (chosen on arrival when there is no lesson, owner) and "Plaukimas". The type tiles carry no prices: they show on the offers below.
const TYPES = [
  { id: "lesson", label: "Treniruotės" },
  { id: "season", label: "Abonementai" },
  { id: "ride", label: "Plaukimas" },
] as const;

type WakeType = (typeof TYPES)[number]["id"];
type OfferType = Exclude<WakeType, "lesson">;

export function useWakeBooking(products?: WakeOffer[], { autoSelect = false, lessons = [] }: { autoSelect?: boolean; lessons?: ParkEventData[] } = {}) {
  const hasSeason = (products ?? []).some(isWakeSeasonPass);
  const [type, setType] = useState<WakeType | null>(hasSeason ? "season" : autoSelect ? "ride" : null);
  const [selected, setSelected] = useState<Partial<Record<WakeType, string>>>({});
  // The calendar day of the lessons list; until one is picked, the day of the nearest lesson.
  const [pickedDay, setLessonDay] = useState<string | null>(null);
  const lessonDay = pickedDay ?? lessons[0]?.date ?? null;
  const offers: Record<OfferType, WakeOffer[]> = { ride: [], season: [] };
  for (const product of products ?? []) {
    offers[isWakeSeasonPass(product) ? "season" : "ride"].push(product);
  }
  const offerType: OfferType = type && type !== "lesson" ? type : offers.season.length > 0 ? "season" : "ride";
  const options = offers[offerType];
  const product = type && type !== "lesson"
    // A single offer of the type is chosen with the type: there is nothing else to pick (owner).
    ? options.find(({ id }) => id === selected[type]) ?? (autoSelect || options.length === 1 ? options[0] : undefined)
    : undefined;

  return {
    type,
    setType,
    offers,
    offerType,
    options,
    product,
    lessons,
    lessonDay,
    setLessonDay,
    selectProduct: (id: string) => {
      if (type) setSelected((current) => ({ ...current, [type]: id }));
    },
  };
}

/** A lesson as a day cell shows it, the same way as a sauna session day. */
const daySlot = ({ key, time, spotsLeft, capacity }: ParkEventData) => ({ key, time, maxPeople: spotsLeft ?? 0, capacity, registration: capacity === undefined });

/** A lesson as a card of the list, the same as a sauna session's. */
const lessonRow = ({ key, title, time, endTime, place, price, regularPrice, spotsLeft, capacity }: ParkEventData) => ({
  key,
  eventId: key,
  title,
  venue: place ? { label: place } : undefined,
  time: endTime ? `${time}-${endTime}` : time,
  rate: price === null ? "Nemokama" : `${formatEuro(price)} / asm.`,
  regularRate: regularPrice === undefined ? undefined : formatEuro(regularPrice),
  blocked: spotsLeft === 0,
  maxPeople: spotsLeft ?? 0,
  capacity,
  registration: capacity === undefined,
});

function lessonDayDetails(lessons: ParkEventData[]): ReservationDayDetails {
  if (!lessons.length) return { label: "Treniruočių nėra", available: false, disabled: true };
  return {
    label: lessons.map(({ time, title, spotsLeft }) => `${time} · ${title}${spotsLeft === undefined ? "" : ` · liko ${spotsLeft}`}`).join(". "),
    available: lessons.some(({ spotsLeft }) => spotsLeft !== 0),
    indicator: <SaunaSessionDayIndicator rows={lessons.map(daySlot)} />,
  };
}

export function WakeBookingChoices({ type, setType, offerType, options, product, lessons, lessonDay, setLessonDay, selectProduct, payments = false }: ReturnType<typeof useWakeBooking> & { /** Online payment is on. */ payments?: boolean }) {
  /** The lesson whose popup is open, then the sign-up with the places chosen there. */
  const [viewed, setViewed] = useState<string | null>(null);
  /** Places to show again after "Grįžti ir keisti". */
  const [kept, setKept] = useState<{ key: string; people: number } | null>(null);
  const [signup, setSignup] = useState<{ key: string; people: number } | null>(null);
  const viewedLesson = lessons.find(({ key }) => key === viewed);
  const signupLesson = lessons.find(({ key }) => key === signup?.key);
  const season = offerType === "season";
  const OfferIcon = season ? TicketIcon : WavesIcon;
  const lessonDays = type === "lesson" ? nextDays(todayKey(), RESERVATION_DAYS) : [];
  const dayLessons = lessons.filter(({ date }) => date === lessonDay);

  return (
    <div className="space-y-5">
      {/* One step at a time: the options follow the service. */}
      <ChoiceStep
        legend={<><SquaresFourIcon size={18} aria-hidden /> Tipas</>}
        // Side by side only where "abonementas" fits whole in a tile; the narrow desktop panel (1024 px) stacks them.
        gridClassName="grid grid-cols-1 gap-2 @2xs:grid-cols-2"
        items={TYPES.filter(({ id }) => id !== "lesson" || lessons.length > 0).map(({ id, label }) => ({
          key: id,
          node: (
            <FilterChip active={id === type} onClick={() => setType(id)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
              <span className="font-bold">{label}</span>
            </FilterChip>
          ),
        }))}
      />
      {type === "lesson" ? (
        // The same month calendar as the sauna: days with a lesson are open, the rest are not offered.
        <BookingDatePicker
          disabled={false}
          days={lessonDays}
          selected={lessonDay ? parseDay(lessonDay) : null}
          // As with sauna sessions: a day with a single free lesson opens its popup at once.
          onSelect={(day) => {
            setLessonDay(dateKey(day));
            const free = lessons.filter(({ date, spotsLeft }) => date === dateKey(day) && spotsLeft !== 0);
            if (free.length === 1) setViewed(free[0].key);
          }}
          dayDetails={(day) => lessonDayDetails(lessons.filter(({ date }) => date === dateKey(day)))}
        />
      ) : null}
      {type === "lesson" && dayLessons.length === 0 ? <p role="status" className="text-sm text-copy">Šią dieną treniruočių nėra. Pasirink kitą datą.</p> : null}
      {type === "lesson" && dayLessons.length > 0 ? (
        // The same cards as the sauna's "Seansai" list (owner).
        <SaunaServiceSessions label="Treniruotės" busy={false} selectedKey={viewed ?? undefined} rows={dayLessons.map(lessonRow)} onSelect={({ key }) => setViewed(key)} />
      ) : type && options.length > 1 ? (
        <ChoiceStep
          legend={<><OfferIcon size={18} aria-hidden /> {season ? "Abonementai" : "Plaukimo pasirinkimai"}</>}
          gridClassName="grid gap-3 lg:@md:grid-cols-3"
          items={options.map((option) => ({
            key: option.id,
            node: (
              <BookingDetailCard
                eyebrow={season ? "Abonementas" : "Plaukimas"}
                title={option.name}
                description={option.description}
                price={formatEuro(option.value)}
                selected={option.id === product?.id}
                onSelect={() => selectProduct(option.id)}
              />
            ),
          }))}
        />
      ) : type && options.length === 0 ? (
        <p className="text-sm text-copy">{season ? "Dėl WAKE abonemento susisiek su Marso Akademija."
          : "Dėl plaukimo susisiek su Marso Akademija."}</p>
      ) : null}
      {viewedLesson ? (
        <LessonDetailsDialog key={viewedLesson.key} lesson={viewedLesson} initialPeople={kept?.key === viewedLesson.key ? kept.people : 1} onClose={() => setViewed(null)}
          onReserve={(people) => { setViewed(null); setSignup({ key: viewedLesson.key, people }); }} />
      ) : null}
      {signupLesson && signup ? (
        <LessonBookingDialog lesson={signupLesson} initialPeople={signup.people} payments={payments} open onClose={() => setSignup(null)}
          onBack={() => { setKept(signup); setViewed(signup.key); setSignup(null); }} />
      ) : null}
    </div>
  );
}

export function WakeBookingSummary({ product, contact, lessons = false }: { product?: WakeOffer; contact: Contact; /** "Treniruotės" is chosen: its price and button are in the lesson's popup. */ lessons?: boolean }) {
  const season = product && isWakeSeasonPass(product);
  const [checkout, setCheckout] = useState(false);

  if (lessons) return <ServiceBookingHelp contact={contact} />;

  return (
    <>
      <div className="space-y-3 border-t border-line pt-4">
        <BookingPrice
          amount={formatEuro(product?.value ?? 0)}
          note={!product ? "Pasirink pasiūlymą, kad matytum kainą."
            : product.planId ? `Atsidarys apmokėjimo puslapis: apmokėk dabar, užsiregistruosi vėliau (kontaktai, nuotrauka, taisyklės). ${season ? "Abonementas" : "Planas"} priskiriamas tau, apyrankę parke priskirs darbuotojas.`
            : season ? "Apmokėjus gausi kupono kodą. Abonementą su šiuo kodu aktyvuos komanda parke."
              : "Apmokėjus gausi plaukimo kupono kodą. Plaukimo laiką suderink su Marso Akademija."}
        />
        {/* One verb per kind of action (ADR-0147): a ride or a pass is bought ("Pirkti"); the button appears once one is picked. */}
        {product ? (
          <Cta tone="dark" small className={PLAN_PRIMARY_CLASS}
            href={product.planId ? `/registracija?abonementas=${encodeURIComponent(product.planId)}` : undefined}
            onClick={product.planId ? undefined : () => setCheckout(true)}>
            {season ? "Pirkti abonementą" : "Pirkti plaukimą"}
          </Cta>
        ) : null}
      </div>
      {product && !product.planId ? <WakeCheckoutDialog product={product} open={checkout} onClose={() => setCheckout(false)} /> : null}
      <ServiceBookingHelp contact={contact} />
    </>
  );
}

export function WakeServiceBooking({ products, contact, lessons = [], payments }: { products: WakeOffer[]; contact: Contact; lessons?: ParkEventData[]; payments: boolean }) {
  const booking = useWakeBooking(products, { autoSelect: true, lessons });

  return (
    <div className="space-y-5">
      <WakeBookingChoices {...booking} payments={payments} />
      <WakeBookingSummary product={booking.product} lessons={booking.type === "lesson"} contact={contact} />
    </div>
  );
}
