import type { ReactNode } from "react";

export interface BookingSummaryLine {
  id: string;
  title: string;
  /** What exactly, and when: one or two short lines under the title. */
  detail?: ReactNode;
  amount: ReactNode;
}

/**
 * What the visitor is booking, one row per item: the title and its details on the left, the price on the right. The same list
 * on every booking summary (the quads package panel, the sauna and cabin panels, /rezervacija), above "Iš viso, su PVM".
 */
export function BookingSummaryLines({ kicker, lines }: { kicker?: string; lines: readonly BookingSummaryLine[] }) {
  if (lines.length === 0) return null;
  return (
    <div className="space-y-3">
      {kicker ? <p className="text-micro uppercase text-copy">{kicker}</p> : null}
      <ul className="space-y-2">
        {lines.map((line) => (
          <li key={line.id} className="flex items-start justify-between gap-3 text-xs">
            <span className="min-w-0">
              <span className="block font-bold">{line.title}</span>
              {line.detail ? <span className="block text-copy">{line.detail}</span> : null}
            </span>
            <span className="shrink-0 font-bold tabular-nums">{line.amount}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
