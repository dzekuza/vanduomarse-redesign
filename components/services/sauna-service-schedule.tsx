"use client";

import { useMemo, useRef, useState } from "react";
import { bookingDayAvailability } from "@/components/reservation/booking-day-availability";
import { DatePicker } from "@/components/reservation/date-picker";
import { openSessionInfo } from "@/components/reservation/session-info-link";
import type { SaunaPageData } from "@/lib/data/public-types";
import { sessionRows, type SessionRow } from "@/lib/reservation";
import { dateKey, nextDays, saunaLastDay, sessionLengths } from "@/lib/sauna";
import { bookableSaunas, freeStarts } from "./private-sauna-dialog";
import { scrollToBooking, useScheduleRequest } from "./schedule-request";
import { SaunaScheduleChooser } from "./sauna-schedule-chooser";
import { saunaSessionDayDetails } from "./sauna-session-day-details";

interface SaunaServiceScheduleProps {
  data: SaunaPageData;
  initialDay?: string;
}

type PublishedSession = SessionRow & { eventId: string };

/** What the calendar shows: free times for renting a whole sauna, or the published sauna sessions. */
type ScheduleKind = "private" | "sessions";

const KINDS: { id: ScheduleKind; label: string }[] = [
  { id: "sessions", label: "Pirties seansas" },
  { id: "private", label: "Privati pirtis" },
];

/** Switch between the two calendars, styled like the date picker's view switch next to it. */
function KindSwitch({ kind, onChange }: { kind: ScheduleKind; onChange: (kind: ScheduleKind) => void }) {
  return (
    <div role="group" aria-label="Kalendoriaus tipas" className="inline-flex shrink-0 border border-line">
      {KINDS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={kind === id}
          onClick={() => onChange(id)}
          className={`flex min-h-11 items-center px-3 text-xs font-bold transition-colors duration-150 ease-out-strong ${kind === id ? "bg-ink text-dust" : "hover:text-rust"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function publishedSessionsByDay(data: SaunaPageData) {
  const dates = new Set(data.events.map((event) => event.date));
  return new Map(Array.from(dates, (date) => [
    date,
    sessionRows(data, date).flatMap((row): PublishedSession[] => row.mode === "session" && row.eventId !== null
      ? [{ ...row, eventId: row.eventId }]
      : []),
  ]));
}

export function SaunaServiceSchedule({ data, initialDay }: SaunaServiceScheduleProps) {
  const days = useMemo(() => nextDays(data.today, data.days), [data.today, data.days]);
  const sessionsByDay = useMemo(() => publishedSessionsByDay(data), [data]);
  const [day, setDay] = useState(initialDay);
  // Sessions come first (owner); private rental when none is published.
  const [kind, setKind] = useState<ScheduleKind>(initialDay || data.events.length > 0 ? "sessions" : "private");
  const { requestDay } = useScheduleRequest();
  /** The saunas with a start left that day, counting the other sauna's bookings. */
  const openSaunas = (key: string) => bookableSaunas(data, key).filter((sauna) => freeStarts(data, sauna, key, sessionLengths(sauna.rates, key)[0] ?? 0).length > 0);
  const [chooserOpen, setChooserOpen] = useState(false);
  const calendar = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const selected = days.find((date) => dateKey(date) === day)
    ?? (kind === "sessions" ? days.find((date) => sessionsByDay.get(dateKey(date))?.length) : undefined)
    ?? days[0];
  const sessions = sessionsByDay.get(dateKey(selected)) ?? [];

  /** Private hire ends at the last bookable day of its saunas, as in the booking panel. */
  const lastDay = bookableSaunas(data, "0000-00-00").map((sauna) => saunaLastDay(sauna, data.today)).sort().at(-1);
  const privateDays = lastDay === undefined ? days : days.filter((date) => dateKey(date) <= lastDay);

  function selectDay(date: Date) {
    const key = dateKey(date);
    if (kind === "private") {
      // Private rental is booked in the panel: it reopens on this day, with the sauna when only one is free.
      const free = openSaunas(key);
      if (free.length === 0) return;
      setDay(key);
      requestDay(key, free.length === 1 ? free[0].id : undefined);
      scrollToBooking();
      return;
    }
    const rows = sessionsByDay.get(key);
    setDay(key);
    if (!rows?.length) return;
    opener.current = calendar.current?.querySelector<HTMLButtonElement>(`button[data-date="${key}"]`) ?? null;
    opener.current?.focus({ preventScroll: true });
    if (rows.length === 1) openSessionInfo(rows[0].eventId);
    else setChooserOpen(true);
  }

  return (
    <div ref={calendar} className="@container/schedule min-w-0 space-y-5">
      <p className="text-sm text-copy">
        {kind === "private"
          ? "Kalendoriuje matysi, kuriomis dienomis pirtį galima išsinuomoti visai kompanijai. Pasirink dieną ir rezervuok pirtį rezervacijos formoje."
          : "Kalendoriuje matysi, kiek vietų laisva. Pasirink seansą arba jo dieną, kad peržiūrėtum informaciją ir rezervuotum vietą."}
      </p>
      {/* The same calendar as the booking panel's: its size, its day marks and its greyed days (owner). */}
      <DatePicker
        key={kind}
        compact
        days={kind === "private" ? privateDays : days}
        selected={selected}
        onSelect={selectDay}
        label={<KindSwitch kind={kind} onChange={setKind} />}
        dayDetails={(date) => {
          const key = dateKey(date);
          if (kind === "private") return bookingDayAvailability(openSaunas(key).length > 0, false, undefined, "Užimta");
          const rows = sessionsByDay.get(key) ?? [];
          return { ...saunaSessionDayDetails(rows), opensDialog: rows.length > 0 };
        }}
      />
      <SaunaScheduleChooser date={selected} sessions={sessions} open={chooserOpen} onOpenChange={setChooserOpen} opener={opener} />
    </div>
  );
}
