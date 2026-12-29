import { InfoIcon, WavesIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { CompactStepper } from "@/components/booking/stepper";
import { FilterChip } from "@/components/events/filter-chip";
import { SessionInfoLink } from "@/components/reservation/session-info-link";
import type { SessionRow } from "@/lib/reservation";
import { cn } from "@/lib/utils";
import { AvailabilityCount, SeatsMeter } from "./availability-count";
import { PriceWas } from "@/components/price-was";

/** What a card shows: a sauna session, or a wake training laid out the same way. */
export type ServiceSessionRow = Pick<SessionRow, "key" | "title" | "time" | "rate" | "regularRate" | "blocked" | "eventId" | "maxPeople" | "capacity" | "registration"> & {
  venue?: { label: string };
};

interface SaunaServiceSessionsProps<Row extends ServiceSessionRow> {
  rows: Row[];
  /** Heading over the cards. */
  label?: string;
  selectedKey?: string;
  upcoming?: { dateLabel: string; starts: string[]; onOpen: () => void };
  /** Seat stepper, shown inside the selected card. */
  quantity?: { value: number; max: number; onChange: (value: number) => void };
  familyControls?: ReactNode;
  busy: boolean;
  onSelect: (row: Row) => void;
}

/** The chosen day's sessions as cards; the selected one turns dark and holds its rate, info link and seat count. */
export function SaunaServiceSessions<Row extends ServiceSessionRow>({ rows, label = "Seansai", selectedKey, upcoming, quantity, familyControls, busy, onSelect }: SaunaServiceSessionsProps<Row>) {
  if (!rows.length) {
    return (
      <div className="space-y-2">
        <p role="status" className="text-sm text-copy">Šią dieną seansų nėra.{upcoming ? "" : " Pasirink kitą datą."}</p>
        {upcoming ? (
          <FilterChip active={false} disabled={busy} onClick={upcoming.onOpen} className="w-full flex-wrap justify-between gap-x-4 px-3 py-2 text-left">
            <span className="font-bold">Artimiausi seansai · {upcoming.dateLabel}</span>
            <span className="tabular-nums text-copy">{upcoming.starts.join(", ")}</span>
          </FilterChip>
        ) : null}
      </div>
    );
  }

  return (
    <fieldset disabled={busy} className="min-w-0">
      <legend className="mb-2 flex items-center gap-2 text-sm font-bold">
        <WavesIcon size={18} aria-hidden /> {label}
      </legend>
      <div className="grid gap-2">
        {rows.map((row) => {
          const active = row.key === selectedKey;
          return (
            <div key={row.key} className={cn("min-w-0 border", active ? "border-ink bg-ink text-dust" : "border-line")}>
              <FilterChip active={active} disabled={row.blocked} onClick={() => onSelect(row)}
                className={cn("w-full min-w-0 flex-col items-start gap-1 border-0 px-3 py-2 text-left",
                  active && "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dust",
                  row.blocked && !active && "text-copy")}>
                <span className="min-w-0 font-bold wrap-anywhere">{row.title}</span>
                {row.venue ? <span className="min-w-0 text-xs wrap-anywhere">{row.venue.label}</span> : null}
                <span className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="tabular-nums">{row.time}</span>
                  <span className="font-bold">
                    {row.regularRate ? <PriceWas>{row.regularRate}</PriceWas> : null}
                    {row.rate}
                  </span>
                </span>
              </FilterChip>
              {active && quantity && row.eventId && !row.registration ? (
                <div className="space-y-4 border-t border-line-on-ink px-3 pt-3 pb-3 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-dust [&_input:focus-visible]:border-dust [&_input:focus-visible]:ring-dust">
                  {/* Free places read like the calendar: the person icon, the count and the thin bar. */}
                  <div className="space-y-1.5">
                    <p className="flex flex-wrap items-center gap-1 text-xs text-dust/80">
                      <AvailabilityCount free={row.maxPeople} capacity={row.capacity} words onInk />
                      {/* The count already says "Laisvų vietų:" to screen readers; they only need "iš 20". */}
                      {row.maxPeople > 0 ? <span aria-hidden>{row.capacity ? `laisvų vietų iš ${row.capacity}` : "laisvų vietų"}</span> : null}
                      {row.maxPeople > 0 && row.capacity ? <span className="sr-only">iš {row.capacity}</span> : null}
                    </p>
                    {row.capacity ? <SeatsMeter free={row.maxPeople} capacity={row.capacity} onInk /> : null}
                  </div>
                  {/* "Apie seansą" on the left, the group size on the right (owner); the stepper keeps right when the row wraps. */}
                  <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                    <SessionInfoLink id={row.eventId} className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-dust underline underline-offset-4 hover:text-dust/80 focus-visible:outline-2 focus-visible:outline-dust">
                      <InfoIcon size={16} className="shrink-0" aria-hidden />
                      Apie seansą
                    </SessionInfoLink>
                    <div className="ml-auto">
                      <CompactStepper label="Žmonių" min={1} max={quantity.max} value={quantity.value} onChange={quantity.onChange} editable />
                    </div>
                  </div>
                  {familyControls}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
