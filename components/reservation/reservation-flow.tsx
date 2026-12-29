"use client";

import { trackCheckout, trackLead } from "@/lib/analytics";
import { zodResolver } from "@hookform/resolvers/zod";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { saveCustomerName } from "@/app/actions/customer";
import { startReservationCheckout } from "@/app/actions/payments";
import { SERVICE_GALLERY } from "@/components/landing/content";
import { BookingPanel } from "@/components/booking/booking-panel";
import { ServiceBookingHelp } from "@/components/services/service-booking-help";
import { useWakeBooking, WakeBookingChoices, WakeBookingSummary } from "@/components/services/wake-service-booking";
import { useReleaseOnBrowserBack } from "@/hooks/use-release-on-back";
import { ACADEMY_CONTACT, MAIN_CONTACT } from "@/lib/contacts";
import type { ParkEventData } from "@/lib/park-events";
import { checkoutCouponAmount, type CheckedCoupon, type WakeOffer } from "@/lib/coupons";
import { CiongoPackageProvider } from "@/components/quads/ciongo-package-state";
import { quadTourPlan, type QuadTourPick } from "@/components/quads/quad-tour-plan";
import { SaunaServiceBooking, saunaHasSessions, type SaunaMode } from "@/components/services/sauna-service-booking";
import { BOOKING_FLASH_CLASS } from "@/components/services/booking-flash";
import { MAX_STAY_NIGHTS, stayBookingDays } from "@/lib/cabin";
import { loadSpendablePoints } from "@/app/actions/points";
import { trackingForPlans } from "@/lib/analytics-kind";
import { spendPreview, type SpendablePoints } from "@/lib/points";
import { customerNameSchema } from "@/lib/customer-schema";
import type { Customer } from "@/lib/customer-types";
import { discountFor, isDiscountService, type CheckedDiscount } from "@/lib/discount-codes";
import {
  RESERVATION_DAYS,
  bookable,
  chosen,
  ACTIVITY_TAB_ORDER,
  defaultPick,
  describePlans,
  offered,
  planAll,
  planHours,
  totalOf,
  type ActivityId,
  type Picks,
  type ReservationData,
  type When,
} from "@/lib/reservation";
import { dateKey, nextDays } from "@/lib/sauna";
import { addDays } from "@/lib/seasons";
import type { AccountValues } from "./account-step";
import { activityPhotos } from "./activity-photos";
import { PlanPanel } from "./plan-panel";
import { reservationHref } from "@/lib/reservation-links";
import { ReservationTypeChips, type ReservationTab, type ReservationType } from "./reservation-type-chips";
import { ReservationDone } from "./reservation-done";
import { ReservationAccountDialog } from "./reservation-account-dialog";
import { requestsFor, submitReservation, type Outcome } from "./submit-reservation";
import type { StayDatePhase } from "./when-step";

const CiongoPackageBooking = dynamic(() => import("@/components/quads/ciongo-package-booking").then((m) => m.CiongoPackageBooking));
const QuadServiceBooking = dynamic(() => import("@/components/quads/quad-service-booking").then((m) => m.QuadServiceBooking));
const StayServiceBooking = dynamic(() => import("./stay-service-booking").then((m) => m.StayServiceBooking));

/** Selection, then verified contact and final submission inside the dialog. */
const accountSchema = z.object({ customerName: customerNameSchema, discountCode: z.string().trim().max(40, "Per ilgas kodas.") });

/** Database hints that mean the applied code no longer holds: shown on the code field. */
const DISCOUNT_HINTS = new Set(["discount_invalid", "discount_used_up"]);
const COUPON_HINTS = new Set(["coupon_invalid", "coupon_inactive", "coupon_expired", "coupon_balance", "coupon_service"]);

const LAST = 1;

