"use client";

import { BuildingsIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { AdminTabsList, AdminToolbar, AdminToolbarGroup } from "../admin-toolbar";
import { BookingSheet } from "../bookings/booking-sheet";
import { SpaceBookingSheet } from "../spaces/space-booking-sheet";
import { RentalSheet } from "../quads/rental-sheet";
import { DayAgenda } from "./day-agenda";
import { DayView } from "./day-view";
import { EventSheet } from "./event-sheet";
import { KindMark } from "./kind-dot";
import type { DayAction } from "./day-menu";
import { MonthGrid } from "./month-grid";
import { WeekView } from "./week-view";
import { EventDialog } from "../events/event-dialog";
import { NewBookingDialog } from "../bookings/new-booking-dialog";
import { NewSpaceBookingDialog } from "../spaces/new-space-booking-dialog";
import { CALENDAR_KINDS, calendarEntries, entriesOn, weekDays, type CalendarEntry, type CalendarKind } from "@/lib/admin/calendar-entries";
import { formatDay, parseDay } from "@/lib/admin/format";
import { hasPermission } from "@/lib/admin/permissions";
import type { ManagedEvent } from "@/lib/admin/types";
import { dateKey } from "@/lib/sauna";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const monthLabel = new Intl.DateTimeFormat("lt-LT", { year: "numeric", month: "long" });

type View = "menuo" | "savaite" | "diena";

const VIEWS: { id: View; label: string }[] = [
  { id: "diena", label: "Diena" },
  { id: "savaite", label: "Savaitė" },
  { id: "menuo", label: "Mėnuo" },
];

const STEP_LABEL: Record<View, string> = { menuo: "mėnuo", savaite: "savaitė", diena: "diena" };

/** Events and bookings of every type, as a day, week or month. The selected day is the cursor all three share. */
export function CalendarView() {
  const { me, bookings, stayTypes, quadRentals, quadTypes, events, externalBlocks, spaceBookings, spaces } = useAdmin();
  const today = dateKey(new Date());
  const [view, setView] = useState<View>("menuo");
  const [selected, setSelected] = useState(today);
  const cursor = parseDay(selected);
  const week = weekDays(selected);
  const [hidden, setHidden] = useState<ReadonlySet<CalendarKind>>(new Set());
  const [openEntry, setOpenEntry] = useState<CalendarEntry | null>(null);
  const [creating, setCreating] = useState<{ action: DayAction; day: string } | null>(null);
  const [editingEvent, setEditingEvent] = useState<ManagedEvent | null>(null);
  const [ticketEventId, setTicketEventId] = useState<string | null>(null);

  const all = useMemo(() => calendarEntries({ bookings, stayTypes, quadRentals, quadTypes, events, externalBlocks, spaceBookings, spaces }), [bookings, stayTypes, quadRentals, quadTypes, events, externalBlocks, spaceBookings, spaces]);
  const visible = useMemo(() => all.filter((e) => !hidden.has(e.kind)), [all, hidden]);

  const selectedEntries = entriesOn(visible, selected);
  const shift = (dir: -1 | 1) => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const d = cursor.getDate();
    const next = view === "menuo" ? new Date(y, m + dir, 1) : new Date(y, m, d + dir * (view === "savaite" ? 7 : 1));
    setSelected(dateKey(next));
  };
  const label = view === "menuo" ? monthLabel.format(cursor) : view === "savaite" ? `${formatDay(week[0])} - ${formatDay(week[6])}` : formatDay(selected);
  const create = (action: DayAction, day: string) => {
    setSelected(day);
    setCreating({ action, day });
  };
  const toggle = (kind: CalendarKind) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (!next.delete(kind)) next.add(kind);
      return next;
    });

  return (
    <AdminPage title="Kalendorius" description="Renginiai, seansai ir turai su vietų užimtumu bei visos rezervacijos vienoje vietoje: pirtis, apgyvendinimas ir keturračiai. Renginio rezervacijas matysite jį atidarę.">
      <AdminToolbar>
        <AdminToolbarGroup>
          <Button variant="outline" size="icon" className="size-11" aria-label={`Ankstesnis: ${STEP_LABEL[view]}`} onClick={() => shift(-1)}>
            <CaretLeftIcon size={18} />
          </Button>
          <p className="min-w-36 flex-1 text-center text-sm font-medium capitalize sm:flex-none">{label}</p>
          <Button variant="outline" size="icon" className="size-11" aria-label={`Kitas: ${STEP_LABEL[view]}`} onClick={() => shift(1)}>
            <CaretRightIcon size={18} />
          </Button>
          <Button variant="outline" className="min-h-11" onClick={() => setSelected(today)}>
            Šiandien
          </Button>
          {hasPermission(me, "rezervacijos") ? (
            <Button className="min-h-11" onClick={() => setCreating({ action: "erdves", day: selected })}>
              <BuildingsIcon /> Rezervuoti erdves
            </Button>
          ) : null}
          <Tabs value={view} onValueChange={(v) => setView(v as View)}>
            <AdminTabsList>
              {VIEWS.map((v) => (
                <TabsTrigger key={v.id} value={v.id} className="min-h-11 px-4">
                  {v.label}
                </TabsTrigger>
              ))}
            </AdminTabsList>
          </Tabs>
        </AdminToolbarGroup>
        <AdminToolbarGroup role="group" aria-label="Rodyti pagal tipą">
          {CALENDAR_KINDS.map((k) => (
            <Button key={k.id} variant="outline" size="sm" aria-pressed={!hidden.has(k.id)} onClick={() => toggle(k.id)} className={cn("min-h-11", hidden.has(k.id) && "text-muted-foreground line-through")}>
              <KindMark kind={k.id} /> {k.label}
            </Button>
          ))}
        </AdminToolbarGroup>
      </AdminToolbar>

      <Card className="py-0">
        <CardContent className="p-0">
          {view === "menuo" ? (
            <MonthGrid month={cursor} entries={visible} selected={selected} today={today} onSelect={setSelected} onOpen={setOpenEntry} onCreate={create} />
          ) : view === "savaite" ? (
            <WeekView day={selected} entries={visible} today={today} onSelect={setSelected} onOpen={setOpenEntry} onCreate={create} />
          ) : (
            <DayView day={selected} entries={entriesOn(visible, selected)} onSelect={setSelected} onOpen={setOpenEntry} onCreate={create} />
          )}
        </CardContent>
      </Card>
      {view === "menuo" && selectedEntries.length ? <DayAgenda day={selected} entries={selectedEntries} onOpen={setOpenEntry} /> : null}

      <EventSheet event={openEntry?.event ? (events.find((e) => e.id === openEntry.id) ?? null) : null} onOpenChange={(o) => !o && setOpenEntry(null)}
        onEdit={(event) => {
          setOpenEntry(null);
          setEditingEvent(event);
        }}
        onAddTicket={(event) => {
          setOpenEntry(null);
          setTicketEventId(event.id);
        }}
      />
      {ticketEventId ? (
        <NewBookingDialog initial={{ eventId: ticketEventId }} onOpenChange={(o) => !o && setTicketEventId(null)} onCreated={() => setTicketEventId(null)} />
      ) : null}
      <BookingSheet booking={openEntry?.key.startsWith("booking:") ? (bookings.find((b) => b.id === openEntry.id) ?? null) : null} onOpenChange={(o) => !o && setOpenEntry(null)} />
      <RentalSheet rental={openEntry?.key.startsWith("rental:") ? (quadRentals.find((r) => r.id === openEntry.id) ?? null) : null} onOpenChange={(o) => !o && setOpenEntry(null)} />
      <SpaceBookingSheet booking={openEntry?.key.startsWith("space:") ? (spaceBookings.find((s) => s.id === openEntry.id) ?? null) : null} onOpenChange={(o) => !o && setOpenEntry(null)} />
      {editingEvent ? <EventDialog key={editingEvent.id} open event={editingEvent} onOpenChange={(o) => !o && setEditingEvent(null)} /> : null}
      {creating?.action === "booking" ? (
        <NewBookingDialog initial={{ date: creating.day }} onOpenChange={(o) => !o && setCreating(null)} onCreated={() => setCreating(null)} />
      ) : null}
      {creating?.action === "erdves" ? <NewSpaceBookingDialog date={creating.day} onOpenChange={(o) => !o && setCreating(null)} /> : null}
      {creating && creating.action !== "booking" && creating.action !== "erdves" ? (
        <EventDialog
          key={`${creating.action}-${creating.day}`}
          open
          presetCategory={creating.action === "seansas" ? "pirtis" : undefined}
          presetDate={creating.day}
          onOpenChange={(o) => !o && setCreating(null)}
        />
      ) : null}
    </AdminPage>
  );
}
