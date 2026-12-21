"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { dateKey, nextDays } from "@/lib/sauna";
import { cn } from "@/lib/utils";

export const WEEKDAYS = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];
const MONTH = new Intl.DateTimeFormat("lt-LT", { month: "long" });
const DAY = new Intl.DateTimeFormat("lt-LT", { year: "numeric", month: "long", day: "numeric" });
const KEY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (date: Date, by: number) => new Date(date.getFullYear(), date.getMonth() + by, 1);

interface StayRangeCalendarProps {
  /** yyyy-mm-dd keys. */
  start?: string;
  end?: string;
  /** The first day of the booking window; nothing earlier can be browsed. */
  today: string;
  isDisabled: (key: string) => boolean;
  /** Every cabin is booked for that night; a disabled day that is not taken is only unpickable. */
  isTaken: (key: string) => boolean;
  /** Whether availability is known for that night (inside the booking window), so it can be marked free. */
  isListed: (key: string) => boolean;
  onSelect: (key: string) => void;
  /** One month and one picked day (a date dropdown): no hover band, no second month. */
  single?: boolean;
  /** Last day that can be browsed to (single mode); the next-month arrow stops in its month. */
  last?: string;
  /** Phone bottom sheet: this many months stacked in one scrolling column, with no arrows or per-month weekday row (the sheet shows one). */
  scrolling?: { monthCount: number };
}

/** Two months side by side (one on phones) with a check-in to check-out range. Free nights carry a dot, booked ones are struck through. */
export function StayRangeCalendar({ start, end, today, isDisabled, isTaken, isListed, onSelect, single, last, scrolling }: StayRangeCalendarProps) {
  const first = monthStart(nextDays(today, 1)[0]);
  const [month, setMonth] = useState(() => (start ? monthStart(nextDays(start, 1)[0]) : first));
  const [hovered, setHovered] = useState<string>();
  const root = useRef<HTMLDivElement>(null);
  const rangeEnd = end ?? (!single && start && hovered && hovered > start && !isDisabled(hovered) ? hovered : undefined);

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const step = KEY_STEPS[event.key];
    const key = event.target instanceof HTMLButtonElement ? event.target.dataset.date : undefined;
    if (!step || !key) return;
    event.preventDefault();
    // The next free day in that direction, so arrows never get stuck on a struck-through one.
    for (let hops = 1; hops <= 62; hops++) {
      const date = nextDays(key, 1)[0];
      date.setDate(date.getDate() + step * hops);
      const button = root.current?.querySelector<HTMLButtonElement>(`[data-date="${dateKey(date)}"]:not(:disabled)`);
      if (button?.offsetParent) return button.focus();
    }
  }

  return (
    <div ref={root} onKeyDown={moveFocus} onMouseLeave={() => setHovered(undefined)} className={scrolling ? "space-y-8" : single ? "grid" : "grid gap-8 md:grid-cols-2"}>
      {(scrolling ? Array.from({ length: scrolling.monthCount }, (_, i) => addMonths(first, i)) : single ? [month] : [month, addMonths(month, 1)]).map((shown, index) => {
        const blanks = (shown.getDay() + 6) % 7;
        const count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
        return (
          <div key={dateKey(shown)} className={cn(scrolling ? "w-full" : "w-77", !scrolling && index === 1 && "hidden md:block")}>
            {scrolling ? <p className="mb-2 text-sm font-bold capitalize">{MONTH.format(shown)} {shown.getFullYear()}</p> : <div className="mb-2 flex items-center justify-between">
              <Button variant="ghost" aria-label="Ankstesnis mėnuo" disabled={month <= first} onClick={() => setMonth(addMonths(month, -1))} className={cn("size-11 rounded-none disabled:opacity-30", index === 1 && "invisible")}>
                <CaretLeftIcon aria-hidden />
              </Button>
              <p aria-live="polite" className="text-sm font-bold capitalize">{MONTH.format(shown)} {shown.getFullYear()}</p>
              <Button variant="ghost" aria-label="Kitas mėnuo" disabled={Boolean(single && last && month >= monthStart(nextDays(last, 1)[0]))} onClick={() => setMonth(addMonths(month, 1))} className={cn("size-11 rounded-none disabled:opacity-30", !single && index === 0 && "md:invisible")}>
                <CaretRightIcon aria-hidden />
              </Button>
            </div>}
            <div className="grid grid-cols-7">
              {scrolling ? null : WEEKDAYS.map((day) => <span key={day} aria-hidden className="pb-1 text-center text-micro text-copy">{day}</span>)}
              {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} aria-hidden />)}
              {Array.from({ length: count }, (_, i) => {
                const date = new Date(shown.getFullYear(), shown.getMonth(), i + 1);
                const key = dateKey(date);
                const disabled = isDisabled(key);
                const taken = isListed(key) && isTaken(key);
                const free = isListed(key) && !taken;
                const picked = key === start || key === end;
                const between = Boolean(start && rangeEnd && key > start && key < rangeEnd);
                return (
                  <button
                    key={key}
                    type="button"
                    data-date={key}
                    aria-label={`${DAY.format(date)}${taken ? ", užimta" : free ? ", laisva" : ""}`}
                    aria-pressed={picked}
                    disabled={disabled}
                    onClick={() => onSelect(key)}
                    onMouseEnter={() => setHovered(key)}
                    className={cn(
                      "relative border border-transparent text-xs tabular-nums hover:border-ink", scrolling ? "h-11 w-full" : "size-11",
                      between && "bg-muted",
                      picked && "bg-ink font-bold text-foam",
                      disabled && !picked && "text-copy opacity-50 hover:border-transparent",
                      taken && !picked && "bg-dust-soft line-through",
                    )}
                  >
                    {i + 1}
                    {free ? <span aria-hidden className={cn("absolute bottom-1.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-ink", picked && "bg-foam")} /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
