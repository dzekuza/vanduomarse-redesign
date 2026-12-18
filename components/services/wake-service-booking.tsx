"use client";

import { ChalkboardTeacherIcon, SquaresFourIcon, TicketIcon, WavesIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { BookingPrice } from "@/components/booking/booking-price";
import { ChoiceStep } from "@/components/booking/choice-step";
import { Cta } from "@/components/cta";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { BookingDatePicker } from "@/components/reservation/booking-date-picker";
import { bookingDayAvailability } from "@/components/reservation/booking-day-availability";
import { BookingDetailCard } from "@/components/reservation/booking-detail-card";
import { PLAN_PRIMARY_CLASS } from "@/components/reservation/plan-actions";
import type { Contact } from "@/lib/contacts";
import { parseDay } from "@/lib/admin/format";
import type { ParkEventData } from "@/lib/park-events";
import { RESERVATION_DAYS } from "@/lib/reservation";
import { dateKey, dateLineLabel, nextDays, todayKey } from "@/lib/sauna";
import { formatEuro, isWakeSeasonPass, type WakeOffer } from "@/lib/coupons";
import { LessonBookingDialog } from "./lesson-booking-dialog";
import { ServiceBookingHelp } from "./service-booking-help";
import { WakeCheckoutDialog } from "./wake-checkout-dialog";

// The season pass comes first and is chosen on arrival (owner); "Plaukimas" second; "Pamokos" (scheduled lessons, ADR-0197) last, only when some are published.
const TYPES = [
  { id: "season", label: "WAKE abonementas" },
  { id: "ride", label: "Plaukimas" },
  { id: "lesson", label: "Pamokos" },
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
  const lesson = type === "lesson" ? lessons.find(({ key }) => key === selected.lesson) : undefined;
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
    lesson,
    lessonDay,
    setLessonDay,
    selectProduct: (id: string) => {
      if (type) setSelected((current) => ({ ...current, [type]: id }));
    },
  };
}

export function WakeBookingChoices({ type, setType, offers, offerType, options, product, lessons, lesson: chosen, lessonDay, setLessonDay, selectProduct }: ReturnType<typeof useWakeBooking>) {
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
        items={TYPES.filter(({ id }) => id !== "lesson" || lessons.length > 0).map(({ id, label }) => {
          const prices = id === "lesson"
            ? lessons.flatMap(({ price }) => (price === null ? [] : [price]))
            : offers[id].map(({ value }) => value);
          const active = id === type;
          const lowest = prices.length ? Math.min(...prices) : undefined;
          const from = prices.some((price) => price !== lowest);
          return {
            key: id,
            node: (
              <FilterChip active={active} onClick={() => setType(id)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                <span className="font-bold">{label}</span>
                {lowest !== undefined ? (
                  <span className={active ? "text-dust/80" : "text-copy"}>{from ? "nuo " : ""}{formatEuro(lowest)}</span>
                ) : null}
              </FilterChip>
            ),
          };
        })}
      />
      {type === "lesson" ? (
        // The same month calendar as the sauna: days with a lesson are open, the rest are not offered.
        <BookingDatePicker
          wide={false}
          initialView="calendar"
          disabled={false}
          days={lessonDays}
          selected={lessonDay ? parseDay(lessonDay) : null}
          onSelect={(day) => setLessonDay(dateKey(day))}
          dayDetails={(day) => {
            const open = lessons.some(({ date, spotsLeft }) => date === dateKey(day) && spotsLeft !== 0);
            return bookingDayAvailability(open, false);
          }}
        />
      ) : null}
      {type === "lesson" && dayLessons.length === 0 ? <p role="status" className="text-sm text-copy">Šią dieną pamokų nėra. Pasirink kitą datą.</p> : null}
      {type === "lesson" && dayLessons.length > 0 ? (
        <ChoiceStep
          legend={<><ChalkboardTeacherIcon size={18} aria-hidden /> {lessonDay ? "Pamokos šią dieną" : "Pamokos"}</>}
          gridClassName="grid gap-3 lg:@md:grid-cols-3"
          items={dayLessons.map((lesson) => ({
            key: lesson.key,
            node: (
              <BookingDetailCard
                eyebrow={`${dateLineLabel(parseDay(lesson.date))}, ${lesson.time}`}
                title={lesson.title}
                description={[lesson.blurb, lesson.spotsLeft !== undefined ? `Liko vietų: ${lesson.spotsLeft}` : undefined].filter(Boolean).join(" · ")}
                price={lesson.price === null ? "Nemokama" : formatEuro(lesson.price)}
                selected={lesson.key === chosen?.key}
                onSelect={lesson.spotsLeft === 0 ? undefined : () => selectProduct(lesson.key)}
              />
            ),
          }))}
        />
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
    </div>
  );
}

export function WakeBookingSummary({ product, contact, lesson }: { product?: WakeOffer; contact: Contact; lesson?: ParkEventData }) {
  const season = product && isWakeSeasonPass(product);
  const [checkout, setCheckout] = useState(false);
  const [signup, setSignup] = useState(false);

  if (lesson) {
    return (
      <>
        <div className="space-y-3 border-t border-line pt-4">
          <BookingPrice
            amount={lesson.price === null ? "Nemokama" : `${formatEuro(lesson.price)} / asm.`}
            note="Užsiregistruok į pamoką: patvirtinimą gausi SMS žinute arba el. paštu. Dėl apmokėjimo su tavimi susisieks komanda."
          />
          <Cta tone="dark" small className={PLAN_PRIMARY_CLASS} onClick={() => setSignup(true)}>Registruotis į pamoką</Cta>
        </div>
        <LessonBookingDialog lesson={lesson} open={signup} onClose={() => setSignup(false)} />
        <ServiceBookingHelp contact={contact} />
      </>
    );
  }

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

export function WakeServiceBooking({ products, contact, lessons = [] }: { products: WakeOffer[]; contact: Contact; lessons?: ParkEventData[] }) {
  const booking = useWakeBooking(products, { autoSelect: true, lessons });

  return (
    <div className="space-y-5">
      <WakeBookingChoices {...booking} />
      <WakeBookingSummary product={booking.product} lesson={booking.lesson} contact={contact} />
    </div>
  );
}
