import { seatsLabel } from "@/lib/admin/calendar-entries";
import { formatDay } from "@/lib/admin/format";
import { saunaBusyAt, saunaSessionAt } from "@/lib/admin/occupancy";
import type { ManagedEvent, SaunaBusySlot } from "@/lib/admin/types";
import { formatHour, type Sauna } from "@/lib/sauna";
import type { SaunaProgram } from "@/lib/sauna-programs";
import { cn } from "@/lib/utils";

const CELL = "h-11 overflow-hidden border-r border-b px-2 py-1";

/** One sauna needs a narrow day column; several side by side need a wide one. */
const ONE_SAUNA_WIDTH = "w-[calc((100cqw-4rem)/2)] @xl:w-[calc((100cqw-4rem)/4)] @2xl:w-[calc((100cqw-4rem)/7)]";
const ALL_SAUNAS_WIDTH = "w-[calc(100cqw-4rem)] @xl:w-[calc((100cqw-4rem)/2)] @4xl:w-[calc((100cqw-4rem)/3)]";

interface PirtisDayColumnProps {
  day: string;
  hours: readonly number[];
  /** The saunas shown, one lane each. */
  lanes: readonly Sauna[];
  saunas: readonly Sauna[];
  events: readonly ManagedEvent[];
  programs: readonly SaunaProgram[];
  saunaBusy: readonly SaunaBusySlot[];
}

type CellProps = Omit<PirtisDayColumnProps, "hours" | "lanes"> & { sauna: Sauna; hour: number };

/** One sauna's hour. Carries `data-day` / `data-hour` / `data-sauna` for the calendar's right-click menu. */
function HourCell({ day, hour, sauna, saunas, events, programs, saunaBusy }: CellProps) {
  const cell = { "data-day": day, "data-hour": hour, "data-sauna": sauna.id };
  const busy = saunaBusyAt(saunaBusy, sauna.id, day, hour);
  if (busy) {
    return (
      <div {...cell} className={cn(CELL, "text-foam", busy.status === "laukia" ? "bg-rust/85" : "bg-ink")}>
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
  const session = saunaSessionAt(events, programs, day, hour, { id: sauna.id, saunas }, true);
  if (session) {
    return (
      <div {...cell} className={cn(CELL, "text-foam", session.published ? "bg-lake" : "bg-lake/55")}>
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
  const closed = hour < sauna.rates.openHour || hour >= sauna.rates.closeHour;
  return <div {...cell} className={cn(CELL, closed && "bg-muted")} aria-label={`${formatDay(day)} ${formatHour(hour)}, ${sauna.name}, ${closed ? "nedirba" : "laisva"}`} />;
}

/** One day of the Pirtininkas calendar, split into a lane per shown sauna. */
export function PirtisDayColumn({ hours, lanes, ...props }: PirtisDayColumnProps) {
  const split = lanes.length > 1;
  return (
    <div data-column className={cn("shrink-0 snap-start", split ? ALL_SAUNAS_WIDTH : ONE_SAUNA_WIDTH)}>
      <div data-day={props.day} className={cn("overflow-hidden border-r bg-muted px-2 py-2 leading-tight", split ? "h-8 truncate" : "h-16 border-b")}>
        {formatDay(props.day)}
      </div>
      <div className="flex">
        {lanes.map((sauna) => (
          <div key={sauna.id} className="min-w-0 flex-1">
            {split ? <div className="h-8 truncate border-r border-b bg-muted px-2 py-1 text-muted-foreground">{sauna.name}</div> : null}
            {hours.map((hour) => (
              <HourCell key={hour} {...props} sauna={sauna} hour={hour} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
