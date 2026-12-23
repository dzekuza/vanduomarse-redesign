import { BookingPrice } from "@/components/booking/booking-price";
import { formatEuro } from "@/lib/coupons";
import { saleSaving, type PlanLine } from "@/lib/reservation";
import { PriceWas } from "@/components/price-was";

/** An applied discount code or gift coupon and the euros it takes off the plan. */
export interface SummaryDiscount {
  code: string;
  amount: number;
}

/** Static review reused before registration and after completing a design preview. */
export function PlanSummary({ lines, total, discount, coupon, compact = false }: { lines: PlanLine[]; total: number; discount?: SummaryDiscount; coupon?: SummaryDiscount; compact?: boolean }) {
  const reductions = [
    { label: "Nuolaida", applied: discount },
    { label: "Dovanų kuponas", applied: coupon },
  ].flatMap(({ label, applied }) => (applied && applied.amount > 0 ? [{ label, ...applied }] : []));
  const toPay = Math.round((total - reductions.reduce((sum, r) => sum + r.amount, 0)) * 100) / 100;
  const totalInLine = lines.length === 1 && reductions.length === 0;
  const saving = saleSaving(lines);
  return (
    <div className={compact ? "space-y-3" : "space-y-5"}>
      <ul className="divide-y divide-line border-y border-line">
        {lines.map((line) => (
          <li key={line.id} className={`flex items-start justify-between gap-4 ${compact ? "py-3 text-xs" : "py-4 text-sm"}`}>
            <div className={compact ? "min-w-0 space-y-1" : "min-w-0 space-y-2"}>
              <p className="font-bold">{line.title}</p>
              <p className="text-copy">{line.detail}</p>
              <p className="text-copy">{line.schedule}</p>
            </div>
            <div className="shrink-0 text-right">
              {totalInLine ? (
                <BookingPrice amount={saving > 0 ? <><PriceWas>{formatEuro(total + saving)}</PriceWas>{formatEuro(total)}</> : formatEuro(total)} />
              ) : (
                <p className="font-bold">
                  {line.regularPrice !== undefined ? <PriceWas>{formatEuro(line.regularPrice)}</PriceWas> : null}
                  {formatEuro(line.price)}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {reductions.map((r) => (
        <div key={r.label} className={`flex items-baseline justify-between gap-4 ${compact ? "text-xs" : "text-sm"}`}>
          <span>{r.label} ({r.code})</span>
          <span className="shrink-0 font-bold">−{formatEuro(r.amount)}</span>
        </div>
      ))}
      {totalInLine ? null : (
        <div className="text-right">
          <BookingPrice
            amount={saving > 0 ? <><PriceWas>{formatEuro(total + saving)}</PriceWas>{formatEuro(toPay)}</> : formatEuro(toPay)}
          />
        </div>
      )}
    </div>
  );
}
