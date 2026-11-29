import { formatEur } from "@/lib/admin/format";
import type { GroupLine } from "@/lib/admin/sauna-group-booking";
import { hoursLabel } from "@/lib/sauna";

interface SaunaGroupLinesProps {
  lines: readonly GroupLine[];
  /** What each row is charged (after "Kita kaina" and a discount), same order as `lines`. */
  totals: readonly number[];
}

/** The rows a several-sauna reservation makes (ADR-0151): each sauna, its share of the party and its own price. */
export function SaunaGroupLines({ lines, totals }: SaunaGroupLinesProps) {
  return (
    <div className="space-y-1 rounded-lg border border-border px-3 py-2 sm:col-span-2">
      <p className="text-sm font-medium">
        Bus sukurtos {lines.length} rezervacijos
      </p>
      <ul className="space-y-1">
        {lines.map((line, i) => (
          <li
            key={line.sauna.id}
            className="flex items-baseline justify-between gap-3 text-xs"
          >
            <span className="min-w-0 truncate">
              {line.sauna.name} · {hoursLabel(line.hours)} · {line.guests} žm.
              {line.extras.length
                ? ` · ${line.extras.map((x) => x.upsell.name).join(", ")}`
                : ""}
            </span>
            <span className="shrink-0 tabular-nums">
              {formatEur(totals[i] ?? line.subtotal)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
