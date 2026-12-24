"use client";

import { SquaresFourIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { ChoiceStep } from "@/components/booking/choice-step";
import { CompactStepper } from "@/components/booking/stepper";
import { EventRegister } from "@/components/events/event-register";
import { FilterChip } from "@/components/events/filter-chip";
import { SaunaSessionDialog } from "@/components/reservation/sauna-session-dialog";
import { closeSessionInfo } from "@/components/reservation/session-info-link";
import type { SaunaPageData } from "@/lib/data/public-types";
import { UpsellPicker } from "@/components/booking/upsell-picker";
import { OptionGroupLabel } from "@/components/reservation/option-card";
import { hourlyStartHours, MAX_PEOPLE, pickForRow, sessionRows, type PirtisPlan, type SaunaPick, type SessionRow } from "@/lib/reservation";
import { dateKey, FULL_DAY_HOURS, longDateLabel, saunaLastDay } from "@/lib/sauna";
import { BookingDatePicker } from "@/components/reservation/booking-date-picker";
import { bookingDayAvailability } from "@/components/reservation/booking-day-availability";
import { StartTimePicker } from "@/components/reservation/start-time-picker";
import { SaunaServiceHourly, SaunaServicePeople } from "./sauna-service-hourly";
import { SaunaServicePrivateOptions, saunaServiceVenues } from "./sauna-service-options";
import { SaunaServiceSessions } from "./sauna-service-sessions";
import { SessionSeatsKey, saunaSessionDayDetails } from "./sauna-session-day-details";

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
  data, days, date, plan, pick, people, busy, sessionId, onDate, onPick, onPeople, onRemove, onReserve, mode: lockedMode, initialMode, initialVenueId,
}: SaunaServiceBookingProps) {
  const [ownMode, setMode] = useState<Mode | null>(() =>
    // "Pirties seansas" comes first and is chosen at once when sessions run, so the calendar with free places shows straight away (owner).
    sessionId ? "session" : initialMode ?? (saunaHasSessions(data) ? "session" : null));
  const mode = lockedMode ?? ownMode;
  const [venueId, setVenueId] = useState<string | undefined>(initialVenueId);
  /** Length and pirtininkas asked before a time is chosen; once a time is picked they live in `pick`. */
  const [draft, setDraft] = useState<{ hours: number; masterId: string | null }>({ hours: 0, masterId: null });
  const [dialogQuantity, setDialogQuantity] = useState<{ eventId: string; people: number }>();
  /** A session without a seat limit the visitor chose: it takes a free registration here, not a ticket in the plan. */
  const [registerId, setRegisterId] = useState<string | null>(null);
  const venues = saunaServiceVenues(data);
  const hasSessions = saunaHasSessions(data);
  const venue = venues.find(({ id }) => id === venueId);
  const sauna = data.saunas.find(({ id }) => id === venueId);
  /** Private hire ends at the chosen sauna's own last bookable day; the shared sessions run through the whole window. */
  const lastDay = mode === "private" && sauna ? saunaLastDay(sauna, data.today) : null;
  const openDays = lastDay === null ? days : days.filter((day) => dateKey(day) <= lastDay);
  const pickerDays = openDays.length > 0 ? openDays : days.slice(0, 1);
  const hourly = plan?.mode === "hourly" ? plan : null;
  const masterId = hourly ? pick.masterId : draft.masterId;
  const draftMaster = data.masters.find(({ id }) => id === masterId) ?? null;
  const wantedHours = hourly ? pick.hours : draft.hours;
  function setHours(hours: number) {
    if (!hourly) return setDraft((d) => ({ ...d, hours }));
    // A longer session may no longer fit after the chosen start: ask for the start again.
    onPick({ ...pick, hours, startHour: hours > hourly.maxHours ? null : pick.startHour });
  }
  function setMaster(next: string | null) {
    if (!hourly) return setDraft((d) => ({ ...d, masterId: next }));
    onPick({ ...pick, masterId: next });
  }
  /** The group size can be set before a start time is chosen; another sauna may hold fewer. */
  const groupSize = sauna?.rates ? Math.min(people, sauna.rates.maxParty) : people;
  const canPickDate = mode === "session" || (mode === "private" && Boolean(venue?.hasPrices));
  /** A private booking is by the hour: one row holding the day's free starts; length and pirtininkas follow the start. */
  const hourlyRow = (day: string): SessionRow[] => {
    if (!sauna) return [];
    const startHours = hourlyStartHours(data, sauna, day, [], hourly ? (hourly.fullDay ? FULL_DAY_HOURS : Math.max(pick.hours, hourly.hours)) : Math.max(draft.hours, draftMaster?.minHours ?? 0));
    return [{
      key: `h-${sauna.id}`, mode: "private", time: "", title: sauna.name, label: "", description: "", rate: "", seats: "",
      maxPeople: sauna.rates.maxParty, blocked: startHours.length === 0, programId: null, eventId: null, startHours,
    }];
  };
  const rowsFor = (day: string) => mode === "session" ? sessionRows(data, day).filter((row) => row.mode === "session") : hourlyRow(day);
  const rows = date && canPickDate ? rowsFor(dateKey(date)) : [];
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

  /** A day with a single free session picks it at once. */
  function chooseDate(next: Date) {
    onDate(next);
    if (mode !== "session") return;
    const free = sessionRows(data, dateKey(next)).filter((row) => row.mode === "session" && !row.blocked);
    if (free.length === 1) selectSession(free[0], 1);
  }

  function dayDetails(day: Date, view: "strip" | "calendar") {
    const key = dateKey(day);
    const dayRows = rowsFor(key);
    const onInk = Boolean(lockedMode && canPickDate && view === "strip" && date && dateKey(date) === key);
    if (mode === "session") return saunaSessionDayDetails(dayRows, onInk);

    const free = dayRows[0]?.startHours?.length ?? 0;
    const available = sauna ? free > 0 : data.saunas.some((candidate) =>
      candidate.active && hourlyStartHours(data, candidate, key).length > 0,
    );
    return bookingDayAvailability(available, onInk, sauna && available ? `Laisvų laikų: ${free}` : undefined);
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
              }} className="w-full min-w-0 justify-center px-2 py-2 text-center font-bold">
                {title}
              </FilterChip>
            ),
          }))}
        >
          {/* Nothing below shows until a type is picked: say so, so the panel doesn't look broken. */}
          {mode === null ? <p className="mt-3 text-xs text-copy">Pirmiausia pasirink apsilankymo tipą, tada galėsi rinktis pirtį ir datą.</p> : null}
        </ChoiceStep>
      )}
      {mode === "private" && venues.length > 0 ? (
        <SaunaServicePrivateOptions venues={venues} venueId={venueId} disabled={busy}
          onVenue={(id) => {
            if (id === venueId) return;
            setVenueId(id);
            onRemove();
          }}
        />
      ) : null}
      {mode === "private" && sauna?.rates && venue?.hasPrices ? (
        <SaunaServiceHourly sauna={sauna} masters={data.masters} day={date ? dateKey(date) : null} hours={wantedHours} onHours={setHours}
          masterId={masterId} onMaster={setMaster} disabled={busy} />
      ) : null}
      {/* The month calendar (or the day strip, switchable), once the type (and for private hire the sauna) is chosen. */}
      {canPickDate ? (
        <BookingDatePicker wide={false} initialView="calendar" disabled={busy} days={pickerDays} selected={date} dayDetails={dayDetails} onSelect={chooseDate}
          footer={mode === "session" ? <SessionSeatsKey /> : undefined} />
      ) : null}
      {mode === "session" && date ? (
        <SaunaServiceSessions rows={rows} selectedKey={registerRow?.key ?? selectedRow?.key} busy={busy} onSelect={(row) => selectSession(row, 1)}
          upcoming={nextSessionDay && {
            dateLabel: longDateLabel(nextSessionDay.date).toLocaleLowerCase("lt-LT"),
            starts: nextSessionDay.starts,
            onOpen: () => onDate(nextSessionDay.date),
          }}
          quantity={selectedRow && plan?.mode === "session" ? { value: people, max: maxPeople(selectedRow), onChange: onPeople } : undefined}
          familyControls={plan?.mode === "session" && plan.program?.pricing === "family"
            ? <CompactStepper label="Vaikų grupėje" min={0} max={people - 1} value={plan.children} onChange={(children) => onPick({ ...pick, children })} editable />
            : null} />
      ) : date && canPickDate ? (
        <StartTimePicker
          hours={rows[0]?.startHours ?? []}
          selected={hourly?.startHour ?? null}
          busy={busy}
          onSelect={(startHour) => onPick({
            ...pick,
            programId: null,
            eventId: null,
            children: 0,
            saunaId: venueId ?? pick.saunaId,
            startHour,
            hours: wantedHours,
            masterId,
          }, groupSize)}
        />
      ) : null}
      {mode === "session" && registerRow?.eventId ? (
        <section aria-label="Registracija į seansą" className="space-y-3 border-t border-line pt-4">
          <p className="text-sm"><span className="font-bold">{registerRow.rate}</span> · {registerRow.seats}</p>
          <EventRegister embedded key={registerRow.eventId} eventId={registerRow.eventId} title={registerRow.title} />
        </section>
      ) : null}
      {mode === "private" && sauna?.rates && venue?.hasPrices ? <SaunaServicePeople sauna={sauna} people={groupSize} onPeople={onPeople} disabled={busy} /> : null}
      {hourly && hourly.upsells.length ? (
        <fieldset disabled={busy}>
          <OptionGroupLabel>Papildomai</OptionGroupLabel>
          <UpsellPicker upsells={hourly.upsells} quantities={hourly.extras} partySize={people} hours={hourly.hours}
            onChange={(id, qty) => onPick({ ...pick, extras: { ...hourly.extras, [id]: qty } })} />
        </fieldset>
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