/** Activity choices stay visible behind the phone/email reservation dialog. */
export function ReservationFlow({
  header,
  data,
  initialTab,
  initialSaunaMode,
  initialSaunaVenue,
  wakeProducts,
  wakeLessons,
  initialDay,
  activity,
  wide = false,
  payments,
  initialCustomer,
}: {
  header: ReactNode;
  data: ReservationData;
  initialTab?: ReservationTab;
  /** Which way to book the sauna opens first (`?tipas=`); sessions by default when there are any. */
  initialSaunaMode?: SaunaMode;
  /** The sauna a service page's form opens on (a day picked in its private-hire calendar). */
  initialSaunaVenue?: string;
  wakeProducts?: WakeOffer[];
  /** Published group trainings for the Wake tab ("Treniruotės"). */
  wakeLessons?: ParkEventData[];
  initialDay?: string;
  /** On a service page the booking is limited to that activity. */
  activity?: "pirtis" | "nakvyne" | "keturraciai";
  /** An activity booking on a full-width page: the plan sits beside the form, with the phone dock, like /rezervacija. */
  wide?: boolean;
  /** Pay at submit through Stripe Checkout; off when Stripe is not configured. */
  payments: boolean;
  /** Already signed in (a returning customer); otherwise the account step asks for a code. */
  initialCustomer: Customer | null;
}) {
  const { today } = data.sauna;
  /** Where the CIONGO package's price and request render (the right panel on the CIONGO tab). */
  const [ciongoSummary, setCiongoSummary] = useState<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);
  const selectionHeader = useRef<HTMLDivElement>(null);
  const inlinePlan = useRef<HTMLElement>(null);
  /** Set by the sauna panel: reopens its popup with what was chosen. */
  const reopenChoice = useRef<(() => void) | null>(null);
  const offer = offered(data);
  const tabs = activity ? [activity] : ACTIVITY_TAB_ORDER.filter((id) => offer[id]);
  const availableTabs: ReservationTab[] = wakeProducts ? [...tabs, "wake"] : tabs;
  const [selectedTab, setTab] = useState<ReservationTab>(initialTab && availableTabs.includes(initialTab) ? initialTab : tabs[0]);
  const sessionId = useSearchParams().get("seansas");
  const activeTab = activity ?? (sessionId && offer.pirtis ? "pirtis" : selectedTab);
  const wake = activeTab === "wake" && wakeProducts;
  const wakeBooking = useWakeBooking(wakeProducts, { lessons: wakeLessons });
  const tab = activeTab === "wake" ? tabs[0] : activeTab;
  /** Cabins can be booked almost a year ahead (summer); the sauna as far as its seasons reach, quads only as far as their loaded availability. */
  const stayTab = tab === "nakvyne";
  const stayDays = stayBookingDays(data.cabin.stayTypes, today);
  const saunaDays = data.sauna.days;
  const dayCount = stayTab ? stayDays : tab === "pirtis" ? saunaDays : RESERVATION_DAYS;
  const days = useMemo(() => nextDays(today, dayCount), [today, dayCount]);
  /** The sauna's two ways to book are separate chips on /rezervacija; session when there are any, otherwise private hire. */
  const [saunaMode, setSaunaMode] = useState<SaunaMode>(() => initialSaunaMode === "private" ? "private" : sessionId || saunaHasSessions(data.sauna) ? "session" : "private");
  const chipTypes: ReservationType[] = availableTabs.flatMap<ReservationType>((id) => id === "pirtis" ? [...(saunaHasSessions(data.sauna) ? ["session" as const] : []), "private"] : [id]);
  // One booking per visit (ADR-0147). /rezervacija opens on "Pirties seansas" with its form open when there are sessions to join
  // (ADR-0168); without sessions, and without a link that names a type, nothing is chosen yet.
  const [typeChosen, setTypeChosen] = useState(() => Boolean(activity || initialTab || sessionId || (tabs[0] === "pirtis" && saunaHasSessions(data.sauna))));
  const activeChip: ReservationType | null = typeChosen ? (activeTab === "pirtis" ? saunaMode : activeTab) : null;
  const [date, setDate] = useState(() => days.find((candidate) => dateKey(candidate) === initialDay) ?? days[0]);
  const [dayChosen, setDayChosen] = useState(() => days.some((candidate) => dateKey(candidate) === initialDay));
  const [draftNights, setDraftNights] = useState(1);
  const [stayDatePhase, setStayDatePhase] = useState<StayDatePhase>("idle");
  const [people, setPeople] = useState(1);
  const [picks, setPicks] = useState<Picks>({});
  /** A Mini / Midi / Maxi tour; it takes the quad activity's place in the plan and is filed as a tour request. */
  const [tourPick, setTourPick] = useState<QuadTourPick | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  /** Stripe accepted the payment: the browser is on its way to Checkout. */
  const [redirecting, setRedirecting] = useState(false);
  const [customer, setCustomer] = useState<Customer | null>(initialCustomer);
  // Points the signed-in customer can spend (ADR-0122): looked up once per account, since the customer may sign in inside the dialog.
  const [wallet, setWallet] = useState<{ customerId: string; points: SpendablePoints | null } | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const customerId = customer?.id;
  useEffect(() => {
    if (!customerId || !payments) return;
    let current = true;
    void loadSpendablePoints()
      .catch(() => null)
      .then((points) => {
        if (current) setWallet({ customerId, points });
      });
    return () => {
      current = false;
    };
  }, [customerId, payments]);
  const points = wallet && wallet.customerId === customerId ? wallet.points : null;
  const form = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: { customerName: initialCustomer?.name ?? "", discountCode: "" },
  });
  // Cached service pages learn who is signed in after they load, so a customer can arrive later than the first render.
  const [seenCustomer, setSeenCustomer] = useState(initialCustomer);
  if (initialCustomer !== seenCustomer) {
    setSeenCustomer(initialCustomer);
    if (initialCustomer) setCustomer((current) => current ?? initialCustomer);
  }
  const [appliedDiscount, setDiscount] = useState<CheckedDiscount | null>(null);
  const [coupon, setCoupon] = useState<CheckedCoupon | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);
  const onCheckingCode = useCallback((checking: boolean) => setCheckingCode(checking), []);

  const day = dateKey(date);
  /** An activity form squeezed into a service page's card: the plan stacks below it. */
  const inline = Boolean(activity) && !wide;
  /**
   * On /rezervacija phones show the photo panel ("Rezervuoti") after the page title and above the booking card (owner): the
   * left column is `contents` below `lg`, so title (1), panel (2) and card (3) are ordered in the grid; side by side from `lg`.
   */
  // On a phone the choices (type, calendar) come before the photo and summary panel (owner, 2026-12-29).
  const panelOrder = activity ? undefined : "order-3 lg:order-none";
  const stayNights = picks.nakvyne?.nights ?? draftNights;
  const stayDates = nextDays(day, MAX_STAY_NIGHTS + 1);
  const stayEnd = stayDatePhase !== "idle" ? stayDates[stayNights] : null;
  const when: When = { day, people };
  const plans = planAll(picks, data, when);
  const quadTour = quadTourPlan(data.quads, when, tourPick, planHours(plans.pirtis));
  const lines = describePlans(plans, when);
  const tracking = trackingForPlans(plans);
  if (quadTour) lines.unshift(quadTour.line);
  const total = totalOf(lines);
  const discount = appliedDiscount;
  // Preview only: each request's database function prices the code again.
  const discountAmount = discount
    ? Math.round(lines.reduce((sum, line) => sum + (isDiscountService(line.id) ? discountFor(discount, line.id, line.price) : 0), 0) * 100) / 100
    : 0;
  // A gift coupon is a way of paying (ADR-0209): only online, and before points.
  const couponAmount = payments && coupon ? checkoutCouponAmount(coupon, lines, Math.round((total - discountAmount) * 100) / 100) : 0;
  // Points only pay an online payment, and never take the card charge under the Stripe minimum.
  const spend = payments && usePoints ? spendPreview(points, total - discountAmount - couponAmount) : { points: 0, euros: 0 };
  const onlineTotal = Math.max(Math.round((total - discountAmount - couponAmount - spend.euros) * 100) / 100, 0);
  const selectionReady = tourPick === null
    ? bookable(plans)
    : Boolean(quadTour?.ok && (chosen(plans).length === 0 || bookable(plans)));
  const ready = selectionReady && customer !== null;
  // Back from Stripe with the browser's Back button: the unpaid payment is cancelled and the form is usable again.
  useReleaseOnBrowserBack((released) => {
    setRedirecting(false);
    if (released > 0) form.setError("root", { message: "Mokėjimas nebuvo atliktas, todėl rezervacijos vietų nelaikome. Galite pabandyti dar kartą." });
  });
  const busy = form.formState.isSubmitting || redirecting;

  function selectDate(next: Date) {
    if (busy) return;
    if (dateKey(next) !== day) {
      setTourPick(null);
      // An hourly rental keeps its quads and duration, but its start belongs to the old day.
      setPicks((current) => current.keturraciai ? { ...current, keturraciai: { ...current.keturraciai, startHour: null } } : current);
    }
    setStep(0);
    setDate(next);
  }

  function updateStayNights(nights: number) {
    setDraftNights(nights);
    setPicks((current) => current.nakvyne && current.nakvyne.nights !== nights
      ? { ...current, nakvyne: { ...current.nakvyne, nights } }
      : current);
  }

  function selectStayDate(next: Date) {
    if (busy) return;
    setStep(0);
    const key = dateKey(next);
    // Sauna and quad availability is only loaded for so many days: a cabin date beyond them cannot carry them.
    const noSauna = key >= addDays(today, saunaDays);
    const noQuads = key >= addDays(today, RESERVATION_DAYS);
    if (noQuads) setTourPick(null);
    if (noSauna || noQuads) {
      setPicks((current) => {
        const rest = { ...current };
        if (noSauna) delete rest.pirtis;
        if (noQuads) delete rest.keturraciai;
        return rest;
      });
    }
    if (stayDatePhase !== "selectingEnd" || key <= day) {
      if (key !== day) setTourPick(null);
      setDate(next);
      updateStayNights(1);
      setStayDatePhase("selectingEnd");
      return;
    }

    const nights = stayDates.findIndex((candidate) => dateKey(candidate) === key);
    if (nights < 1) return;
    updateStayNights(nights);
    setStayDatePhase("complete");
  }

  function removeActivity(id: ActivityId) {
    if (id === "keturraciai" && tourPick) {
      if (busy) return;
      setTourPick(null);
      setStep(0);
      return;
    }
    if (busy || !picks[id]) return;
    setStep(0);
    setPicks((current) => {
      const remaining = { ...current };
      delete remaining[id];
      return remaining;
    });
    if (id === "pirtis") setPeople(1);
    if (activity === "nakvyne" && id === "nakvyne") setStayDatePhase("idle");
  }

  const editPicks: typeof setPicks = (next) => {
    if (busy) return;
    setStep(0);
    setPicks(next);
  };
  const editPeople: typeof setPeople = (next) => {
    if (busy) return;
    setStep(0);
    setPeople(next);
  };

  /** Another activity starts its own booking: nothing carries over (ADR-0147). */
  function startFresh() {
    setPicks({});
    setTourPick(null);
    setPeople(1);
    setDraftNights(1);
    setStayDatePhase("idle");
    setDayChosen(false);
    setStep(0);
  }

  const planDetails = { lines, total };

  /** "Rezervuoti": opens the checkout dialog. */
  function next() {
    if (!selectionReady || busy) return;
    setStep(LAST);
  }

  const submit = form.handleSubmit(async ({ customerName }) => {
    if (!customer) {
      setStep(1);
      return;
    }
    void saveCustomerName(customerName).catch(() => null);
    // The server files every request for the signed-in account (its confirmed phone and email, read
    // from the session); the contact below only has to pass the same schemas as the other forms.
    // A code that covers everything leaves nothing to pay online: file the requests unpaid instead.
    if (!payments || total - discountAmount <= 0) {
      const contact = {
        customerName,
        customerPhone: customer.phone ?? "",
        customerEmail: customer.email ?? "",
        viaAccount: true,
      };
      const result = await submitReservation(plans, when, contact, outcome?.sent ?? {}, discount, tourPick);
      // The code stopped holding (used up, expired) part-way: drop it so "Bandyti dar kartą" files the rest without it.
      if (DISCOUNT_HINTS.has(result.error?.code ?? "")) setDiscount(null);
      if (!result.error) trackLead(tracking.kind, { itemName: tracking.itemName, value: Math.max(total - discountAmount, 0) });
      setOutcome(result);
      return;
    }
    // Pay at submit: the server files every request and opens Checkout, or files nothing.
    form.clearErrors("root");
    const result = await startReservationCheckout({ contact: { customerName, discountCode: discount?.code, couponCode: couponAmount > 0 ? coupon?.code : undefined, usePoints: spend.points > 0 }, requests: requestsFor(plans, when, tourPick) });
    if ("error" in result) {
      if (DISCOUNT_HINTS.has(result.error.code ?? "")) {
        // The code stopped holding between the check and the payment (used up, expired): ask again.
        setDiscount(null);
        form.setError("discountCode", { message: result.error.message });
        return;
      }
      if (COUPON_HINTS.has(result.error.code ?? "")) {
        setCoupon(null);
        form.setError("discountCode", { message: result.error.message });
        return;
      }
      form.setError("root", { message: result.error.message });
      if (result.error.code === "unauthorized") {
        setCustomer(null);
        setStep(1);
      }
      return;
    }
    trackCheckout(tracking.kind, { itemName: tracking.itemName, value: onlineTotal });
    setRedirecting(true);
    window.location.assign(result.data.url);
  });

  /** Only the dialog's final form can submit a verified customer's plan. */
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === LAST && ready && !busy) void submit();
  }

  if (outcome) {
    return (
      // On a service page the flow sits inside the booking panel, which already has its own padding.
      <div className={activity ? undefined : "space-y-10 px-gutter pt-10 pb-16 md:pt-14 md:pb-24"}>
        {activity ? null : header}
        <ReservationDone
          compact={Boolean(activity)}
          lines={lines}
          outcome={outcome}
          busy={form.formState.isSubmitting}
          onRetry={submit}
          onReset={() => {
            setOutcome(null);
            setPicks({});
            setPeople(1);
            setDraftNights(1);
            setStayDatePhase("idle");
            setStep(0);
            setDiscount(null);
            setCoupon(null);
            form.reset({ customerName: customer?.name ?? "", discountCode: "" });
          }}
        />
      </div>
    );
  }

  // The button appears once there is something to book (ADR-0147); until then the summary says what to choose.
  const continueAction = selectionReady ? { label: "Rezervuoti", disabled: busy, onClick: next } : undefined;
  const emptyHint = typeChosen ? "Kai pasirinksi, čia matysi, ką rezervuoji, ir sumą." : "Pasirink, ką nori rezervuoti: pirties seansą, privačią pirtį, nakvynę ar kitą veiklą.";
  const photos = activityPhotos(tab, data);
  // The CIONGO tab is a package inquiry (same panel as /keturraciu-nuoma): its price and request sit in the right panel instead
  // of the day plan, and its request form must not sit inside this one, so the page wraps it in a plain block.
  const ciongo = typeChosen && tab === "keturraciai" && !activity && !wake;
  const Root = ciongo ? "div" : "form";
  return (
    <FormProvider {...form}>
      <Root onSubmit={ciongo ? undefined : (event: FormEvent<HTMLElement>) => {
        event.preventDefault();
        next();
      }} noValidate={ciongo ? undefined : true} className={activity ? undefined : "px-gutter pt-10 pb-16 md:pt-14 md:pb-24"}>
        <div className={inline ? `grid ${activity === "keturraciai" ? "gap-4" : "gap-6"}` : "grid gap-10 lg:grid-cols-3 lg:gap-12"}>
          <div className={inline ? "min-w-0 space-y-5" : "contents lg:col-span-2 lg:block lg:min-w-0 lg:space-y-8"}>
            {activity === "pirtis" || activity === "keturraciai" ? null : <div ref={selectionHeader} tabIndex={-1} className={`scroll-mt-32 outline-none empty:hidden ${activity ? "" : "order-1 lg:order-none"}`}>{header}</div>}
            {/* On /rezervacija the booking card is the page's booking panel: the header "Rezervuok" brings it into view and outlines it
                instead of reloading the page (ADR-0147). On a service page the panel around the flow carries the id. */}
            <div id={activity ? undefined : "rezervuoti"} tabIndex={activity ? undefined : -1}
              className={activity ? "space-y-5" : `order-2 min-w-0 scroll-mt-32 space-y-5 border border-line bg-foam p-4 outline-none sm:p-6 lg:order-none ${BOOKING_FLASH_CLASS}`}>
            {activity ? null : <ReservationTypeChips
              types={chipTypes}
              active={activeChip}
              disabled={busy}
              onChange={(type) => {
                if (busy) return;
                if (type !== activeChip) startFresh();
                setTypeChosen(true);
                if (type === "session" || type === "private") {
                  setSaunaMode(type);
                  setTab("pirtis");
                } else {
                  setTab(type);
                }
                // A far cabin or sauna date may have no availability loaded for the new type: start it from today.
                const offeredDays = type === "nakvyne" ? stayDays : type === "session" || type === "private" ? saunaDays : RESERVATION_DAYS;
                if (dateKey(date) >= addDays(today, offeredDays)) {
                  setDate(nextDays(today, 1)[0]);
                  setStayDatePhase("idle");
                }
                // Keep the address in step with the chip, so the header dropdown and a reload land on the same type.
                window.history.replaceState(null, "", reservationHref(type));
                setStep(0);
              }}
            />}
            {!typeChosen ? null : wake ? <WakeBookingChoices {...wakeBooking} payments={payments} /> : tab === "pirtis" ? <SaunaServiceBooking
              key={activity ? "service" : saunaMode}
              mode={activity ? undefined : saunaMode}
              initialMode={activity ? initialSaunaMode : undefined}
              initialVenueId={activity ? initialSaunaVenue : undefined}
              data={data.sauna}
              days={days}
              date={dayChosen ? date : null}
              plan={plans.pirtis}
              pick={picks.pirtis ?? defaultPick("pirtis", data)}
              people={people}
              busy={busy}
              sessionId={sessionId}
              onDate={(next) => {
                if (busy) return;
                setDayChosen(true);
                if (dateKey(next) !== day) removeActivity("pirtis");
                selectDate(next);
              }}
              onPick={(pirtis, count) => {
                editPicks((current) => ({ ...current, pirtis }));
                if (count !== undefined) editPeople(count);
              }}
              onPeople={editPeople}
              onRemove={() => removeActivity("pirtis")}
              reopenRef={reopenChoice}
              onReserve={() => {
                if (selectionReady) next();
                else (inline ? inlinePlan.current : selectionHeader.current)?.focus();
              }}
            /> : tab === "keturraciai" && !activity ? (
              // The same CIONGO package panel as /keturraciu-nuoma (owner): a package inquiry, apart from the day plan.
              <CiongoPackageProvider>
                <CiongoPackageBooking data={data} summaryTarget={ciongoSummary} />
              </CiongoPackageProvider>
            ) : tab === "keturraciai" ? <QuadServiceBooking
              data={data.quads}
              days={days}
              date={dayChosen ? date : null}
              pick={tourPick}
              busyHours={planHours(plans.pirtis)}
              busy={busy}
              inlineDates={!activity}
              pricesHref={inline ? "#kainos" : undefined}
              onDate={(next) => {
                if (busy) return;
                setDayChosen(true);
                selectDate(next);
              }}
              onPick={(next) => {
                if (busy) return;
                setStep(0);
                setTourPick(next);
                if (next) setPicks((current) => {
                  const rest = { ...current };
                  delete rest.keturraciai;
                  return rest;
                });
              }}
            /> : (
              // Cabins book the same way here as on /nakvyne: the type first, then the dates (ADR-0147).
              <StayServiceBooking
              data={data.cabin}
              days={days}
              date={date}
              end={stayEnd}
              phase={stayDatePhase}
              plan={plans.nakvyne}
              busy={busy}
              onDate={selectStayDate}
              onPick={(nakvyne) => editPicks((current) => ({ ...current, nakvyne }))}
              onClear={() => removeActivity("nakvyne")}
            />
            )}
            </div>
          </div>
          {!typeChosen ? (
            // Nothing chosen yet: a neutral panel (no activity's terms or contact) that says what to do first.
            <BookingPanel title="Rezervuoti" photos={photos} photoLabel="Vanduo Marse nuotraukos" showOnMobile className={panelOrder}>
              <p className="text-xs text-copy">{emptyHint}</p>
              <ServiceBookingHelp contact={MAIN_CONTACT} />
            </BookingPanel>
          ) : wake ? (
            <BookingPanel title={wakeBooking.type === "lesson" ? "Registracija" : "Pirkti"} label={wakeBooking.type === "lesson" ? "Registracija į treniruotę" : "WAKE pirkimas"} photos={SERVICE_GALLERY.wake} photoLabel="WAKE nuotraukos" showOnMobile className={panelOrder}>
              <WakeBookingSummary product={wakeBooking.product} lessons={wakeBooking.type === "lesson"} contact={ACADEMY_CONTACT} />
            </BookingPanel>
          ) : ciongo ? (
            <BookingPanel title="Rezervuoti" label="CIONGO paketo užklausa" photos={photos} photoLabel="CIONGO keturračių nuotraukos" showOnMobile className={panelOrder}>
              <div ref={setCiongoSummary} />
            </BookingPanel>
          ) : (
            <PlanPanel ref={inline ? inlinePlan : undefined} activity={tab} photos={photos} inline={inline} continueAction={continueAction} emptyHint={inline ? undefined : emptyHint} className={panelOrder} {...planDetails} />
          )}
        </div>
      </Root>
      <ReservationAccountDialog
        open={step === LAST}
        onClose={() => { if (!busy) setStep(0); }}
        onBack={() => {
          if (busy) return;
          setStep(0);
          // Other activities are chosen on the page itself, so closing is enough for them.
          if (tab === "pirtis" && !wake) reopenChoice.current?.();
        }}
        onReturnToPlan={() => (inline ? inlinePlan.current : selectionHeader.current)?.focus({ preventScroll: true })}
        customer={customer}
        onCustomer={setCustomer}
        lines={lines}
        total={total}
        discount={discount}
        discountAmount={discountAmount}
        coupon={coupon}
        couponAmount={couponAmount}
        onCoupon={(next) => {
          form.clearErrors("discountCode");
          setCoupon(next);
        }}
        points={points}
        usePoints={usePoints}
        onUsePoints={setUsePoints}
        onDiscount={(next) => {
          form.clearErrors("discountCode");
          setDiscount(next);
        }}
        checkingCode={checkingCode}
        onCheckingCode={onCheckingCode}
        payments={payments}
        ready={ready}
        busy={busy}
        redirecting={redirecting}
        onSubmit={onSubmit}
      />
    </FormProvider>
  );
}
