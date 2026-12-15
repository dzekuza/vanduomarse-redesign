"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { AdminToolbar, AdminToolbarGroup } from "../admin-toolbar";
import { SaunaSelect } from "../sauna/sauna-select";
import { daysFrom, saunaBusyAt, saunaSessionAt } from "@/lib/admin/occupancy";
import { formatDay } from "@/lib/admin/format";
import { formatHour } from "@/lib/sauna";
import { seatsLabel } from "@/lib/admin/calendar-entries";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const startOfToday = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const LEGEND = [
  { swatch: "bg-lake", label: "Pirties seansas" },
  { swatch: "bg-lake/55", label: "Nepaskelbtas seansas" },
  { swatch: "bg-ink", label: "Privatus užsakymas" },
  { swatch: "bg-rust/85", label: "Privatus užsakymas, laukia patvirtinimo" },
  { swatch: "border bg-card", label: "Laisva" },
];

/**
 * What a Pirtininkas sees at /admin/kalendorius: one sauna's hours as a day or week, with its sessions and private
 * bookings and nothing else (no cabins, events, spaces or customer details; ADR-0186). Read-only: sessions are edited on Pirtys.
 */
export function PirtisCalendar() {
  const { saunas, events, programs, saunaBusy } = useAdmin();
  const [saunaId, setSaunaId] = useState(() => (saunas.find((s) => s.active) ?? saunas[0])?.id ?? "");
  const sauna = saunas.find((s) => s.id === saunaId) ?? saunas[0];
  const mobile = useIsMobile();
  const span = mobile ? 1 : 7;
  const [start, setStart] = useState(startOfToday);
  const days = daysFrom(start, span);
  const shift = (dir: 1 | -1) => setStart((s) => new Date(s.getFullYear(), s.getMonth(), s.getDate() + dir * span));

  if (!sauna) {
    return (
      <AdminPage title="Kalendorius" description="Pirties seansai ir privatūs užsakymai.">
        <p className="text-sm text-muted-foreground">Pirčių dar nėra.</p>
      </AdminPage>
    );
  }

  const { openHour, closeHour } = sauna.rates;
  const hours = Array.from({ length: closeHour - openHour }, (_, i) => openHour + i);
  const cols = span === 1 ? "grid-cols-[4rem_minmax(0,1fr)]" : "grid-cols-[4rem_repeat(7,minmax(0,1fr))]";
  const inSauna = { id: sauna.id, saunas };

  return (
    <AdminPage title="Kalendorius" description="Pirties seansai ir privatūs užsakymai: matote, kada pirtis užimta ir kada laisva. Seansus kuriate ir keičiate skiltyje Pirtis.">
      <AdminToolbar>
        <AdminToolbarGroup>
          <Button variant="outline" size="icon" className="size-11" aria-label="Ankstesnis laikotarpis" onClick={() => shift(-1)}>
            <CaretLeftIcon size={18} />
          </Button>
          <Button variant="outline" className="min-h-11" onClick={() => setStart(startOfToday())}>
            Šiandien
          </Button>
          <Button variant="outline" size="icon" className="size-11" aria-label="Kitas laikotarpis" onClick={() => shift(1)}>
            <CaretRightIcon size={18} />
          </Button>
          <p className="min-w-40 text-sm font-medium">{span === 1 ? formatDay(days[0]) : `${formatDay(days[0])} - ${formatDay(days[span - 1])}`}</p>
        </AdminToolbarGroup>
        <AdminToolbarGroup>
          <SaunaSelect value={sauna.id} onChange={setSaunaId} className="min-h-11 w-full sm:w-56" />
        </AdminToolbarGroup>
      </AdminToolbar>

      <Card className="py-0">
        <CardContent className="overflow-x-auto p-0">
          <div className={cn("grid border-l border-t text-xs", cols, span > 1 && "min-w-160")}>
            <div className="border-r border-b bg-muted" />
            {days.map((d) => (
              <div key={d} className="border-r border-b bg-muted px-2 py-2 font-normal">{formatDay(d)}</div>
            ))}
            {hours.map((hour) => (
              <div key={hour} className="contents">
                <div className="flex items-start justify-end border-r border-b px-2 py-2 text-muted-foreground tabular-nums">{formatHour(hour)}</div>
                {days.map((day) => {
                  const busy = saunaBusyAt(saunaBusy, sauna.id, day, hour);
                  if (busy) {
                    return (
                      <div key={day} className={cn("min-h-11 border-r border-b px-2 py-1 text-foam", busy.status === "laukia" ? "bg-rust/85" : "bg-ink")}>
                        {hour === busy.startHour ? (
                          <>
                            <span className="block truncate font-normal">Privatus užsakymas</span>
                            <span className="block truncate opacity-75">{busy.status === "laukia" ? "Laukia patvirtinimo" : `${formatHour(busy.startHour)}-${formatHour(busy.startHour + busy.hours)}`}</span>
                          </>
                        ) : (
                          <span className="sr-only">Privatus užsakymas</span>
                        )}
                      </div>
                    );
                  }
                  const session = saunaSessionAt(events, programs, day, hour, inSauna, true);
                  if (session) {
                    const first = hour === Number(session.time.slice(0, 2));
                    return (
                      <div key={day} className={cn("min-h-11 border-r border-b px-2 py-1 text-foam", session.published ? "bg-lake" : "bg-lake/55")}>
                        {first ? (
                          <>
                            <span className="block truncate font-normal">{session.title}</span>
                            <span className="block truncate opacity-75">{session.published ? seatsLabel(session) : "Nepaskelbtas"}</span>
                          </>
                        ) : (
                          <span className="sr-only">{session.title}</span>
                        )}
                      </div>
                    );
                  }
                  return <div key={day} className="min-h-11 border-r border-b" aria-label={`${formatDay(day)} ${formatHour(hour)}, laisva`} />;
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {LEGEND.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span className={cn("size-3 rounded-sm", item.swatch)} aria-hidden /> {item.label}
          </li>
        ))}
      </ul>
    </AdminPage>
  );
}
