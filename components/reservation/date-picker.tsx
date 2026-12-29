"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import type { DayIcon } from "@/components/booking/day-picker";
import { dateKey } from "@/lib/sauna";
import { canSelectDeparture, type DateRangeSelection, type ReservationDayDetails } from "./day-cell";
import { MonthCalendar, monthStart } from "./month-calendar";

interface DatePickerProps {
  days: Date[];
  selected: Date | null;
  onSelect: (date: Date) => void;
  icons?: (date: Date) => DayIcon[];
  /** The second argument is kept for older callers; the picker is always the month calendar. */
  dayDetails?: (date: Date, view: "calendar") => ReservationDayDetails | undefined;
  /** Heading shown above the calendar when the picker is always visible. */
  label?: ReactNode;
  /** The compact calendar of a narrow booking panel. */
  compact?: boolean;
  /** Inquiries can select future dates beyond the listed days. */
  allowFutureDates?: boolean;
  /** `selected` is the arrival. The end defaults to the following day. */
  range?: { end: Date | null; selectingEnd: boolean; lastEnd: Date };
}

/** The month calendar (owner, 2026-12-29: the "Juosta / Kalendorius" switch is gone, one calendar everywhere). */
export function DatePicker({ days, selected, onSelect, icons, dayDetails, label, compact, allowFutureDates, range }: DatePickerProps) {
  const [browsedMonth, setBrowsedMonth] = useState<Date>();
  const [preview, setPreview] = useState<{ start: string; end: string }>();
  const selectedKey = selected && dateKey(selected);
  const selection: DateRangeSelection | undefined = range && selected ? {
    start: dateKey(selected),
    end: range.end && dateKey(range.end),
    lastEnd: dateKey(range.lastEnd),
    selectingEnd: range.selectingEnd,
    previewEnd: range.selectingEnd && preview?.start === selectedKey ? preview.end : undefined,
  } : undefined;
  const calendarStart = range?.end ?? selected ?? days[0];
  const calendarMonth = browsedMonth ?? (calendarStart && monthStart(calendarStart));
  const detailsForView = dayDetails && ((date: Date) => dayDetails(date, "calendar"));
  const reserveIconSpace = Boolean(range && (icons || dayDetails));

  function selectDay(date: Date) {
    if (range && calendarMonth) setBrowsedMonth(calendarMonth);
    setPreview(undefined);
    onSelect(date);
  }

  function previewDeparture(event: PointerEvent<HTMLDivElement>) {
    if (!selection?.selectingEnd || event.pointerType !== "mouse") return;
    const end = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("button[data-date]")?.dataset.date : undefined;
    if (!end || !canSelectDeparture(end, selection)) {
      setPreview(undefined);
    } else if (end !== preview?.end || selection.start !== preview.start) {
      setPreview({ start: selection.start, end });
    }
  }

  return (
    <div onPointerOver={selection?.selectingEnd ? previewDeparture : undefined} onPointerLeave={selection?.selectingEnd ? () => setPreview(undefined) : undefined} className="relative">
      {label ? <div className="mb-2 flex flex-wrap items-start justify-between gap-2">{label}</div> : null}
      {calendarMonth && (
        <MonthCalendar
          days={days}
          selected={selected}
          onSelect={selectDay}
          icons={icons}
          dayDetails={detailsForView}
          allowFutureDates={allowFutureDates}
          range={selection}
          reserveIconSpace={reserveIconSpace}
          compact={compact}
          month={calendarMonth}
          onMonthChange={(month) => {
            setPreview(undefined);
            setBrowsedMonth(month);
          }}
        />
      )}
    </div>
  );
}
