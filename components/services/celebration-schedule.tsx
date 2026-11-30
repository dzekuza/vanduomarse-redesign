"use client";

import { useMemo, useRef, useState } from "react";
import { useCelebrationDate } from "@/components/calculator/celebration-date";
import { Cta } from "@/components/cta";
import { scrollToBooking } from "./schedule-request";
import { EventRow } from "@/components/events/event-row";
import { DatePicker } from "@/components/reservation/date-picker";
import { DialogPhotoClose } from "@/components/reservation/dialog-photo-close";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CELEBRATION_WINDOW_DAYS, toParkEvent, type CelebrationScheduleData, type ParkEventData } from "@/lib/park-events";
import { dateKey, nextDays } from "@/lib/sauna";
import { cn } from "@/lib/utils";
import { AvailabilityCount } from "./availability-count";
import { bookedDay } from "./booked-day";
import { SCHEDULE_DAY_CARD, ScheduleDayCards } from "./schedule-day-cards";

const PREVIEW_LIMIT = 2;
const PRIVATE_EVENT = "Privatus renginys";
const DATE_LABEL = new Intl.DateTimeFormat("lt-LT", { dateStyle: "long" });

function EventAvailability({ event }: { event: ParkEventData }) {
  if (event.spotsLeft === undefined) return null;
  return <AvailabilityCount free={event.spotsLeft} capacity={event.capacity} binary />;
}

function EventDayPreview({ events, privateDay, booked, detailed }: { events: ParkEventData[]; privateDay: boolean; booked?: string; detailed: boolean }) {
  return (
    <>
      <span className={cn("@container block", detailed && "@lg/schedule:hidden")}>
        <span className="block divide-y divide-line text-calendar-status">
          {events.slice(0, PREVIEW_LIMIT).map((event) => (
            <span key={event.key} className="flex flex-wrap items-center justify-center gap-x-1 py-0.5">
              <span className="font-medium whitespace-nowrap tabular-nums">{event.time}</span>
              <EventAvailability event={event} />
            </span>
          ))}
          {events.length > PREVIEW_LIMIT ? <span className="block py-0.5">+{events.length - PREVIEW_LIMIT}</span> : null}
          {privateDay ? <span className="block py-0.5 font-bold wrap-anywhere">Privatus</span> : null}
          {booked ? <span className="block py-0.5 font-bold wrap-anywhere">{booked}</span> : null}
        </span>
      </span>
      {detailed && events.length > PREVIEW_LIMIT ? (
        <span className="hidden text-micro @lg/schedule:block">+{events.length - PREVIEW_LIMIT}</span>
      ) : null}
    </>
  );
}

