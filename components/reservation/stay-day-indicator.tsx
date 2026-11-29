import { AvailabilityCount, SeatsMeter } from "@/components/services/availability-count";
import type { StayKind } from "@/lib/cabin";

const FREE_WORDS: Record<StayKind, string> = { namelis: "laisvi nameliai", kemperis: "laisvos aikštelės" };

/**
 * A cabin calendar day, read like the sauna sessions (owner): a house with the free units ("Pilna" in red when none), orange
 * with 1–2 left, and the thin bar of how many of the type are still free.
 */
export function StayDayIndicator({ free, total, kind, onInk = false }: { free: number; total?: number; kind: StayKind; onInk?: boolean }) {
  // A type without a unit count (camper pitches: no limit) is simply "Laisva" (owner).
  if (!Number.isFinite(free)) {
    return <span className={`block text-center text-calendar-status font-bold ${onInk ? "text-availability-open-on-ink" : "text-availability-open"}`}>Laisva</span>;
  }
  return (
    <span className="@container block">
      <span className="flex flex-wrap items-center justify-center text-calendar-status">
        <AvailabilityCount free={free} words unit="house" onInk={onInk} srLabel={kind === "namelis" ? "Laisvų namelių" : "Laisvų aikštelių"} />
        {total ? <SeatsMeter free={free} capacity={total} onInk={onInk} className="mt-0.5 basis-full" /> : null}
      </span>
    </span>
  );
}

/** One small line under the cabin calendar: what the house and its number mean. */
export function StayCalendarKey({ kind }: { kind: StayKind }) {
  return (
    <p className="flex flex-wrap items-center gap-1 text-micro tracking-normal text-copy">
      <AvailabilityCount free={3} words unit="house" /> {FREE_WORDS[kind]}
    </p>
  );
}
