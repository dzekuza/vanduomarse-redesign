"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { LENGTH_SLOTS } from "./rates-schema";
import type { SaunaValues } from "./sauna-schema";
import { UnitAmountInput } from "../unit-amount-input";
import { hoursLabel } from "@/lib/sauna";

/** Empty box = null = that length is not sold. */
const emptyToNull = (v: unknown) => (v === "" || v == null ? null : Number(v));

const TABLES = [
  { name: "weekdayPrices", label: "darbo dienomis", error: "Darbo dienos" },
  { name: "weekendPrices", label: "savaitgalį", error: "Savaitgalis" },
] as const;

interface SaunaPriceGridProps {
  /** Where the two tables live in the form: the sauna's own, or one season's. */
  prefix: "rates" | `rates.seasons.${number}`;
  register: UseFormRegister<SaunaValues>;
  errors?: Pick<NonNullable<FieldErrors<SaunaValues>["rates"]>, "weekdayPrices" | "weekendPrices">;
}

/** Price per session length, one column for Mon-Thu and one for Fri-Sun. */
export function SaunaPriceGrid({ prefix, register, errors }: SaunaPriceGridProps) {
  return (
    <div>
      <div className="grid grid-cols-[4rem_1fr_1fr] items-center gap-x-2 gap-y-2 sm:grid-cols-[5rem_1fr_1fr] sm:gap-x-3">
        <span />
        <span className="text-xs font-medium">Pr-Kt</span>
        <span className="text-xs font-medium">Pn-Sk</span>
        {LENGTH_SLOTS.map((hours, i) => (
          <div key={hours} className="contents">
            <span className="text-sm">{hoursLabel(hours)}</span>
            {TABLES.map(({ name, label }) => (
              <UnitAmountInput
                key={name}
                type="number"
                unit="€"
                aria-label={`${hoursLabel(hours)} ${label}`}
                aria-invalid={!!errors?.[name]?.[i]}
                {...register(`${prefix}.${name}.${i}`, { setValueAs: emptyToNull })}
              />
            ))}
          </div>
        ))}
      </div>
      {TABLES.map(({ name, error }) => {
        // On an array field RHF puts the array's own message on `root` after a field array re-render.
        const message = errors?.[name]?.message ?? errors?.[name]?.root?.message;
        return message ? <p key={name} className="mt-2 text-xs text-destructive">{error}: {message}</p> : null;
      })}
    </div>
  );
}
