"use client";

import {
  BuildingsIcon,
  CaretLeftIcon,
  CaretRightIcon,
  FunnelIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { AdminToolbar, AdminToolbarGroup } from "../admin-toolbar";
import { BookingSheet } from "../bookings/booking-sheet";
import { SpaceBookingSheet } from "../spaces/space-booking-sheet";
import { RentalSheet } from "../quads/rental-sheet";
import { DayAgenda } from "./day-agenda";
import { EventSheet } from "./event-sheet";
import { KindMark } from "./kind-dot";
import { DayActionsProvider, type DayAction } from "./day-menu";
import { MonthGrid } from "./month-grid";
import { EventDialog } from "../events/event-dialog";
import { NewBookingDialog } from "../bookings/new-booking-dialog";
import { NewSpaceBookingDialog } from "../spaces/new-space-booking-dialog";
import {
  CALENDAR_KINDS,
  calendarEntries,
  entriesOn,
  saunaBusyEntries,
  type CalendarEntry,
  type CalendarKind,
} from "@/lib/admin/calendar-entries";
import { parseDay } from "@/lib/admin/format";
import { hasPermission } from "@/lib/admin/permissions";
import type { ManagedEvent } from "@/lib/admin/types";
import { useInstructor } from "../instruktorius/use-instructor";
import { usePirtininkas } from "../sauna/use-pirtininkas";
import { dateKey } from "@/lib/sauna";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const monthLabel = new Intl.DateTimeFormat("lt-LT", {
  year: "numeric",
  month: "long",
});

/** A Pirtininkas starts sauna sessions only. */
const PIRTIS_ACTIONS: readonly DayAction[] = ["seansas"];
/** An Instruktorius starts group lessons only. */
const INSTRUCTOR_ACTIONS: readonly DayAction[] = ["treniruote"];
const ALL_ACTIONS: readonly DayAction[] = [
  "booking",
  "erdves",
  "seansas",
  "renginys",
];

const DESCRIPTION =
  "Renginiai, seansai ir turai su vietų užimtumu bei visos rezervacijos vienoje vietoje: pirtis, apgyvendinimas ir keturračiai. Renginio rezervacijas matysite jį atidarę.";
const PIRTIS_DESCRIPTION =
  "Pirties seansai ir privatūs užsakymai. Naują seansą pridėkite mygtuku arba paspaudę dieną dešiniuoju pelės klavišu (telefone palaikykite pirštą); atidaryti galite tik savo seansus.";

const INSTRUCTOR_DESCRIPTION =
  "Jūsų grupinės treniruotės. Naują treniruotę pridėkite mygtuku arba paspaudę dieną dešiniuoju pelės klavišu (telefone palaikykite pirštą).";

/**
 * Events and bookings of every type, as a month. The selected day drives the agenda under the grid.
 * A Pirtininkas gets the same screen with sauna sessions and private bookings only (no customers, ADR-0186) and
 * can open and edit only their own sessions. An Instruktorius gets it with their own group lessons only (ADR-0203).
 */
export function CalendarView() {
  const {
    me,
    bookings,
    stayTypes,
    quadRentals,
    quadTypes,
    events,
    externalBlocks,
    spaceBookings,
    spaces,
    saunaBusy,
  } = useAdmin();
  const { restricted: pirtininkas, mine } = usePirtininkas();
  const { restricted: instructor, instructorId, mine: ownLesson } = useInstructor();
  const restricted = pirtininkas || instructor;
  const today = dateKey(new Date());
  const [selected, setSelected] = useState(today);
  const cursor = parseDay(selected);
  const [hidden, setHidden] = useState<ReadonlySet<CalendarKind>>(new Set());
  const [openEntry, setOpenEntry] = useState<CalendarEntry | null>(null);
  const [creating, setCreating] = useState<{
    action: DayAction;
    day: string;
  } | null>(null);
  const [editingEvent, setEditingEvent] = useState<ManagedEvent | null>(null);
  const [ticketEventId, setTicketEventId] = useState<string | null>(null);

  const all = useMemo(() => {
    if (instructor)
      return calendarEntries({
        bookings: [],
        stayTypes,
        quadRentals: [],
        quadTypes,
        events: events.filter((e) => e.category === "akademija" && ownLesson(e)),
        externalBlocks: [],
        spaceBookings: [],
        spaces,
      });
    if (pirtininkas)
      return [
        ...calendarEntries({
          bookings: [],
          stayTypes,
          quadRentals: [],
          quadTypes,
          events: events.filter((e) => e.category === "pirtis"),
          externalBlocks: [],
          spaceBookings: [],
          spaces,
        }),
        ...saunaBusyEntries(saunaBusy),
      ];
    return calendarEntries({
      bookings,
      stayTypes,
      quadRentals,
      quadTypes,
      events,
      externalBlocks,
      spaceBookings,
      spaces,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ownLesson is rebuilt each render from instructorId
  }, [
    pirtininkas,
    instructor,
    instructorId,
    bookings,
    stayTypes,
    quadRentals,
    quadTypes,
    events,
    externalBlocks,
    spaceBookings,
    spaces,
    saunaBusy,
  ]);
  const visible = useMemo(
    () => all.filter((e) => !hidden.has(e.kind)),
    [all, hidden],
  );

  const selectedEntries = entriesOn(visible, selected);
  const shift = (dir: -1 | 1) => {
    setSelected(
      dateKey(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1)),
    );
  };
  const label = monthLabel.format(cursor);
  const create = (action: DayAction, day: string) => {
    setSelected(day);
    setCreating({ action: instructor ? "treniruote" : pirtininkas ? "seansas" : action, day });
  };
  // Someone else's session, or a private booking, shows as busy time but opens nothing.
  const open = (entry: CalendarEntry) => {
    const event = entry.event
      ? events.find((e) => e.id === entry.id)
      : undefined;
    if (pirtininkas && (!event || !mine(event))) return;
    if (instructor && (!event || !ownLesson(event))) return;
    setOpenEntry(entry);
  };
  const toggle = (kind: CalendarKind) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (!next.delete(kind)) next.add(kind);
      return next;
    });

  return (
    <AdminPage
      title="Kalendorius"
      description={instructor ? INSTRUCTOR_DESCRIPTION : pirtininkas ? PIRTIS_DESCRIPTION : DESCRIPTION}
    >
      <DayActionsProvider value={instructor ? INSTRUCTOR_ACTIONS : pirtininkas ? PIRTIS_ACTIONS : ALL_ACTIONS}>
        <AdminToolbar>
          <AdminToolbarGroup>
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Ankstesnis: mėnuo"
              onClick={() => shift(-1)}
            >
              <CaretLeftIcon size={18} />
            </Button>
            <p className="min-w-36 flex-1 text-center text-sm font-medium capitalize sm:flex-none">
              {label}
            </p>
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Kitas: mėnuo"
              onClick={() => shift(1)}
            >
              <CaretRightIcon size={18} />
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => setSelected(today)}
            >
              Šiandien
            </Button>
            {pirtininkas ? (
              <Button
                className="min-h-11"
                onClick={() =>
                  setCreating({ action: "seansas", day: selected })
                }
              >
                <PlusIcon /> Naujas seansas
              </Button>
            ) : null}
            {instructor ? (
              <Button
                className="min-h-11"
                disabled={!instructorId}
                onClick={() =>
                  setCreating({ action: "treniruote", day: selected })
                }
              >
                <PlusIcon /> Nauja treniruotė
              </Button>
            ) : null}
            {!restricted && hasPermission(me, "rezervacijos") ? (
              <Button
                className="min-h-11"
                onClick={() => setCreating({ action: "erdves", day: selected })}
              >
                <BuildingsIcon /> Rezervuoti erdves
              </Button>
            ) : null}
          </AdminToolbarGroup>
          {restricted ? null : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="min-h-11">
                  <FunnelIcon /> Filtrai
                  {hidden.size > 0
                    ? ` (${CALENDAR_KINDS.length - hidden.size}/${CALENDAR_KINDS.length})`
                    : ""}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                <DropdownMenuLabel>Rodyti pagal tipą</DropdownMenuLabel>
                {CALENDAR_KINDS.map((k) => (
                  <DropdownMenuCheckboxItem
                    key={k.id}
                    checked={!hidden.has(k.id)}
                    className="min-h-11"
                    // Keep the menu open so several types can be switched in one go.
                    onSelect={(e) => e.preventDefault()}
                    onCheckedChange={() => toggle(k.id)}
                  >
                    <KindMark kind={k.id} /> {k.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </AdminToolbar>

        <Card className="py-0">
          <CardContent className="p-0">
            <MonthGrid
              month={cursor}
              entries={visible}
              selected={selected}
              today={today}
              onSelect={setSelected}
              onOpen={open}
              onCreate={create}
            />
          </CardContent>
        </Card>
        {selectedEntries.length ? (
          <DayAgenda day={selected} entries={selectedEntries} onOpen={open} />
        ) : null}

        <EventSheet
          event={
            openEntry?.event
              ? (events.find((e) => e.id === openEntry.id) ?? null)
              : null
          }
          onOpenChange={(o) => !o && setOpenEntry(null)}
          onEdit={(event) => {
            setOpenEntry(null);
            setEditingEvent(event);
          }}
          onAddTicket={(event) => {
            setOpenEntry(null);
            setTicketEventId(event.id);
          }}
          showBookings={!instructor}
        />
        {ticketEventId ? (
          <NewBookingDialog
            initial={{ eventId: ticketEventId }}
            onOpenChange={(o) => !o && setTicketEventId(null)}
            onCreated={() => setTicketEventId(null)}
          />
        ) : null}
        <BookingSheet
          booking={
            openEntry?.key.startsWith("booking:")
              ? (bookings.find((b) => b.id === openEntry.id) ?? null)
              : null
          }
          onOpenChange={(o) => !o && setOpenEntry(null)}
        />
        <RentalSheet
          rental={
            openEntry?.key.startsWith("rental:")
              ? (quadRentals.find((r) => r.id === openEntry.id) ?? null)
              : null
          }
          onOpenChange={(o) => !o && setOpenEntry(null)}
        />
        <SpaceBookingSheet
          booking={
            openEntry?.key.startsWith("space:")
              ? (spaceBookings.find((s) => s.id === openEntry.id) ?? null)
              : null
          }
          onOpenChange={(o) => !o && setOpenEntry(null)}
        />
        {editingEvent ? (
          <EventDialog
            key={editingEvent.id}
            open
            event={editingEvent}
            onOpenChange={(o) => !o && setEditingEvent(null)}
          />
        ) : null}
        {creating?.action === "booking" ? (
          <NewBookingDialog
            initial={{ date: creating.day }}
            onOpenChange={(o) => !o && setCreating(null)}
            onCreated={() => setCreating(null)}
          />
        ) : null}
        {creating?.action === "erdves" ? (
          <NewSpaceBookingDialog
            date={creating.day}
            onOpenChange={(o) => !o && setCreating(null)}
          />
        ) : null}
        {creating &&
        creating.action !== "booking" &&
        creating.action !== "erdves" ? (
          <EventDialog
            key={`${creating.action}-${creating.day}`}
            open
            presetCategory={
              creating.action === "seansas"
                ? "pirtis"
                : creating.action === "treniruote"
                  ? "akademija"
                  : undefined
            }
            presetDate={creating.day}
            onOpenChange={(o) => !o && setCreating(null)}
          />
        ) : null}
      </DayActionsProvider>
    </AdminPage>
  );
}
