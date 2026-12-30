"use client";

import { SquaresFourIcon } from "@phosphor-icons/react";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { ChoiceStep } from "@/components/booking/choice-step";
import { CompactStepper } from "@/components/booking/stepper";
import { EventRegister } from "@/components/events/event-register";
import { FilterChip } from "@/components/events/filter-chip";
import { SaunaSessionDialog } from "@/components/reservation/sauna-session-dialog";
import { closeSessionInfo, openSessionInfo } from "@/components/reservation/session-info-link";
import type { SaunaPageData } from "@/lib/data/public-types";
import { MAX_PEOPLE, pickForRow, sessionRows, type PirtisPlan, type SaunaPick, type SessionRow } from "@/lib/reservation";
import { dateKey, formatHour, hoursLabel, longDateLabel, saunaLastDay } from "@/lib/sauna";
import { BookingDatePicker } from "@/components/reservation/booking-date-picker";
import { bookingDayAvailability } from "@/components/reservation/booking-day-availability";
import { bookableSaunas, freeStarts, PrivateSaunaDialog, type PrivateSaunaChoice } from "./private-sauna-dialog";
import { CONTACTS, MAIN_CONTACT } from "@/lib/contacts";
import { SaunaServiceSessions } from "./sauna-service-sessions";
import { saunaSessionDayDetails } from "./sauna-session-day-details";

interface SaunaServiceBookingProps {
  data: SaunaPageData;
  days: Date[];
  date: Date | null;
  plan: PirtisPlan | null | undefined;
  pick: SaunaPick;
  people: number;
  busy: boolean;
  sessionId: string | null;
  onDate: (date: Date) => void;
  onPick: (pick: SaunaPick, people?: number) => void;
  onPeople: (people: number) => void;
  onRemove: () => void;
  onReserve: () => void;
  /** The checkout's "Grįžti atgal": reopens the popup the choice was made in. */
  reopenRef?: Ref<() => void>;
  /** Chosen outside (the /rezervacija type chips); the form then hides its own type choice. Remount it (key) when this changes. */
  mode?: SaunaMode;
  /** The type the form opens on (a day picked in the page's private-hire calendar); the visitor can still switch. */
  initialMode?: SaunaMode;
  /** The sauna it opens on, e.g. the only one free that day. */
  initialVenueId?: string;
}

export type SaunaMode = SessionRow["mode"];
type Mode = SaunaMode;

/** Whether the venue offers shared sessions next to private hire. */
export const saunaHasSessions = (data: SaunaPageData) => data.events.length > 0 || data.programs.some((program) => program.active && program.kind === "session");

const TYPES: { id: Mode; title: string }[] = [
  { id: "session", title: "Pirties seansas" },
  { id: "private", title: "Privati pirtis" },
];

