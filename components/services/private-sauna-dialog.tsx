"use client";

import { useRef, useState, type RefObject } from "react";
import { ArrowButton } from "@/components/booking/arrow-button";
import { BookingPrice } from "@/components/booking/booking-price";
import { PriceWithQuantity } from "@/components/booking/price-with-quantity";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { DialogPhotoClose } from "@/components/reservation/dialog-photo-close";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatEuro } from "@/lib/coupons";
import type { SaunaPageData } from "@/lib/data/public-types";
import { hourlyStartHours } from "@/lib/reservation";
import { formatHour, hoursLabel, longDateLabel, guestSurcharge, pricesFor, saunaLastDay, sessionLengths, sessionPrice, startHours, type Sauna } from "@/lib/sauna";
import { parseDay } from "@/lib/admin/format";

/** The sauna whose stove is fed with wood, by `saunas.id`. */
const WOOD_FIRED_ID = "pirtis-marse";

/** What the visitor chose for a private hire: it becomes the plan's pick. */
export interface PrivateSaunaChoice {
  saunaId: string;
  startHour: number;
  hours: number;
  people: number;
  /** The pirtininkas who leads the visit, or null without one. */
  masterId: string | null;
}

/** Brings the next step to the top of the popup, once it is on the page (owner: one choice after another, visible on a phone). */
function showStep(step: RefObject<HTMLFieldSetElement | null>) {
  requestAnimationFrame(() => step.current?.scrollIntoView({ block: "start" }));
}

/** The saunas share one attendant and one changing room (migration `one_sauna_at_a_time`): a booking in the other sauna closes this one too. */
export function otherSaunasTaken(data: SaunaPageData, saunaId: string, day: string): number[] {
  return data.saunas.filter((s) => s.id !== saunaId && s.active).flatMap((s) => data.takenBySauna[s.id]?.[day] ?? []);
}

/** The saunas a private hire can be booked in: active, priced and bookable on `day`. */
export function bookableSaunas(data: SaunaPageData, day: string): Sauna[] {
  return data.saunas.filter((s) => s.active
    && Object.keys(s.rates.weekdayPrices).length + Object.keys(s.rates.weekendPrices).length > 0
    && day <= saunaLastDay(s, data.today));
}

/** Free starts of a sauna that day for a session of `hours`, counting the other sauna's bookings. */
export const freeStarts = (data: SaunaPageData, sauna: Sauna, day: string, hours = 0) =>
  hourlyStartHours(data, sauna, day, otherSaunasTaken(data, sauna.id, day), hours);

/**
 * The popup of a free day in "Privati pirtis" (owner, 2026-12-29): which sauna, when it starts, how long, and with or
 * without a pirtininkas (owner, 2026-12-30). The steps open one after another, none answered in advance, and each answer
 * scrolls to the next (owner, 2026-12-30). No extras are asked or priced here: towels, slippers, whisks and drinks are
 * bought on site.
 */
