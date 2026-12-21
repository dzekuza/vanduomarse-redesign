"use client";

import { SquaresFourIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { BedNotice } from "@/components/booking/bed-notice";
import { ChoiceStep } from "@/components/booking/choice-step";
import { PetOption } from "@/components/booking/pet-option";
import { CompactStepper } from "@/components/booking/stepper";
import { FilterChip } from "@/components/events/filter-chip";
import type { CabinPageData } from "@/lib/data/public-types";
import { freeStayUnits, MAX_STAY_NIGHTS, MAX_STAY_UNITS, stayPetFee, stayPrice, stayRateLabel } from "@/lib/cabin";
import { formatEuro } from "@/lib/coupons";
import type { StayPick, StayPlan } from "@/lib/reservation";
import { dateKey, dateLineLabel, nextDays } from "@/lib/sauna";
import { BookingDatePicker } from "./booking-date-picker";
import { StayCalendarKey, StayDayIndicator } from "./stay-day-indicator";
import { stayAvailabilityDetails } from "./stay-day-details";
import type { StayDatePhase } from "./when-step";

interface StayServiceBookingProps {
  data: CabinPageData;
  days: Date[];
  date: Date;
  end: Date | null;
  phase: StayDatePhase;
  plan: StayPlan | null | undefined;
  busy: boolean;
  onDate: (date: Date) => void;
  onPick: (pick: StayPick) => void;
  onClear: () => void;
}

/** A stay type's name for a narrow tile: "asmenims" / "asmenys" become "asm." (the full name is in the summary). */
const tileLabel = (label: string) => label.replace(/\basmen(?:ims|ys)\b/giu, "asm.");

/** One of the two date boxes above the cabin calendar; the one being picked has a dark frame. */
function StaySlot({ label, value, active }: { label: string; value: string | null; active: boolean }) {
  return (
    <div className={`border px-3 py-2 ${active ? "border-ink" : "border-line"}`}>
      <p className="text-micro text-copy uppercase">{label}</p>
      <p className={`text-xs font-bold ${value ? "text-ink" : active ? "text-rust-ink" : "text-copy"}`}>{value ?? (active ? "Pasirink kalendoriuje" : "-")}</p>
    </div>
  );
}

export function StayServiceBooking({ data, days, date, end, phase, plan, busy, onDate, onPick, onClear }: StayServiceBookingProps) {
  // The first type comes chosen, so the calendar with free cabins shows as soon as the page opens (owner).
  const [typeId, setTypeId] = useState<string | undefined>(() => plan?.typeId ?? data.stayTypes[0]?.id);
  const type = data.stayTypes.find(({ id }) => id === typeId);
  const arrival = phase === "idle" ? null : date;
  const stayDates = nextDays(dateKey(date), MAX_STAY_NIGHTS + 1);
  const selectingEnd = phase === "selectingEnd";

  function selectType(nextId: string) {
    if (busy || nextId === typeId) return;
    setTypeId(nextId);
    const nextType = data.stayTypes.find(({ id }) => id === nextId);
    if (plan && nextType) {
      const free = freeStayUnits(data.availability, date, plan.nights, nextType);
      onPick({ typeId: nextId, pet: plan.pet, nights: plan.nights, units: Math.max(1, Math.min(plan.units, free)) });
    }
  }

  if (data.stayTypes.length === 0) {
    return <p className="text-sm text-copy">Šiuo metu nakvynės internetu rezervuoti negalima.</p>;
  }

  return (
    <>
      {/* One step at a time: the dates appear once a type is picked. */}
      <ChoiceStep
        disabled={busy}
        legend={<><SquaresFourIcon size={18} aria-hidden /> Tipas</>}
        // Three in a row (owner), with "asmenims" shortened to "asm." so no word is cut; they stack only in a panel under 288 px
        // (the 1024–1160 px desktop panel and phones under ~370 px), where three whole names can't fit.
        gridClassName="grid grid-cols-1 gap-2 @2xs:grid-cols-3"
        items={data.stayTypes.map((type) => ({
          key: type.id,
          node: (
            <FilterChip active={type.id === typeId} onClick={() => selectType(type.id)} className="h-full w-full min-w-0 flex-col items-start justify-start gap-1 px-2 py-2 text-left leading-tight">
              <span className="font-bold wrap-anywhere">{tileLabel(type.label)}</span>
              <span>{stayRateLabel(type)}</span>
            </FilterChip>
          ),
        }))}
      />
      {/* The bed note matters only for a cabin, so it appears once one is chosen. */}
      {type?.kind === "namelis" ? <BedNotice /> : null}
      {/* The same always-open month calendar as the sauna and quads (no "Juosta / Kalendorius" switch). */}
      {type ? <BookingDatePicker
        wide={false}
        calendarOnly
        days={days}
        selected={arrival}
        range={{ end, selectingEnd, lastEnd: stayDates[MAX_STAY_NIGHTS] }}
        disabled={busy}
        onSelect={(next) => {
          if (!type || busy) return;
          if (!selectingEnd || next <= date) {
            const free = freeStayUnits(data.availability, next, 1, type);
            if (free < 1) return;
            onPick({ typeId: type.id, pet: plan?.pet, nights: 1, units: Math.min(plan?.units ?? 1, free) });
          }
          onDate(next);
        }}
        dayDetails={type ? (candidate) => {
          const departure = selectingEnd && candidate > date;
          const nights = departure ? stayDates.findIndex((day) => dateKey(day) === dateKey(candidate)) : 1;
          if (nights < 1) return undefined;
          const free = freeStayUnits(data.availability, departure ? date : candidate, nights, type);
          const available = free >= (departure ? plan?.units ?? 1 : 1);
          // A house with the free count, like the sauna sessions (owner). "Pilna" follows what can actually be booked: a departure
          // needs the chosen count for every night.
          return {
            label: stayAvailabilityDetails(type.label, free, type.units ?? undefined).label,
            available,
            disabled: !available,
            // The whole stay up to this departure, priced as the booking will be (`stayPrice` mirrors `private.stay_price()`).
            previewLabel: departure && available ? formatEuro(stayPrice(type, nights, plan?.units ?? 1, dateKey(date)) + stayPetFee(type, plan?.pet)) : undefined,
            // The arrival and the chosen departure are dark cells: their count switches to the on-ink colours.
            indicator: <StayDayIndicator free={available ? free : 0} total={type.units ?? undefined} kind={type.kind}
              onInk={phase !== "idle" && (dateKey(candidate) === dateKey(date) || (!selectingEnd && end !== null && dateKey(candidate) === dateKey(end)))} />,
          };
        } : undefined}
        intro={(
          // Which date is being picked, and what is chosen so far (owner: "neaiškus pasirinkimas nuo iki").
          <div className="grid grid-cols-2 gap-2">
            <StaySlot label="Atvykimas" value={arrival ? dateLineLabel(arrival) : null} active={phase === "idle"} />
            <StaySlot label="Išvykimas" value={!selectingEnd && end ? dateLineLabel(end) : null} active={selectingEnd} />
          </div>
        )}
        footer={(
          <>
            {/* Nothing to explain for a type without a unit count: its days just say "Laisva". */}
            {type.units ? <StayCalendarKey kind={type.kind} /> : null}
            {selectingEnd ? (
              <div className="space-y-1 text-xs text-copy">
                <p>Pasirink išvykimo datą. Galima iki {MAX_STAY_NIGHTS} naktų.</p>
                <button type="button" onClick={onClear} className="min-h-11 text-left font-bold underline underline-offset-4">Keisti atvykimo datą</button>
              </div>
            ) : null}
          </>
        )}
      /> : null}
      {/* How many of the type: asked here, in the form, now that the summary only lists the booking (ADR-0147). */}
      {plan && type && plan.typeId === type.id ? (
        <CompactStepper
          label={type.kind === "namelis" ? "Namelių" : "Aikštelių"}
          value={plan.units}
          min={1}
          max={Math.max(1, Math.min(MAX_STAY_UNITS, plan.free(type)))}
          onChange={(units) => onPick({ typeId: type.id, pet: plan.pet, nights: plan.nights, units })}
          editable
        />
      ) : null}
      {plan && type && plan.typeId === type.id && type.petFee > 0 ? (
        <PetOption fee={type.petFee} checked={!!plan.pet} onChange={(pet) => onPick({ typeId: type.id, pet, nights: plan.nights, units: plan.units })} />
      ) : null}
      {plan && !plan.ok ? (
        <p role="status" className="text-xs text-rust-ink">Šioms datoms vietų nepakanka. Pasirink kitas datas arba kitą tipą.</p>
      ) : null}
    </>
  );
}
