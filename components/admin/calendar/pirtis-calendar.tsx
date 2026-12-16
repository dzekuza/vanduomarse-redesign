"use client";

import { CaretLeftIcon, CaretRightIcon, FireIcon, PlusIcon } from "@phosphor-icons/react";
import { useState, type SyntheticEvent } from "react";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { AdminToolbar, AdminToolbarGroup } from "../admin-toolbar";
import { SaunaSelect } from "../sauna/sauna-select";
import { EventDialog } from "../events/event-dialog";
import { PirtisDayColumn } from "./pirtis-day-column";
import { daysFrom, saunaBusyAt } from "@/lib/admin/occupancy";
import { formatDay, parseDay } from "@/lib/admin/format";
import { dateKey, formatHour } from "@/lib/sauna";
import { useDayStrip } from "@/hooks/use-day-strip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuTrigger } from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";

/** The day, and the hour if any, that a new session starts from. */
interface Slot {
  day?: string;
  hour?: number;
}

const dayFromToday = (offset: number) => {
  const d = new Date();
  return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset));
};

const slotLabel = ({ day, hour }: Slot) => (day ? `${formatDay(day)}${hour === undefined ? "" : `, ${formatHour(hour)}`}` : "Pirties seansas");

const LEGEND = [
  { swatch: "bg-lake", label: "Pirties seansas" },
  { swatch: "bg-lake/55", label: "Nepaskelbtas seansas" },
  { swatch: "bg-ink", label: "Privatus užsakymas" },
  { swatch: "bg-rust/85", label: "Privatus užsakymas, laukia patvirtinimo" },
  { swatch: "border bg-card", label: "Laisva" },
];

/**
 * What a Pirtininkas sees at /admin/kalendorius: one sauna's hours in a sideways-scrolled strip of days, with its
 * sessions and private bookings and nothing else (no cabins, events, spaces or customer details; ADR-0186). A new
 * session starts from the right-click / long-press menu or the toolbar button; existing ones are edited on Pirtys.
 */
export function PirtisCalendar() {
  const { saunas, events, programs, saunaBusy } = useAdmin();
  const [saunaId, setSaunaId] = useState(() => (saunas.find((s) => s.active) ?? saunas[0])?.id ?? "");
  const sauna = saunas.find((s) => s.id === saunaId) ?? saunas[0];
  const { ref, range, shown, onScroll, scrollByDays, scrollToToday } = useDayStrip();
  const [target, setTarget] = useState<Slot>({});
  const [creating, setCreating] = useState<Slot | null>(null);

  if (!sauna) {
    return (
      <AdminPage title="Kalendorius" description="Pirties seansai ir privatūs užsakymai.">
        <p className="text-sm text-muted-foreground">Pirčių dar nėra.</p>
      </AdminPage>
    );
  }

  const { openHour, closeHour } = sauna.rates;
  const hours = Array.from({ length: closeHour - openHour }, (_, i) => openHour + i);
  const days = daysFrom(parseDay(dayFromToday(range.from)), range.to - range.from);
  const firstDay = dayFromToday(shown.first);
  const lastDay = dayFromToday(shown.first + shown.count - 1);
  const taken = target.day !== undefined && target.hour !== undefined && !!saunaBusyAt(saunaBusy, sauna.id, target.day, target.hour);
  // Runs before the menu opens: on right-click, and on touch before the long-press timer fires.
  const aim = (e: SyntheticEvent) => {
    const cell = (e.target as Element).closest<HTMLElement>("[data-day]");
    const hour = cell?.dataset.hour;
    setTarget({ day: cell?.dataset.day, hour: hour === undefined ? undefined : Number(hour) });
  };

  return (
    <AdminPage title="Kalendorius" description="Pirties seansai ir privatūs užsakymai. Naują seansą pridėkite paspaudę langelį dešiniuoju pelės klavišu (telefone palaikykite pirštą); keičiami seansai skiltyje Pirtis.">
      <AdminToolbar>
        <AdminToolbarGroup>
          <Button variant="outline" size="icon" className="size-11" aria-label="Ankstesnis laikotarpis" onClick={() => scrollByDays(-shown.count)}>
            <CaretLeftIcon size={18} />
          </Button>
          <Button variant="outline" className="min-h-11" onClick={scrollToToday}>
            Šiandien
          </Button>
          <Button variant="outline" size="icon" className="size-11" aria-label="Kitas laikotarpis" onClick={() => scrollByDays(shown.count)}>
            <CaretRightIcon size={18} />
          </Button>
          <p className="min-w-40 text-sm font-medium">{firstDay === lastDay ? formatDay(firstDay) : `${formatDay(firstDay)} - ${formatDay(lastDay)}`}</p>
        </AdminToolbarGroup>
        <AdminToolbarGroup>
          <SaunaSelect value={sauna.id} onChange={setSaunaId} className="min-h-11 w-full sm:w-56" />
          <Button className="min-h-11" onClick={() => setCreating({ day: shown.first <= 0 && shown.first + shown.count > 0 ? dayFromToday(0) : firstDay })}>
            <PlusIcon /> Naujas seansas
          </Button>
        </AdminToolbarGroup>
      </AdminToolbar>

      <Card className="py-0">
        <CardContent className="p-0">
          <ContextMenu>
            <ContextMenuTrigger asChild>
              <div ref={ref} onScroll={onScroll} onPointerDownCapture={aim} onContextMenuCapture={aim} className="@container scrollbar-ink relative flex snap-x snap-proximity scroll-pl-16 select-none overflow-x-auto overscroll-x-contain border-t text-xs">
                <div data-labels className="sticky left-0 z-10 w-16 shrink-0 bg-card">
                  <div className="h-16 border-r border-b bg-muted" />
                  {hours.map((hour) => (
                    <div key={hour} className="flex h-11 items-start justify-end border-r border-b px-2 py-2 text-muted-foreground tabular-nums">{formatHour(hour)}</div>
                  ))}
                </div>
                {days.map((day) => (
                  <PirtisDayColumn key={day} day={day} hours={hours} saunaId={sauna.id} saunas={saunas} events={events} programs={programs} saunaBusy={saunaBusy} />
                ))}
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent collisionPadding={8}>
              <ContextMenuLabel>{slotLabel(target)}</ContextMenuLabel>
              <ContextMenuItem className="min-h-11" disabled={taken} onSelect={() => setCreating(target)}>
                <FireIcon /> {taken ? "Pirtis užimta privačiai" : "Naujas pirties seansas"}
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        </CardContent>
      </Card>

      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {LEGEND.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span className={cn("size-3 rounded-sm", item.swatch)} aria-hidden /> {item.label}
          </li>
        ))}
      </ul>

      {creating ? (
        <EventDialog
          open
          presetCategory="pirtis"
          presetDate={creating.day}
          presetTime={creating.hour === undefined ? undefined : formatHour(creating.hour)}
          presetSaunaId={sauna.id}
          onOpenChange={(o) => !o && setCreating(null)}
        />
      ) : null}
    </AdminPage>
  );
}
