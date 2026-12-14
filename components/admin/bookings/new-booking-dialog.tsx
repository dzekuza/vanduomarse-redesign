"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useAdmin } from "../admin-store";
import { FormField } from "../form-field";
import { BookingChooser } from "./booking-chooser";
import { BookingCustomerFields } from "./booking-customer-fields";
import { BookingExtrasFields } from "./booking-extras-fields";
import { BookingPaymentFields } from "./booking-payment-fields";
import { isPaymentFailure, paymentFormDefaults, paymentInput, reportCreated } from "./payment-form";
import { DiscountCodeField } from "./discount-code-field";
import { NewRentalDialog } from "../quads/new-rental-dialog";
import { NewTourDialog } from "../quads/new-tour-dialog";
import { NewSpaceBookingDialog } from "../spaces/new-space-booking-dialog";
import { BookingWhenFields } from "./booking-when-fields";
import { SaunaGroupLines } from "./sauna-group-lines";
import { newBookingSchema, type NewBookingValues } from "./new-booking-schema";
import { bookingOptionsOn } from "@/lib/admin/booking-options";
import { formatDay, formatEur } from "@/lib/admin/format";
import { bookedHours, freeHoursToClose, freeStartHours, fullStayNights, pickableLengths, saunaAvailability } from "@/lib/admin/occupancy";
import { commonOptions, groupProblem, groupTotals, quoteSaunaGroup } from "@/lib/admin/sauna-group-booking";
import { hasPermission } from "@/lib/admin/permissions";
import { pickStayType, stayPrice, stayTiersLabel } from "@/lib/cabin";
import { discountCovers, discountFor, type CheckedDiscount, type DiscountService } from "@/lib/discount-codes";
import { DEFAULT_SAUNA_RATES, dateKey } from "@/lib/sauna";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface NewBookingDialogProps {
  onOpenChange: (open: boolean) => void;
  /** Called with the new booking's id so the list can open it. */
  onCreated: (id: string) => void;
  /** Prefills the form, e.g. when opened from a free cell on the Užimtumas grid or an event's sheet. A sauna, start time or event skips the first step; a date alone does not. */
  initial?: { saunaId?: string; date?: string; startHour?: number; eventId?: string };
}

/**
 * Staff-entered booking (phone or walk-in). Step 1 lists what can be booked on the date (events and sessions with places
 * left, cabins and camper pitches, private saunas); nothing is preselected. Step 2 is the form for what was chosen:
 * a private sauna slot, a stay, or tickets for an event or session.
 */
