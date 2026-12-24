"use client";

import { LightningIcon } from "@phosphor-icons/react";
import type { ComponentType } from "react";
import { FlameIcon } from "@/components/flame-icon";
import { useMemo, useRef, useState } from "react";
import { DatePicker } from "@/components/reservation/date-picker";
import { openSessionInfo, SessionInfoLink } from "@/components/reservation/session-info-link";
import type { SaunaPageData } from "@/lib/data/public-types";
import { hourlyStartHours, sessionRows, type SessionRow } from "@/lib/reservation";
import { dateKey, nextDays, saunaLastDay } from "@/lib/sauna";
import { cn } from "@/lib/utils";
import { AvailabilityCount } from "./availability-count";
import { scrollToBooking, useScheduleRequest } from "./schedule-request";
import { SaunaScheduleChooser } from "./sauna-schedule-chooser";
import { SESSION_PREVIEW_LIMIT, SaunaSessionDayIndicator, SessionSeatsKey } from "./sauna-session-day-details";
import { SCHEDULE_DAY_CARD, ScheduleDayCards } from "./schedule-day-cards";

interface SaunaServiceScheduleProps {
  data: SaunaPageData;
  initialDay?: string;
}

type PublishedSession = SessionRow & { eventId: string };

/** What the calendar shows: free times for renting a whole sauna, or the published sauna sessions. */
type ScheduleKind = "private" | "sessions";

const KINDS: { id: ScheduleKind; label: string }[] = [
  { id: "private", label: "Privati pirtis" },
  { id: "sessions", label: "Pirties seansas" },
];

/** How each sauna is marked in the private-hire calendar, by `saunas.id`: an icon for its heat (flame / lightning) and a short name. */
const SAUNA_MARKS: Record<string, { short: string; Icon: ComponentType<{ size?: number; weight?: "bold"; className?: string }> }> = {
  "pirtis-marse": { short: "Malkinė", Icon: FlameIcon },
  "suomiska-sauna": { short: "Elektrinė", Icon: LightningIcon },
};

/** One row per sauna in a day cell: its icon (and name, where the cell is wide enough) with Laisva / Užimta. */
function PrivateDayIndicator({ saunas }: { saunas: { id: string; free: boolean }[] }) {
  return (
    <span className="@container block w-full space-y-0.5">
      {saunas.map(({ id, free }) => {
        const mark = SAUNA_MARKS[id];
        const Mark = mark?.Icon ?? LightningIcon;
        return (
          <span key={id} className={`flex items-center justify-center gap-0.5 text-calendar-status font-bold ${free ? "text-availability-open" : "text-rust-ink"}`}>
            <Mark size={12} weight="bold" aria-hidden className="shrink-0" />
            {mark ? <span className="hidden @[6.5rem]:inline">{mark.short}</span> : null}
            {/* Phone-width cells can't fit the word: 1 = free, 0 = booked (the day button's label says it in full). */}
            <span className="hidden @[3.5rem]:inline">{free ? "Laisva" : "Užimta"}</span>
            <span className="@[3.5rem]:hidden">{free ? 1 : 0}</span>
          </span>
        );
      })}
    </span>
  );
}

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

function ScheduleDayIndicator({ sessions, detailed }: { sessions: PublishedSession[]; detailed: boolean }) {
  return (
    <>
      <span className={cn("block", detailed && "@lg/schedule:hidden")}>
        <SaunaSessionDayIndicator rows={sessions} />
      </span>
      {detailed && sessions.length > SESSION_PREVIEW_LIMIT ? (
        <span className="hidden text-micro @lg/schedule:block">+{sessions.length - SESSION_PREVIEW_LIMIT}</span>
      ) : null}
    </>
  );
}

function ScheduleDayLinks({ sessions }: { sessions: PublishedSession[] }) {
  return (
    <ScheduleDayCards>
      {sessions.slice(0, SESSION_PREVIEW_LIMIT).map((row) => (
        <SessionInfoLink key={row.key} id={row.eventId} className={SCHEDULE_DAY_CARD}>
          <span className="block tabular-nums">
            <span aria-hidden>{row.time.split("-")[0]}</span>
            <span className="sr-only">{row.time}</span>
          </span>
          <span className="line-clamp-2 font-bold wrap-anywhere">{row.title}</span>
          <span aria-hidden><AvailabilityCount free={row.maxPeople} capacity={row.capacity} binary unlimited={row.registration} /></span>
          <span className="sr-only">{row.seats}</span>
        </SessionInfoLink>
      ))}
    </ScheduleDayCards>
  );
}

export function SaunaServiceSchedule({ data, initialDay }: SaunaServiceScheduleProps) {
  const days = useMemo(() => nextDays(data.today, data.days), [data.today, data.days]);
  const sessionsByDay = useMemo(() => publishedSessionsByDay(data), [data]);
  const [day, setDay] = useState(initialDay);
  // A visitor arriving on a session link (?seansas=) sees the sessions; everyone else starts on private rental.
  const [kind, setKind] = useState<ScheduleKind>(initialDay ? "sessions" : "private");
  const rentable = useMemo(() => data.saunas.filter(({ active }) => active), [data.saunas]);
  const { requestDay } = useScheduleRequest();
  const [chooserOpen, setChooserOpen] = useState(false);
  const calendar = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const selected = days.find((date) => dateKey(date) === day)
    ?? (kind === "sessions" ? days.find((date) => sessionsByDay.get(dateKey(date))?.length) : undefined)
    ?? days[0];
  const sessions = sessionsByDay.get(dateKey(selected)) ?? [];

  function selectDay(date: Date) {
    const key = dateKey(date);
    if (kind === "private") {
      // Private rental is booked in the panel: it reopens on this day, with the sauna when only one is free.
      setDay(key);
      const free = rentable.filter((sauna) => hourlyStartHours(data, sauna, key).length > 0);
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
      <DatePicker
        key={kind}
        days={days}
        selected={selected}
        onSelect={selectDay}
        initialView="calendar"
        calendarOnly
        label={<KindSwitch kind={kind} onChange={setKind} />}
        dayDetails={(date, view) => {
          if (kind === "private") {
            const key = dateKey(date);
            // A sauna past its last bookable day is left out rather than shown as taken.
            const free = rentable.filter((sauna) => key <= saunaLastDay(sauna, data.today)).map((sauna) => ({ id: sauna.id, name: sauna.name, starts: hourlyStartHours(data, sauna, key).length }));
            if (free.length === 0) return { label: "Nerezervuojama", available: false };
            return {
              label: free.map(({ name, starts }) => `${name}: ${starts > 0 ? `laisva, laisvų laikų ${starts}` : "užimta"}`).join(". "),
              available: free.some(({ starts }) => starts > 0),
              indicator: <PrivateDayIndicator saunas={free.map(({ id, starts }) => ({ id, free: starts > 0 }))} />,
            };
          }
          const rows = sessionsByDay.get(dateKey(date));
          if (!rows?.length) return { label: "Seansų nėra", available: false };
          return {
            label: rows.map((row) => `${row.title}, ${row.time}. ${row.seats}`).join(". "),
            available: rows.some((row) => !row.blocked),
            opensDialog: true,
            indicator: <ScheduleDayIndicator sessions={rows} detailed={view === "calendar"} />,
            actions: view === "calendar" ? <ScheduleDayLinks sessions={rows} /> : undefined,
          };
        }}
      />
      {kind === "private" ? null : <SessionSeatsKey />}
      <SaunaScheduleChooser date={selected} sessions={sessions} open={chooserOpen} onOpenChange={setChooserOpen} opener={opener} />
    </div>
  );
}