export function CelebrationSchedule({ data }: { data: CelebrationScheduleData }) {
  const days = useMemo(() => nextDays(data.today, CELEBRATION_WINDOW_DAYS), [data.today]);
  const eventsByDate = useMemo(() => {
    const grouped = new Map<string, ParkEventData[]>();
    for (const event of data.events) {
      const group = grouped.get(event.date);
      if (group) group.push(event);
      else grouped.set(event.date, [event]);
    }
    return grouped;
  }, [data.events]);
  const privateDates = useMemo(() => new Set(data.privateDates), [data.privateDates]);
  // Space hires staff entered (ADR-0161): the day shows what is taken; a day with nothing left cannot be priced.
  const bookedOn = (key: string) => bookedDay(data.bookedSpaces, key);
  const hasEntries = (key: string) => eventsByDate.has(key) || privateDates.has(key) || bookedOn(key) !== null;
  const [selected, setSelected] = useState(() => days.find((day) => hasEntries(dateKey(day))) ?? days[0]);
  const [open, setOpen] = useState(false);
  const [openedEntry, setOpenedEntry] = useState<string>();
  const calendar = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const selectedDay = dateKey(selected);
  const events = (eventsByDate.get(selectedDay) ?? []).filter(({ key }) => openedEntry === undefined || key === openedEntry);
  const showPrivate = privateDates.has(selectedDay) && (openedEntry === undefined || openedEntry === "private");
  const selectedBooked = bookedOn(selectedDay);
  const showBooked = selectedBooked !== null && (openedEntry === undefined || openedEntry === "booked");
  const dialogTitle = openedEntry === "private" ? PRIVATE_EVENT : openedEntry === "booked" && selectedBooked ? selectedBooked.title : "Dienos renginiai";

  // A free day goes straight to the page's calculator (ADR-0147); a day with events opens them, with the same option inside.
  const { requestDate } = useCelebrationDate();
  const priceAfterClose = useRef(false);
  function priceDay(key: string) {
    requestDate(key);
    scrollToBooking();
  }

  function showDay(date: Date, entry?: string, trigger?: HTMLButtonElement) {
    setSelected(date);
    const key = dateKey(date);
    if (!hasEntries(key)) return priceDay(key);
    opener.current = trigger ?? calendar.current?.querySelector<HTMLButtonElement>(`button[data-date="${key}"]`) ?? null;
    setOpenedEntry(entry);
    setOpen(true);
  }

  return (
    <div ref={calendar} className="@container/schedule min-w-0 space-y-5">
      <p className="text-sm text-copy">Pasirink laisvą dieną, ir skaičiuoklė perims ją kaip šventės datą. Renginių dienos atidaro jų informaciją; privačios šventės ir užimtos erdvės pažymėtos atskirai.</p>
      <DatePicker days={days} selected={selected} onSelect={showDay} initialView="calendar" dayDetails={(date, view) => {
        const key = dateKey(date);
        const entries = eventsByDate.get(key) ?? [];
        const privateDay = privateDates.has(key);
        const booked = bookedOn(key);
        if (!entries.length && !privateDay && !booked) return { label: "Renginių nėra", available: false };

        const labels = entries.map(({ title, time, spotsLeft }) =>
          [time, title, spotsLeft === undefined ? null : `Liko vietų: ${spotsLeft}`].filter(Boolean).join(" · "));
        if (privateDay) labels.push(PRIVATE_EVENT);
        if (booked) labels.push(booked.detail);
        return {
          label: labels.join(". "),
          available: true,
          opensDialog: true,
          indicator: <EventDayPreview events={entries} privateDay={privateDay} booked={booked?.title} detailed={view === "calendar"} />,
          actions: view === "calendar" ? (
            <ScheduleDayCards>
              {entries.slice(0, PREVIEW_LIMIT).map((event) => (
                <button key={event.key} type="button" aria-haspopup="dialog" className={SCHEDULE_DAY_CARD}
                  onClick={(click) => showDay(date, event.key, click.currentTarget)}>
                  <span className="block tabular-nums">{event.time}</span>
                  <span className="line-clamp-2 font-bold wrap-anywhere">{event.title}</span>
                  {event.spotsLeft === undefined ? null : (
                    <span className="block">
                      <span className="sr-only">Liko vietų: </span>
                      <EventAvailability event={event} />
                    </span>
                  )}
                </button>
              ))}
              {privateDay ? (
                <button type="button" aria-haspopup="dialog" className={cn(SCHEDULE_DAY_CARD, "font-bold wrap-anywhere")}
                  onClick={(click) => showDay(date, "private", click.currentTarget)}>
                  {PRIVATE_EVENT}
                </button>
              ) : null}
              {booked ? (
                <button type="button" aria-haspopup="dialog" className={cn(SCHEDULE_DAY_CARD, "font-bold wrap-anywhere")}
                  onClick={(click) => showDay(date, "booked", click.currentTarget)}>
                  {booked.title}
                </button>
              ) : null}
            </ScheduleDayCards>
          ) : undefined,
        };
      }} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false}
          className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-3xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // "Skaičiuoti šios dienos kainą": hand the day over once the dialog has gone (its scroll lock would stop the scroll).
            if (priceAfterClose.current) {
              priceAfterClose.current = false;
              priceDay(selectedDay);
              return;
            }
            opener.current?.focus({ preventScroll: true });
          }}>
          <DialogPhotoClose />
          <header className="shrink-0 space-y-1 border-b border-line p-5 pr-16 sm:p-6 sm:pr-18">
            <DialogTitle className="font-display text-heading">{dialogTitle}</DialogTitle>
            <DialogDescription>{DATE_LABEL.format(selected)}</DialogDescription>
          </header>
          {events.length || (showPrivate && openedEntry !== "private") || showBooked ? (
            <div className="min-h-0 space-y-3 overflow-y-auto p-5 sm:p-6">
              {events.map((event) => <EventRow key={event.key} event={toParkEvent(event)} />)}
              {showPrivate && openedEntry !== "private" ? <p className="border border-line bg-foam p-3 text-sm font-bold">{PRIVATE_EVENT}</p> : null}
              {showBooked ? <p className="border border-line bg-foam p-3 text-sm font-bold">{selectedBooked.detail}</p> : null}
            </div>
          ) : null}
          {/* Park events don't take the day for a private celebration; a private one or a day with every space hired does. */}
          {privateDates.has(selectedDay) || selectedBooked?.full ? null : (
            <div className="shrink-0 border-t border-line p-5 sm:p-6">
              <Cta tone="dark" small className="w-full" onClick={() => {
                priceAfterClose.current = true;
                setOpen(false);
              }}>
                Skaičiuoti šios dienos kainą
              </Cta>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
