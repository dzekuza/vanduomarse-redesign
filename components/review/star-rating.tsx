"use client";

import { StarIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const LABELS = ["Labai prastai", "Prastai", "Vidutiniškai", "Gerai", "Puikiai"];

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  invalid?: boolean;
}

/** Five stars as a radio group; each is a 44 px tap target. */
export function StarRating({ value, onChange, invalid }: StarRatingProps) {
  return (
    <div role="radiogroup" aria-label="Įvertinimas" aria-invalid={invalid} className="flex flex-wrap items-center gap-1">
      {LABELS.map((label, i) => {
        const n = i + 1;
        const on = n <= value;
        return (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={n === value}
            aria-label={`${n} iš 5: ${label}`}
            onClick={() => onChange(n)}
            className="inline-flex size-11 items-center justify-center rounded-full text-rust focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <StarIcon aria-hidden weight={on ? "fill" : "regular"} className={cn("size-8", !on && "text-copy")} />
          </button>
        );
      })}
      {value > 0 ? <span className="ml-2 text-sm text-copy">{LABELS[value - 1]}</span> : null}
    </div>
  );
}
