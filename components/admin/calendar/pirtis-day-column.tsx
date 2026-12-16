import { seatsLabel } from "@/lib/admin/calendar-entries";
import { formatDay } from "@/lib/admin/format";
import { saunaBusyAt, saunaSessionAt } from "@/lib/admin/occupancy";
import type { ManagedEvent, SaunaBusySlot } from "@/lib/admin/types";
import { formatHour, type Sauna } from "@/lib/sauna";
import type { SaunaProgram } from "@/lib/sauna-programs";
import { cn } from "@/lib/utils";

const CELL = "h-11 overflow-hidden border-r border-b px-2 py-1";

interface PirtisDayColumnProps {
  day: string;
  hours: readonly number[];
  saunaId: string;
  saunas: readonly Sauna[];
  events: readonly ManagedEvent[];
  programs: readonly SaunaProgram[];
  saunaBusy: readonly SaunaBusySlot[];
}

/** One day of the Pirtininkas calendar. Cells carry `data-day` / `data-hour` for the calendar's right-click menu. */
export function PirtisDayColumn({ day, hours, saunaId, saunas, events, programs, saunaBusy }: PirtisDayColumnProps) {
  return (
    <div data-column className="w-[calc((100cqw-4rem)/2)] shrink-0 snap-start @xl:w-[calc((100cqw-4rem)/4)] @2xl:w-[calc((100cqw-4rem)/7)]">
      <div data-day={day} className="h-16 overflow-hidden border-r border-b bg-muted px-2 py-2 leading-tight">{formatDay(day)}</div>
      {hours.map((hour) => {
        const cell = { "data-day": day, "data-hour": hour };
        const busy = saunaBusyAt(saunaBusy, saunaId, day, hour);
        if (busy) {
          return (
            <div key={hour} {...cell} className={cn(CELL, "text-foam", busy.status === "laukia" ? "bg-rust/85" : "bg-ink")}>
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
        const session = saunaSessionAt(events, programs, day, hour, { id: saunaId, saunas }, true);
        if (session) {
          return (
            <div key={hour} {...cell} className={cn(CELL, "text-foam", session.published ? "bg-lake" : "bg-lake/55")}>
              {hour === Number(session.time.slice(0, 2)) ? (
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
        return <div key={hour} {...cell} className={CELL} aria-label={`${formatDay(day)} ${formatHour(hour)}, laisva`} />;
      })}
    </div>
  );
}
