"use client";

import { CompassIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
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
  /** The "about this activity" trigger, shown at the end of the row. */
  details?: ReactNode;
  onChange: (type: ReservationType) => void;
}

/**
 * "Ką rezervuoji?" at the top of /rezervacija: what to book. (Each activity's own first step below it is its "Tipas", exactly as
 * on its service page.) One thing per booking (ADR-0147): every type stays in the row with the chosen one highlighted, and that
 * type's booking form follows.
 */
export function ReservationTypeChips({ types, active, disabled, details, onChange }: ReservationTypeChipsProps) {
  return (
    <ChoiceStep
      disabled={disabled}
      legend={<><CompassIcon size={18} aria-hidden /> Ką rezervuoji?</>}
      gridClassName="flex flex-wrap gap-2"
      aside={details}
      items={types.map((id) => ({
        key: id,
        node: <FilterChip active={id === active} onClick={() => id !== active && onChange(id)}>{LABEL[id]}</FilterChip>,
      }))}
    />
  );
}