export function PrivateSaunaDialog({ open, onClose, data, day, initial, onConfirm }: {
  open: boolean;
  onClose: () => void;
  data: SaunaPageData;
  /** yyyy-mm-dd of the free day the visitor picked. */
  day: string;
  initial?: Partial<PrivateSaunaChoice>;
  onConfirm: (choice: PrivateSaunaChoice) => void;
}) {
  const saunas = bookableSaunas(data, day);
  const [saunaId, setSaunaId] = useState(initial?.saunaId ?? saunas[0]?.id ?? "");
  const [startHour, setStartHour] = useState<number | null>(initial?.startHour ?? null);
  const [hours, setHours] = useState<number | null>(initial?.hours ?? null);
  const [wantedPeople, setPeople] = useState<number | null>(initial?.people ?? null);
  const [wantsMaster, setWantsMaster] = useState<boolean | null>(initial?.hours === undefined ? null : Boolean(initial.masterId));
  const sauna = saunas.find(({ id }) => id === saunaId) ?? saunas[0];
  const startField = useRef<HTMLFieldSetElement>(null);
  const lengthsField = useRef<HTMLFieldSetElement>(null);
  const masterField = useRef<HTMLFieldSetElement>(null);
  if (!sauna) return null;

  const { includedGuests, extraGuestFee, maxParty } = sauna.rates;
  /** The group size: the price covers `includedGuests`, each guest above pays the sauna's extra-guest fee (set in /admin/pirtis). */
  const people = Math.min(wantedPeople ?? includedGuests, maxParty);
  const surcharge = guestSurcharge(people, sauna.rates);
  const lengths = sessionLengths(sauna.rates, day);
  const shortest = lengths[0] ?? 0;
  // Starts for the shortest length; once one is picked, only the lengths that still fit from it are offered.
  const starts = freeStarts(data, sauna, day, shortest);
  /** Every start of the day: the taken ones stay in the list but cannot be chosen (owner). */
  const allStarts = startHours(sauna.rates, shortest);
  const start = startHour !== null && starts.includes(startHour) ? startHour : null;
  const fitting = start === null ? [] : lengths.filter((length) => freeStarts(data, sauna, day, length).includes(start));
  // A pirtininkas has a shortest session: offered only where such a length still fits, and shorter ones are closed.
  const masters = data.masters.filter((m) => sessionLengths(sauna.rates, day, m.minHours).some((length) => fitting.includes(length)));
  // The visitor does not choose who (owner): the booking takes the first listed pirtininkas, and the team sends whoever is free.
  const master = wantsMaster ? masters.find(({ id }) => id === initial?.masterId) ?? masters[0] ?? null : null;
  /** What "Su pirtininku" offers, shown before it is picked too. */
  const offer = masters[0] ?? data.masters[0];
  const allowed = master ? fitting.filter((length) => length >= master.minHours) : fitting;
  const chosenHours = hours !== null && allowed.includes(hours) ? hours : null;
  /** "Be" or "Su pirtininku" still has to be answered. */
  const masterMissing = Boolean(offer) && wantsMaster !== false && master === null;
  const prices = pricesFor(sauna.rates, day);
  const total = chosenHours === null ? null : sessionPrice(chosenHours, people, sauna.rates, day) + (master?.price ?? 0);

  function pickSauna(id: string) {
    setSaunaId(id);
    setStartHour(null);
    setHours(null);
    showStep(startField);
  }

  function pickMaster(wanted: boolean) {
    setWantsMaster(wanted);
    // The programme has a shortest length: a shorter pick moves up to it.
    const longEnough = masters[0];
    if (wanted && longEnough && chosenHours !== null && chosenHours < longEnough.minHours) {
      setHours(fitting.find((length) => length >= longEnough.minHours) ?? null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent showCloseButton={false} className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-xl">
        <DialogPhotoClose />
        <header className="shrink-0 space-y-2 p-6 pr-18">
          <DialogTitle className="font-display text-heading font-bold uppercase">Privati pirtis</DialogTitle>
          <DialogDescription className="text-copy first-letter:uppercase">{longDateLabel(parseDay(day))}</DialogDescription>
        </header>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 pt-0 motion-safe:scroll-smooth">
          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-bold">Pirtis</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {saunas.map(({ id, name, rates }) => (
                <FilterChip key={id} active={id === sauna.id} onClick={() => pickSauna(id)} className={`w-full ${BOOKING_CHOICE_CLASS}`}>
                  <span className="font-bold">{name}</span>
                  <span className={id === sauna.id ? "text-dust/80" : "text-copy"}>Iki {rates.maxParty} žmonių</span>
                </FilterChip>
              ))}
            </div>
          </fieldset>

          <fieldset ref={startField} className="space-y-3">
            <legend className="mb-3 text-sm font-bold">Pradžia</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {allStarts.map((hour) => (
                <FilterChip key={hour} active={hour === start} disabled={!starts.includes(hour)} onClick={() => {
                  setStartHour(hour);
                  setHours(null);
                  showStep(lengthsField);
                }}
                  className="min-w-0 justify-center px-1 font-bold tabular-nums disabled:text-copy/50 disabled:line-through">
                  {formatHour(hour)}
                </FilterChip>
              ))}
            </div>
            {starts.length === 0 ? <p role="status" className="text-xs text-copy">Šioje pirtyje šią dieną laisvų laikų nėra. Pasirink kitą pirtį.</p> : null}
          </fieldset>

          {start !== null ? (
            <fieldset ref={lengthsField} className="space-y-3">
              <legend className="mb-3 text-sm font-bold">Trukmė</legend>
              <div className="grid grid-cols-3 gap-2">
                {lengths.map((length) => (
                  <FilterChip key={length} active={length === chosenHours} disabled={!allowed.includes(length)} onClick={() => { setHours(length); showStep(masterField); }} className="min-h-14 w-full min-w-0 flex-col justify-center gap-1 px-1 py-2 text-center leading-tight disabled:opacity-50">
                    <span className="font-bold">{hoursLabel(length)}</span>
                    <span className={length === chosenHours ? "text-dust/80" : "text-copy"}>{formatEuro((prices[length] ?? 0) + surcharge + (master?.price ?? 0))}</span>
                  </FilterChip>
                ))}
              </div>
            </fieldset>
          ) : null}

          {chosenHours !== null && offer ? (
            <fieldset ref={masterField} className="space-y-3">
              <legend className="mb-3 text-sm font-bold">Pirtininkas</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <FilterChip active={wantsMaster === false} onClick={() => pickMaster(false)} className={`w-full ${BOOKING_CHOICE_CLASS}`}>
                  <span className="font-bold">Be pirtininko</span>
                  <span className={wantsMaster === false ? "text-dust/80" : "text-copy"}>{sauna.id === WOOD_FIRED_ID ? "Pečių reikia prižiūrėti patiems" : "Pirtimi naudositės savarankiškai"}</span>
                </FilterChip>
                <FilterChip active={master !== null} disabled={masters.length === 0} onClick={() => pickMaster(true)} className={`w-full disabled:opacity-50 ${BOOKING_CHOICE_CLASS}`}>
                  <span className="font-bold">Su pirtininku</span>
                  <span className={master !== null ? "text-dust/80" : "text-copy"}>{hoursLabel(offer.minHours)} programa, +{formatEuro(offer.price)}</span>
                </FilterChip>
              </div>
              {masters.length === 0 ? <p className="text-xs text-copy">Su pirtininku mažiausiai {hoursLabel(offer.minHours)}: pasirink kitą pradžios laiką.</p> : null}
            </fieldset>
          ) : null}

          <p className="text-micro text-copy">
            <span className="font-bold text-ink">Vietoje: </span>
            šaldytuvas su gaiviaisiais gėrimais (atsiskaitai nuskenavęs QR kodą); rankšluosčiai, šlepetės ir vantos parduodami pirtyje.
          </p>
        </div>
        {/* The people, the total and the button stay in view, as in the session popup (owner). */}
        <footer className="shrink-0 space-y-5 border-t border-line bg-popover p-5 sm:p-6">
          {chosenHours !== null && total !== null ? (
            <PriceWithQuantity label="Asmenų skaičius" value={people} onChange={setPeople} min={1} max={maxParty} editable updateOnInput price={<BookingPrice amount={formatEuro(total)} />}
              note={surcharge > 0
                ? `Iki ${includedGuests} žm. + už ${people - includedGuests} papild.: +${formatEuro(surcharge)}`
                : `Iki ${includedGuests} žm., kiekvienas kitas +${formatEuro(extraGuestFee)}`} />
          ) : null}
          <ArrowButton fullWidth type="button" disabled={start === null || chosenHours === null || masterMissing}
            onClick={() => { if (start !== null && chosenHours !== null && !masterMissing) onConfirm({ saunaId: sauna.id, startHour: start, hours: chosenHours, people, masterId: master?.id ?? null }); }}>
            Rezervuoti
          </ArrowButton>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
