import type { ReservationDayDetails } from "@/components/reservation/day-cell";
import type { SessionRow } from "@/lib/reservation";
import { AvailabilityCount, SeatsMeter } from "./availability-count";

export const SESSION_PREVIEW_LIMIT = 2;

export function SaunaSessionDayIndicator({ rows, onInk }: { rows: SessionRow[]; onInk?: boolean }) {
  const remaining = rows.length - SESSION_PREVIEW_LIMIT;
  return (
    <span className="@container block">
      <span className="block divide-y divide-line text-calendar-status">
        {rows.slice(0, SESSION_PREVIEW_LIMIT).map(({ key, time, maxPeople, capacity, registration }) => (
          <span key={key} className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 py-0.5">
            <span className="font-medium whitespace-nowrap tabular-nums">{time.split("-")[0]}</span>
            {/* Not binary: 1–2 places left turn orange (owner), 0 is "Pilna" in red. */}
            <AvailabilityCount free={maxPeople} capacity={capacity} words onInk={onInk} unlimited={registration} />
            {capacity ? <SeatsMeter free={maxPeople} capacity={capacity} onInk={onInk} className="mt-0.5 basis-full" /> : null}
          </span>
        ))}
        {remaining > 0 ? <span className="block pt-0.5 text-center tabular-nums">+{remaining}</span> : null}
      </span>
    </span>
  );
}

export function saunaSessionDayDetails(rows: SessionRow[], onInk = false): ReservationDayDetails {
  // A day with no session can't be picked (greyed out like a full day), so the calendar never leads to "Seansų nėra".
  if (!rows.length) return { label: "Seansų nėra", available: false, disabled: true };

  return {
    label: rows.map(({ time, title, seats }) => `${time} · ${title} · ${seats}`).join(". "),
    available: rows.some(({ maxPeople }) => maxPeople > 0),
    indicator: <SaunaSessionDayIndicator rows={rows} onInk={onInk} />,
  };
}

/** The key under a session calendar, one small line: the start time and the person icon with the free places. */
export function SessionSeatsKey() {
  return (
    <p aria-label="Kaip skaityti kalendorių" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-micro tracking-normal text-copy">
      <span><span className="font-medium text-ink tabular-nums">17:00</span> pradžia</span>
      <span className="flex items-center gap-0.5"><AvailabilityCount free={10} binary words /> laisvos vietos</span>
    </p>
  );
}
