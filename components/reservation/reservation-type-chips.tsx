"use client";

import { CompassIcon } from "@phosphor-icons/react";
import { ChoiceStep } from "@/components/booking/choice-step";
import { FilterChip } from "@/components/events/filter-chip";
import type { ActivityId } from "@/lib/reservation";
import { RESERVATION_TYPE_LABEL, type ReservationType } from "@/lib/reservation-links";

/** What /rezervacija books: an activity, or the WAKE coupon order. */
export type ReservationTab = ActivityId | "wake";

/** One chip each: the sauna splits into shared sessions and private hire. */
export type { ReservationType };

const LABEL = RESERVATION_TYPE_LABEL;

interface ReservationTypeChipsProps {
  types: ReservationType[];
  /** The chosen type, or null while the visitor has not chosen yet. */
  active: ReservationType | null;
  disabled?: boolean;
  onChange: (type: ReservationType) => void;
}

/**
 * "Ką rezervuoji?" at the top of /rezervacija: what to book. (Each activity's own first step below it is its "Tipas", exactly as
 * on its service page.) One thing per booking (ADR-0147): every type stays in the row with the chosen one highlighted, and that
 * type's booking form follows.
 */
export function ReservationTypeChips({ types, active, disabled, onChange }: ReservationTypeChipsProps) {
  return (
    <ChoiceStep
      disabled={disabled}
      legend={<><CompassIcon size={18} aria-hidden /> Ką rezervuoji?</>}
      // Two equal columns on a phone (an odd last type spans both); a wrapping row from `sm`.
      gridClassName="grid grid-cols-2 gap-2 *:last:odd:col-span-2 sm:flex sm:flex-wrap"
      items={types.map((id) => ({
        key: id,
        node: <FilterChip active={id === active} onClick={() => id !== active && onChange(id)} className="w-full justify-center text-center sm:w-auto">{LABEL[id]}</FilterChip>,
      }))}
    />
  );
}
