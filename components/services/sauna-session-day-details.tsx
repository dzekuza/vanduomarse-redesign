import type { ReservationDayDetails } from "@/components/reservation/day-cell";
import type { SessionRow } from "@/lib/reservation";
import { AvailabilityCount, SeatsMeter } from "./availability-count";

export const SESSION_PREVIEW_LIMIT = 2;

/** What a day cell shows of a session or lesson: its start and free places. */
export type DaySlot = Pick<SessionRow, "key" | "time" | "maxPeople" | "capacity" | "registration">;

export function SaunaSessionDayIndicator({ rows, onInk }: { rows: DaySlot[]; onInk?: boolean }) {
  const remaining = rows.length - SESSION_PREVIEW_LIMIT;
  return (
    <span className="@container block">
      <span className="block divide-y divide-line text-calendar-seats">
        {rows.slice(0, SESSION_PREVIEW_LIMIT).map(({ key, time, maxPeople, capacity, registration }) => (
          <span key={key} className="flex flex-col items-center gap-0.5 py-0.5">
            <span className="font-medium whitespace-nowrap tabular-nums">{time.split("-")[0]}</span>
            {/* The start time, and under it "Liko 12" (owner); not binary: 1-2 places left turn orange, 0 is "Pilna" in red. */}
            <AvailabilityCount free={maxPeople} capacity={capacity} left onInk={onInk} unlimited={registration} />
            {capacity ? <SeatsMeter free={maxPeople} capacity={capacity} onInk={onInk} className="mt-0.5" /> : null}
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