export function NewBookingDialog({ onOpenChange, onCreated, initial }: NewBookingDialogProps) {
  const { me, bookings, blocks, externalBlocks, saunas, events, programs, upsells: catalogue, stayTypes, quadTypes, quadTourRoutes, createBooking, createSaunaBookings, createEventTicket } = useAdmin();
  const initialEvent = initial?.eventId ? events.find((e) => e.id === initial.eventId) : undefined;
  const [extras, setExtras] = useState<Record<string, number>>({});
  const [discount, setDiscount] = useState<CheckedDiscount | null>(null);
  const [discountPending, setDiscountPending] = useState(false);
  const [quad, setQuad] = useState<{ kind: "rental" } | { kind: "tour"; routeId: string } | null>(null);
  const [spacesOpen, setSpacesOpen] = useState(false);
  const [step, setStep] = useState<"choose" | "form">(initial?.startHour != null || initial?.saunaId || initialEvent ? "form" : "choose");
  const { register, control, handleSubmit, setValue, setError, formState } = useForm<NewBookingValues>({
    resolver: zodResolver(newBookingSchema),
    defaultValues: {
      kind: initialEvent ? "renginys" : "pirtis",
      saunaIds: [initial?.saunaId ?? (saunas.find((s) => s.active) ?? saunas[0])?.id].filter((id): id is string => !!id),
      stayTypeId: "",
      eventId: initialEvent?.id ?? "",
      date: initialEvent ? initialEvent.date : (initial?.date ?? dateKey(new Date())),
      startHour: initial?.startHour != null ? String(initial.startHour) : "",
      hours: "",
      nights: "1",
      guests: "2",
      name: "",
      phone: "",
      email: "",
      source: "telefonu",
      ...paymentFormDefaults,
      priceOverride: "",
      discountCode: "",
      note: "",
    },
  });
  const [kind, saunaIds, date, startHour, hours, nights, guests, priceOverride, discountCode, stayTypeId, eventId, paid] = useWatch({
    control,
    name: ["kind", "saunaIds", "date", "startHour", "hours", "nights", "guests", "priceOverride", "discountCode", "stayTypeId", "eventId", "paid"],
  });
  const unpaid = paid === "nesumoketa";
  const err = formState.errors;
  const party = Number(guests) || 0;
  const sauna = kind === "pirtis";
  const ticket = kind === "renginys";
  const stayKind = kind === "namelis" || kind === "kemperis" ? kind : null;
  // The ticked saunas in display order; several = one booking each at the same time (ADR-0151).
  const chosenSaunas = saunas.filter((s) => saunaIds.includes(s.id));
  const chosen = chosenSaunas[0];
  const group = sauna && chosenSaunas.length > 1;
  const saunaChoices = saunas.filter((s) => s.active || saunaIds.includes(s.id));
  const chosenEvent = ticket ? events.find((e) => e.id === eventId) : undefined;
  const saunaRates = chosen?.rates ?? DEFAULT_SAUNA_RATES;
  // Extras any ticked sauna offers; each is charged once, on the first sauna that offers it.
  const upsells = catalogue.filter((u) => chosenSaunas.some((s) => s.upsellIds.includes(u.id)));
  // Each sauna's bookings and closed hours, with the hours its public sessions keep it closed.
  const availability = (id: string) => saunaAvailability({ bookings, blocks, events, programs, saunas }, id, date ? [date] : undefined);
  const options = useMemo(() => {
    const all = bookingOptionsOn(date, { events, programs, bookings, blocks, saunas, stayTypes, externalBlocks });
    // Without Renginiai, only the guided quad tours (category keturratis) can be sold here, as the tickets policy allows.
    return hasPermission(me, "renginiai") ? all : { ...all, events: all.events.filter(({ event }) => event.category === "keturratis") };
  }, [date, events, programs, bookings, blocks, saunas, stayTypes, externalBlocks, me]);

  const freeStartsBySauna = Object.fromEntries(
    saunaChoices.map((s) => {
      const a = availability(s.id);
      return [s.id, date ? freeStartHours(a.bookings, a.blocks, s.rates, date).length : 0];
    }),
  );
  // A start and length must be free in every ticked sauna.
  const starts = sauna && chosen && date ? commonOptions(chosenSaunas.map((s) => { const a = availability(s.id); return freeStartHours(a.bookings, a.blocks, s.rates, date); })) : [];
  const lengths = sauna && chosen && startHour
    ? commonOptions(chosenSaunas.map((s) => { const a = availability(s.id); return pickableLengths(a.bookings, a.blocks, s.rates, date, Number(startHour)); }))
    : [];
  /** What the picked length books: "Visa diena" runs from the start to closing. */
  const sessionHours = hours ? bookedHours(saunaRates, Number(startHour), Number(hours)) : 0;
  // A stay uses the type staff picked in step 1; without one, the smallest active type that fits the party (the server picks the same).
  const stayType = stayKind ? (stayTypes.find((t) => t.id === stayTypeId && t.kind === stayKind && t.active) ?? pickStayType(stayTypes, stayKind, party)) : undefined;
  const placesLeft = chosenEvent && chosenEvent.capacity !== null ? Math.max(0, chosenEvent.capacity - chosenEvent.sold - chosenEvent.held) : null;
  const maxGuests = sauna
    ? chosenSaunas.reduce((sum, s) => sum + s.rates.maxParty, 0) || saunaRates.maxParty
    : ticket
      ? (placesLeft ?? 500)
      : (stayType?.maxGuests ?? Math.max(0, ...stayTypes.filter((t) => t.kind === kind && t.active).map((t) => t.maxGuests)));

  const extrasCtx = { partySize: party, hours: sessionHours };
  // Each sauna priced with its own rates (one sauna: the same as before).
  const quote = sauna && chosenSaunas.length && hours && startHour
    ? quoteSaunaGroup(chosenSaunas, { date, startHour: Number(startHour), length: Number(hours), party, extras, upsells: catalogue })
    : null;
  const computed = ticket
    ? (chosenEvent?.price ?? 0) * party
    : sauna
      ? (quote?.subtotal ?? 0)
      : stayType ? stayPrice(stayType, Number(nights) || 0, 1, date || undefined) : 0;
  const baseTotal = priceOverride ? Number(priceOverride) : computed;
  // Event tickets and private sauna hires both count as "pirtis" for a code's services, like the public RPCs treat them.
  const discountService: DiscountService = stayKind ? "nakvyne" : "pirtis";
  const discountAmount = discount && discountCovers(discount, discountService) ? discountFor(discount, discountService, baseTotal) : 0;
  const total = Math.max(0, baseTotal - discountAmount);

  const resetSlot = () => {
    setValue("startHour", "");
    setValue("hours", "");
  };

  /** What step 2 is about, with the way back to step 1. */
  const summary = ticket
    ? { title: chosenEvent?.title ?? "Renginys", detail: chosenEvent ? `${formatDay(chosenEvent.date)} · ${chosenEvent.time} · ${chosenEvent.place}` : "" }
    : sauna
      ? { title: chosenSaunas.map((s) => s.name).join(" + ") || "Pirtis", detail: group ? `Privačios pirtys · ${chosenSaunas.length} rezervacijos` : "Privati pirtis" }
      : { title: stayType?.label ?? "Apgyvendinimas", detail: stayType ? `Iki ${stayType.maxGuests} žm. · ${stayTiersLabel(stayType)} / naktį` : "" };

  const submit = handleSubmit(async (v) => {
    if (party > maxGuests) return setError("guests", { message: ticket ? `Liko vietų: ${maxGuests}` : `Daugiausia ${maxGuests} žm.` });
    if (ticket) {
      if (!chosenEvent) return setError("eventId", { message: "Pasirinkite renginį." });
      const created = await createEventTicket({
        eventId: chosenEvent.id,
        customer: { name: v.name, phone: v.phone, email: v.email },
        people: party,
        status: "patvirtinta",
        source: v.source,
        payment: paymentInput(v),
        price: v.priceOverride ? Number(v.priceOverride) : undefined,
        discountCode: v.discountCode,
      });
      if ("error" in created) {
        if (isPaymentFailure(created.error)) return;
        if (created.error.code === "discount_code") {
          setDiscount(null);
          return setError("discountCode", { message: created.error.message });
        }
        return setError(created.error.code === "email_required" ? "email" : "guests", { message: created.error.message });
      }
      reportCreated(created.data.ticket.reference, created.data);
      return onOpenChange(false);
    }
    if (sauna) {
      const problem = groupProblem(chosenSaunas, { startHour: Number(v.startHour), length: Number(v.hours), party });
      if (problem) return setError(party < chosenSaunas.length || party > maxGuests ? "guests" : "saunaIds", { message: problem });
      // Every ticked sauna must be free for the whole time (bookings, closed hours, sessions).
      const taken = chosenSaunas.find((s) => {
        const a = availability(s.id);
        return freeHoursToClose(a.bookings, a.blocks, s.rates, v.date, Number(v.startHour)) < bookedHours(s.rates, Number(v.startHour), Number(v.hours));
      });
      if (taken) return setError("startHour", { message: `„${taken.name}“ šiuo laiku užimta – pasirinkite kitą laiką.` });
    }
    if (group) {
      const made = await createSaunaBookings({
        saunaIds: chosenSaunas.map((s) => s.id),
        date: v.date,
        startHour: Number(v.startHour),
        length: Number(v.hours),
        guests: party,
        customer: { name: v.name, phone: v.phone, email: v.email },
        extras,
        priceOverride: v.priceOverride ? Number(v.priceOverride) : undefined,
        status: "patvirtinta",
        source: v.source,
        note: v.note,
        payment: paymentInput(v),
        discountCode: v.discountCode,
      });
      if ("error" in made) {
        if (isPaymentFailure(made.error)) return;
        if (made.error.code === "discount_code") {
          setDiscount(null);
          return setError("discountCode", { message: made.error.message });
        }
        if (made.error.code === "email_required") return setError("email", { message: made.error.message });
        return setError("startHour", { message: made.error.message });
      }
      reportCreated(made.data.bookings.map((b) => b.reference).join(", "), made.data);
      onOpenChange(false);
      return onCreated(made.data.bookings[0].id);
    }
    if (!sauna) {
      if (!stayType) return setError("kind", { message: "Šio tipo nakvynės nėra, pridėkite ją skiltyje Namukai." });
      const full = fullStayNights(bookings, v.date, Number(v.nights), stayType, externalBlocks);
      if (full.length) return setError("nights", { message: `„${stayType.label}“ užimti: ${full.join(", ")}` });
    }
    const result = await createBooking({
      kind: v.kind === "pirtis" ? "pirtis" : v.kind === "kemperis" ? "kemperis" : "namelis",
      ...(sauna ? { saunaId: chosen?.id } : { stayTypeId: stayType?.id }),
      customer: { name: v.name, phone: v.phone, email: v.email },
      date: v.date,
      ...(sauna ? { startHour: Number(v.startHour), hours: bookedHours(saunaRates, Number(v.startHour), Number(v.hours)) } : { nights: Number(v.nights) }),
      guests: party,
      extras: sauna ? extras : {},
      total,
      status: "patvirtinta",
      source: v.source,
      note: v.note,
      payment: paymentInput(v),
      discountCode: v.discountCode,
      discountAmount,
    });
    // The database has the final say on conflicts (another booking may have landed meanwhile).
    if ("error" in result) {
      if (isPaymentFailure(result.error)) return;
      if (result.error.code === "discount_code") {
        setDiscount(null);
        return setError("discountCode", { message: result.error.message });
      }
      if (result.error.code === "email_required") return setError("email", { message: result.error.message });
      return setError(sauna ? "startHour" : "nights", { message: result.error.message });
    }
    reportCreated(result.data.booking.reference, result.data);
    onOpenChange(false);
    onCreated(result.data.booking.id);
  });

  const choose = (patch: { kind: NewBookingValues["kind"]; saunaId?: string; stayTypeId?: string; eventId?: string; date?: string }) => {
    setValue("kind", patch.kind);
    setValue("stayTypeId", patch.stayTypeId ?? "");
    setValue("eventId", patch.eventId ?? "");
    if (patch.saunaId) setValue("saunaIds", [patch.saunaId]);
    if (patch.date) setValue("date", patch.date);
    resetSlot();
    setExtras({});
    setValue("discountCode", "");
    setDiscount(null);
    setStep("form");
  };

  // Quads have their own forms (fleet, hours, riders; or a tour with its route, gear and minimum quads); they open on the chosen date.
  if (spacesOpen) return <NewSpaceBookingDialog date={date} onOpenChange={onOpenChange} />;
  if (quad?.kind === "rental") return <NewRentalDialog date={date} onOpenChange={onOpenChange} />;
  if (quad?.kind === "tour") return <NewTourDialog date={date} routeId={quad.routeId} onOpenChange={onOpenChange} />;

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-x-hidden overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nauja rezervacija</DialogTitle>
          <DialogDescription>{step === "choose" ? "Pasirinkite datą ir ką rezervuoti. Rodoma, kas tą dieną laisva." : "Kai klientas skambina ar atvyksta. Rodomi tik laisvi laikai."}</DialogDescription>
        </DialogHeader>

        {step === "choose" ? (
          <BookingChooser
            date={date}
            onDateChange={(d) => setValue("date", d)}
            options={options}
            canTickets={hasPermission(me, "renginiai") || hasPermission(me, "keturraciai")}
            quads={hasPermission(me, "keturraciai") ? { routes: quadTourRoutes.filter((r) => r.active), types: quadTypes } : null}
            onPickTour={(route) => setQuad({ kind: "tour", routeId: route.id })}
            onPickRental={() => setQuad({ kind: "rental" })}
            onPickSpaces={hasPermission(me, "rezervacijos") ? () => setSpacesOpen(true) : null}
            onPickEvent={(e) => choose({ kind: "renginys", eventId: e.id, date: e.date })}
            onPickSauna={(sa) => choose({ kind: "pirtis", saunaId: sa.id })}
            onPickStay={(t) => choose({ kind: t.kind, stayTypeId: t.id })}
          />
        ) : (
          <form id="new-booking" onSubmit={submit} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2 sm:col-span-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{summary.title}</p>
                <p className="truncate text-xs text-muted-foreground">{summary.detail}</p>
              </div>
              <Button type="button" variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => setStep("choose")}>
                Keisti
              </Button>
            </div>
            {err.kind?.message ? <p className="text-xs text-destructive sm:col-span-2">{err.kind.message}</p> : null}

            {ticket ? (
              <FormField id="nb-guests" label="Žmonių" error={err.guests?.message} hint={placesLeft === null ? "Be limito" : `Liko vietų: ${placesLeft}`} className="sm:col-span-2">
                <Input id="nb-guests" inputMode="numeric" aria-invalid={!!err.guests} {...register("guests")} />
              </FormField>
            ) : (
              <BookingWhenFields
                control={control}
                register={register}
                errors={err}
                kind={kind}
                saunaChoices={saunaChoices}
                freeStartsBySauna={freeStartsBySauna}
                starts={starts}
                lengths={lengths}
                maxGuests={maxGuests}
                onSaunaChange={() => {
                  resetSlot();
                  setExtras({});
                }}
                onDateChange={resetSlot}
                onStartChange={() => setValue("hours", "")}
              />
            )}

            {group && quote ? <SaunaGroupLines lines={quote.lines} totals={groupTotals(quote, { override: priceOverride ? Number(priceOverride) : undefined, discount: discountAmount })} /> : null}

            {sauna ? (
              <BookingExtrasFields
                upsells={upsells}
                quantities={extras}
                onChange={(id, q) => setExtras((e) => ({ ...e, [id]: q }))}
                {...extrasCtx}
              />
            ) : null}

            <BookingCustomerFields control={control} register={register} setValue={setValue} errors={err} showNote={!ticket} emailRequired={unpaid} />
            <FormField
              id="nb-price"
              label="Kita kaina, €"
              error={err.priceOverride?.message}
              hint={`Apskaičiuota: ${formatEur(computed)}. Palikite tuščią.`}
              className="sm:col-span-2"
            >
              <Input id="nb-price" inputMode="decimal" placeholder={String(computed)} aria-invalid={!!err.priceOverride} {...register("priceOverride")} />
            </FormField>
            <DiscountCodeField
              id="nb-discount"
              value={discountCode}
              onChange={(v) => setValue("discountCode", v)}
              service={discountService}
              subtotal={baseTotal}
              error={err.discountCode?.message}
              onChecked={setDiscount}
              onPendingChange={setDiscountPending}
            />
            <BookingPaymentFields control={control} unpaid={unpaid} />
          </form>
        )}

        <DialogFooter className="flex-row flex-wrap items-center justify-between gap-3">
          {step === "form" ? (
            <div>
              {discountAmount > 0 ? <p className="text-xs text-muted-foreground">Nuolaida: -{formatEur(discountAmount)}</p> : null}
              <p className="font-display text-total font-bold">{formatEur(total)}</p>
            </div>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
              Atšaukti
            </Button>
            {step === "form" ? (
              <Button type="submit" form="new-booking" className="min-h-11" disabled={formState.isSubmitting || discountPending}>
                {formState.isSubmitting ? "Kuriama…" : discountPending ? "Tikrinamas kodas…" : "Sukurti"}
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
