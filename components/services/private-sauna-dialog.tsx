"use client";

import { useId, useState } from "react";
import { ArrowButton } from "@/components/booking/arrow-button";
import { BookingPrice } from "@/components/booking/booking-price";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { DialogPhotoClose } from "@/components/reservation/dialog-photo-close";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatEuro } from "@/lib/coupons";
import type { SaunaPageData } from "@/lib/data/public-types";
import { hourlyStartHours } from "@/lib/reservation";
import { formatHour, hoursLabel, longDateLabel, guestSurcharge, pricesFor, saunaLastDay, sessionLengths, sessionPrice, startHours, type Sauna } from "@/lib/sauna";
import { parseDay } from "@/lib/admin/format";

/** What the visitor chose for a private hire: it becomes the plan's pick. */
export interface PrivateSaunaChoice {
  saunaId: string;
  startHour: number;
  hours: number;
  people: number;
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
 * The popup of a free day in "Privati pirtis" (owner, 2026-12-29): which sauna, when it starts and how long. No pirtininkas or extras are asked or priced here (owner, 2026-12-29: pirtininkai book the sauna themselves too, and
 * towels, slippers, whisks and drinks are bought on site). Group size is not asked either.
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
  const sliderId = useId();
  const sauna = saunas.find(({ id }) => id === saunaId) ?? saunas[0];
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
  const chosenHours = hours !== null && fitting.includes(hours) ? hours : (fitting[0] ?? null);
  const prices = pricesFor(sauna.rates, day);
  const total = chosenHours === null ? null : sessionPrice(chosenHours, people, sauna.rates, day);

  function pickSauna(id: string) {
    setSaunaId(id);
    setStartHour(null);
    setHours(null);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent showCloseButton={false} className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-xl">
        <DialogPhotoClose />
        <header className="shrink-0 space-y-2 p-6 pr-18">
          <DialogTitle className="font-display text-heading font-bold uppercase">Privati pirtis</DialogTitle>
          <DialogDescription className="text-copy">{longDateLabel(parseDay(day))} Pasirink pirtį, pradžią ir trukmę, o tada rezervuok.</DialogDescription>
        </header>
        <div className="min-h-0 space-y-6 overflow-y-auto p-6 pt-0">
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

          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={sliderId} className="text-sm font-bold">Žmonių</label>
              <output htmlFor={sliderId} className="text-sm font-bold tabular-nums">{people}</output>
            </div>
            <input id={sliderId} type="range" min={1} max={maxParty} step={1} value={people}
              aria-valuetext={`${people} žmonių`}
              onChange={(event) => setPeople(event.currentTarget.valueAsNumber)}
              className="block h-11 w-full accent-ink" />
            <p className="text-xs leading-relaxed text-copy">
              Kaina galioja iki {includedGuests} žm., kiekvienas papildomas +{formatEuro(extraGuestFee)}.
              {surcharge > 0 ? <> Priedas už {people - includedGuests} žm.: <span className="font-bold text-ink">+{formatEuro(surcharge)}</span>.</> : null}
            </p>
          </div>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-bold">Pradžia</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {allStarts.map((hour) => (
                <FilterChip key={hour} active={hour === start} disabled={!starts.includes(hour)} onClick={() => { setStartHour(hour); setHours(null); }}
                  className="min-w-0 justify-center px-1 font-bold tabular-nums disabled:text-copy/50 disabled:line-through">
                  {formatHour(hour)}
                </FilterChip>
              ))}
            </div>
            {starts.length === 0 ? <p role="status" className="text-xs text-copy">Šioje pirtyje šią dieną laisvų laikų nėra. Pasirink kitą pirtį.</p> : null}
          </fieldset>

          {start !== null ? (
            <fieldset className="space-y-3">
              <legend className="mb-3 text-sm font-bold">Trukmė</legend>
              <div className="grid grid-cols-3 gap-2">
                {lengths.map((length) => (
                  <FilterChip key={length} active={length === chosenHours} disabled={!fitting.includes(length)} onClick={() => setHours(length)} className="min-h-14 w-full min-w-0 flex-col justify-center gap-1 px-1 py-2 text-center leading-tight disabled:opacity-50">
                    <span className="font-bold">{hoursLabel(length)}</span>
                    <span className={length === chosenHours ? "text-dust/80" : "text-copy"}>{formatEuro((prices[length] ?? 0) + surcharge)}</span>
                  </FilterChip>
                ))}
              </div>
            </fieldset>
          ) : null}

          <p className="bg-foam/15 p-3 text-micro leading-relaxed text-copy">
            <span className="font-bold text-ink">Vietoje: </span>
            šaldytuvas su gaiviaisiais gėrimais (atsiskaitai nuskenavęs QR kodą); rankšluosčiai, šlepetės ir vantos parduodami pirtyje.
          </p>

          <div className="space-y-4 border-t border-line pt-4">
            {total !== null ? <BookingPrice amount={formatEuro(total)} note={`Visai pirčiai, ${people} žm.`} /> : null}
            <ArrowButton fullWidth type="button" disabled={start === null || chosenHours === null}
              onClick={() => { if (start !== null && chosenHours !== null) onConfirm({ saunaId: sauna.id, startHour: start, hours: chosenHours, people }); }}>
              Rezervuoti
            </ArrowButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
