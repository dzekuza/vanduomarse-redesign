"use client";

import { CaretDownIcon } from "@phosphor-icons/react";
import { createContext, useRef, useState, type ComponentProps } from "react";
import { StayRangeCalendar } from "@/components/booking/stay-range-calendar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dateKey, longDateLabel } from "@/lib/sauna";
import { parseDay } from "@/lib/admin/format";
import type { DatePicker } from "./date-picker";

/** When true, `BookingDatePicker` shows one date field that opens the calendar in a popover (the cabin booking's look). */
export const BookingDateDropdownContext = createContext(false);

type BookingDateDropdownProps = Pick<ComponentProps<typeof DatePicker>, "days" | "selected" | "dayDetails" | "onSelect"> & {
  disabled: boolean;
};

/**
 * A "Data" field like the cabin booking's date and guest fields. It opens the cabin calendar (plain days, a dot on free
 * ones, struck-through full ones) in a popover and closes on a pick.
 */
export function BookingDateDropdown({ disabled, selected, days, dayDetails, onSelect }: BookingDateDropdownProps) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const keys = new Set(days.map(dateKey));
  const first = days.length ? dateKey(days[0]) : dateKey(new Date());
  const last = days.length ? dateKey(days[days.length - 1]) : first;
  const details = (key: string) => dayDetails?.(parseDay(key), "calendar");

  return (
    <Popover open={open && !disabled} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div data-slot="party-fields" className="border border-ink">
          <button
            ref={opener}
            type="button"
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="flex min-h-14 w-full items-center justify-between gap-3 px-3 text-left disabled:opacity-50"
          >
            <span className="flex min-w-0 flex-col items-start">
              <span className="text-micro font-bold uppercase">Data</span>
              <span className={selected ? "text-xs" : "text-xs text-copy"}>{selected ? longDateLabel(selected) : "Pasirink datą"}</span>
            </span>
            <CaretDownIcon aria-hidden size={16} className="shrink-0" />
          </button>
        </div>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Pasirink datą"
        className="w-auto max-w-[calc(100vw-2rem)] space-y-3 border-0 bg-white p-3 shadow-float"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus({ preventScroll: true });
        }}
      >
        <StayRangeCalendar
          single
          start={selected ? dateKey(selected) : undefined}
          today={first}
          last={last}
          isListed={(key) => keys.has(key)}
          isDisabled={(key) => !keys.has(key) || details(key)?.disabled === true}
          isTaken={(key) => details(key)?.available === false}
          onSelect={(key) => {
            onSelect(parseDay(key));
            setOpen(false);
          }}
        />
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-ink" />
            Laisva
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="bg-dust-soft px-1 text-copy line-through">12</span>
            Užimta
          </li>
        </ul>
        <div className="flex justify-end">
          <Button className="min-h-11 rounded-none bg-ink px-5 text-xs font-bold text-foam hover:bg-ink-soft" onClick={() => setOpen(false)}>
            Uždaryti
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