/** Type, date and time lead into the existing reservation plan; a private hire's group size shows as soon as its sauna is chosen. */
export function SaunaServiceBooking({
  data, days, date, plan, pick, people, busy, sessionId, onDate, onPick, onPeople, onRemove, onReserve, reopenRef, mode: lockedMode, initialMode, initialVenueId,
}: SaunaServiceBookingProps) {
  const [ownMode, setMode] = useState<Mode | null>(() =>
    // "Pirties seansas" comes first and is chosen at once when sessions run, so the calendar with free places shows straight away (owner).
    sessionId ? "session" : initialMode ?? (saunaHasSessions(data) ? "session" : null));
  const mode = lockedMode ?? ownMode;
  /** The free day of a private hire the popup is open for (yyyy-mm-dd). */
  const [privateDay, setPrivateDay] = useState<string | null>(null);
  /** "Rezervuoti" in the popup: once the plan holds the choice, go on to the next step. */
  const reserveAfter = useRef(false);
  const [dialogQuantity, setDialogQuantity] = useState<{ eventId: string; people: number }>();
  /** A session without a seat limit the visitor chose: it takes a free registration here, not a ticket in the plan. */
  const [registerId, setRegisterId] = useState<string | null>(null);
  const hasSessions = saunaHasSessions(data);
  /** Private hire ends at the last bookable day of its saunas; the shared sessions run through the whole window. */
  const bookable = bookableSaunas(data, "0000-00-00");
  const lastDay = mode === "private" && bookable.length > 0 ? bookable.map((candidate) => saunaLastDay(candidate, data.today)).sort().at(-1) ?? null : null;
  const openDays = lastDay === null ? days : days.filter((day) => dateKey(day) <= lastDay);
  const pickerDays = openDays.length > 0 ? openDays : days.slice(0, 1);
  const hourly = plan?.mode === "hourly" ? plan : null;
  /** A private hire is picked on a free day in a popup, so the calendar is there as soon as the type is chosen. */
  const privateOffered = mode === "private" && bookable.length > 0;
  const canPickDate = mode === "session" || privateOffered;
  const rowsFor = (day: string) => mode === "session" ? sessionRows(data, day).filter((row) => row.mode === "session") : [];
  const rows = date && canPickDate ? rowsFor(dateKey(date)) : [];
  /** A day is free for a private hire when either sauna has a start (a booking in one closes the other). */
  const privateDayFree = (day: string) => bookableSaunas(data, day).some((candidate) => freeStarts(data, candidate, day).length > 0);
  let nextSessionDay: { date: Date; starts: string[] } | undefined;
  if (lockedMode === "session" && date && rows.length === 0) {
    const selectedDay = dateKey(date);
    const eventDays = new Set(data.events.map((event) => event.date));
    for (const next of days) {
      const key = dateKey(next);
      if (key <= selectedDay || !eventDays.has(key)) continue;
      const starts = rowsFor(key).filter((row) => !row.blocked).map((row) => row.time.split("-")[0]);
      if (starts.length === 0) continue;
      nextSessionDay = { date: next, starts: [...new Set(starts)] };
      break;
    }
  }
  const registerRow = rows.find((row) => row.registration && row.eventId === registerId);
  const selectedRow = rows.find((row) => row.mode === "session" && !row.registration && row.eventId === pick.eventId);
  const event = data.events.find(({ key }) => key === sessionId);
  const eventDate = event && days.find((day) => dateKey(day) === event.date);
  const dialogRow = event && eventDate && sessionRows(data, event.date).find(({ eventId }) => eventId === event.key);
  const dialogSelected = Boolean(dialogRow && plan?.mode === "session" && dialogRow.eventId === pick.eventId);
  const maxPeople = (row: SessionRow) => Math.max(1, Math.min(row.maxPeople, MAX_PEOPLE));
  const dialogPeople = event && dialogQuantity?.eventId === event.key ? dialogQuantity.people : 1;

  function selectSession(row: SessionRow, count: number) {
    if (row.registration) {
      // Free registration has nothing to pay: clear any ticket pick and show the form under the sessions.
      setRegisterId(row.eventId);
      onRemove();
      return;
    }
    setRegisterId(null);
    onPick(pickForRow(row, pick, null), count);
  }

  /** A session opens its popup, where the seats are chosen and "Rezervuoti" leads to the checkout (owner). */
  function openSession(row: SessionRow) {
    if (row.eventId) openSessionInfo(row.eventId);
    else selectSession(row, 1);
  }

  /** A day with a single free session opens it at once; a day with several lists them. */
  function chooseDate(next: Date) {
    onDate(next);
    if (mode === "private") {
      if (privateDayFree(dateKey(next))) setPrivateDay(dateKey(next));
      return;
    }
    if (mode !== "session") return;
    const free = sessionRows(data, dateKey(next)).filter((row) => row.mode === "session" && !row.blocked);
    if (free.length === 1) openSession(free[0]);
  }

  function dayDetails(day: Date, view: "strip" | "calendar") {
    const key = dateKey(day);
    const onInk = Boolean(lockedMode && canPickDate && view === "strip" && date && dateKey(date) === key);
    if (mode === "session") return saunaSessionDayDetails(rowsFor(key), onInk);
    // "Laisva" or "Užimta" only: whichever sauna is booked, the other cannot be used at the same time.
    return bookingDayAvailability(privateDayFree(key), onInk, undefined, "Užimta");
  }

  useImperativeHandle(reopenRef, () => () => {
    if (plan?.mode === "session") {
      if (pick.eventId) openSessionInfo(pick.eventId);
    } else if (hourly && date) setPrivateDay(dateKey(date));
  });

  useEffect(() => {
    if (!reserveAfter.current || !hourly || hourly.startHour === null) return;
    reserveAfter.current = false;
    onReserve();
  }, [hourly, onReserve]);

  function confirmPrivate(choice: PrivateSaunaChoice) {
    const { people: count, ...rest } = choice;
    onPick({ ...pick, programId: null, eventId: null, children: 0, extras: {}, ...rest }, count);
    setPrivateDay(null);
    reserveAfter.current = true;
  }

  return (
    <div className="space-y-5">
      {/* One step at a time: the next step only appears when the one before is answered, so nothing can be tapped too early. */}
      {lockedMode ? null : (
        <ChoiceStep
          id="sauna-step-type"
          disabled={busy}
          legend={<><SquaresFourIcon size={18} aria-hidden /> Tipas</>}
          gridClassName="grid grid-cols-2 gap-2"
          items={TYPES.filter(({ id }) => id === "private" || hasSessions).map(({ id, title }) => ({
            key: id,
            node: (
              <FilterChip active={mode === id} onClick={() => {
                if (mode === id) return;
                setMode(id);
                onRemove();
              }} className="w-full min-w-0 flex-col justify-center gap-0 px-2 py-2 text-center font-bold @2xs:flex-row @2xs:gap-1">
                {/* One line when it fits; in a narrow card one word per line for both types, so they stay the same shape (owner). */}
                {title.split(" ").map((word) => <span key={word} className="block">{word}</span>)}
              </FilterChip>
            ),
          }))}
        >
          {/* Nothing below shows until a type is picked: say so, so the panel doesn't look broken. */}
          {mode === null ? <p className="mt-3 text-xs text-copy">Pirmiausia pasirink apsilankymo tipą, tada galėsi rinktis pirtį ir datą.</p> : null}
        </ChoiceStep>
      )}
      {/* The month calendar (or the day strip, switchable), once the type (and for private hire the sauna) is chosen. */}
      {mode === "private" && !privateOffered ? (
        <div className="space-y-1 border-t border-line pt-3">
          <p className="text-xs leading-relaxed text-copy">Dėl privačios pirties laisvų laikų ir kainos susisiek su komanda.</p>
          <a href={`mailto:${(CONTACTS.find(({ name }) => name === "Pirtis Marse") ?? MAIN_CONTACT).email}`} className="inline-flex min-h-11 items-center text-xs font-bold underline underline-offset-4 hover:text-rust">
            {(CONTACTS.find(({ name }) => name === "Pirtis Marse") ?? MAIN_CONTACT).email}
          </a>
        </div>
      ) : null}
      {canPickDate ? (
        <BookingDatePicker disabled={busy} days={pickerDays} selected={date} dayDetails={dayDetails} onSelect={chooseDate} />
      ) : null}
      {mode === "private" && hourly && hourly.startHour !== null && date ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line p-3">
          <p className="min-w-0 text-xs leading-relaxed">
            <span className="block font-bold">{hourly.sauna.name}</span>
            <span className="text-copy">{formatHour(hourly.startHour)}, {hoursLabel(hourly.hours)}{hourly.master ? ", su pirtininku" : ""}</span>
          </p>
          <button type="button" disabled={busy} onClick={() => setPrivateDay(dateKey(date))} className="inline-flex min-h-11 items-center text-xs font-bold underline underline-offset-4 hover:text-rust">Keisti</button>
        </div>
      ) : null}
      {mode === "session" && date ? (
        <SaunaServiceSessions rows={rows} selectedKey={registerRow?.key ?? selectedRow?.key} busy={busy} onSelect={openSession}
          upcoming={nextSessionDay && {
            dateLabel: longDateLabel(nextSessionDay.date).toLocaleLowerCase("lt-LT"),
            starts: nextSessionDay.starts,
            onOpen: () => onDate(nextSessionDay.date),
          }}
          quantity={selectedRow && plan?.mode === "session" ? { value: people, max: maxPeople(selectedRow), onChange: onPeople } : undefined}
          familyControls={plan?.mode === "session" && plan.program?.pricing === "family"
            ? <CompactStepper label="Vaikų grupėje" min={0} max={people - 1} value={plan.children} onChange={(children) => onPick({ ...pick, children })} editable />
            : null} />
      ) : null}
      {mode === "session" && registerRow?.eventId ? (
        <section aria-label="Registracija į seansą" className="space-y-3 border-t border-line pt-4">
          <p className="text-sm"><span className="font-bold">{registerRow.rate}</span> · {registerRow.seats}</p>
          <EventRegister embedded key={registerRow.eventId} eventId={registerRow.eventId} title={registerRow.title} />
        </section>
      ) : null}
      {privateDay ? (
        <PrivateSaunaDialog
          key={privateDay}
          open
          onClose={() => setPrivateDay(null)}
          data={data}
          day={privateDay}
          initial={hourly && hourly.startHour !== null && date && dateKey(date) === privateDay
            ? { saunaId: hourly.sauna.id, startHour: hourly.startHour, hours: hourly.hours, people, masterId: hourly.master?.id ?? null }
            : { saunaId: initialVenueId }}
          onConfirm={confirmPrivate}
        />
      ) : null}
      <SaunaSessionDialog
        open={Boolean(sessionId) && !busy}
        details={event && dialogRow ? {
          event, row: dialogRow, selected: dialogSelected,
          program: data.programs.find(({ id }) => id === dialogRow.programId) ?? null,
          children: dialogSelected ? pick.children : 0,
          quantity: {
            value: dialogSelected ? people : dialogPeople,
            max: maxPeople(dialogRow),
            onChange: dialogSelected ? onPeople : (people) => setDialogQuantity({ eventId: event.key, people }),
          },
        } : undefined}
        onClose={closeSessionInfo}
        register={event?.registration ? <EventRegister embedded key={event.key} eventId={event.key} title={event.title} /> : undefined}
        actionLabel="Rezervuoti"
        onSelectedFocus={onReserve}
        onSelect={() => {
          if (!dialogRow || dialogRow.blocked || !eventDate) return;
          if (!dialogSelected) {
            setMode("session");
            onDate(eventDate);
            selectSession(dialogRow, dialogPeople);
          }
          closeSessionInfo();
        }}
      />
    </div>
  );
}

