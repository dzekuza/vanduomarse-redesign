"use client";

import { ClockIcon } from "@phosphor-icons/react";
import { FilterChip } from "@/components/events/filter-chip";
import { formatHour } from "@/lib/sauna";

interface StartTimePickerProps {
  hours: readonly number[];
  selected: number | null;
  busy: boolean;
  describeHour?: (hour: number) => string | undefined;
  onSelect: (hour: number) => void;
}

/** Available starts for the selected booking option and date: six a row where every time fits its box, four in narrow panels. */
export function StartTimePicker({ hours, selected, busy, describeHour, onSelect }: StartTimePickerProps) {
  return (
    <fieldset disabled={busy} className="@container min-w-0 space-y-2">
      <legend className="flex items-center gap-2 text-sm font-bold">
        <ClockIcon size={18} aria-hidden /> Pradžia
      </legend>
      {hours.length > 0 ? (
        <div className="grid grid-cols-4 gap-2 @sm:grid-cols-6">
          {hours.map((hour) => {
            const time = formatHour(hour);
            const description = describeHour?.(hour);
            return (
              <FilterChip
                key={hour}
                active={hour === selected}
                aria-label={description ? `${time}, ${description}` : undefined}
                onClick={() => onSelect(hour)}
                // 36 px tall to look compact; the invisible ::after strip (4 px above and below, filling the row gap) keeps the tap area at 44 px.
                className="relative min-h-9 min-w-0 justify-center px-1 font-bold tabular-nums after:absolute after:inset-x-0 after:-inset-y-1"
              >
                {time}
              </FilterChip>
            );
          })}
        </div>
      ) : (
        <p role="status" className="text-xs text-copy">Šią dieną laisvų laikų nėra. Pasirink kitą datą.</p>
      )}
    </fieldset>
  );
}
