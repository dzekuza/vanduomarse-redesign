import {
  CalendarBlankIcon,
  CoinsIcon,
  ReceiptIcon,
  TicketIcon,
} from "@phosphor-icons/react";
import { StatCard } from "./stat-card";
import { formatEur } from "@/lib/admin/format";
import {
  changePercent,
  type SalesStats as Stats,
} from "@/lib/admin/sales-stats";

const compare = (now: number, before: number | undefined): string => {
  if (before === undefined) return "Visas pasirinktas laikotarpis";
  const pct = changePercent(now, before);
  return pct === null
    ? "Ankstesniame laikotarpyje pardavimų nebuvo"
    : `${pct > 0 ? "+" : ""}${pct}% prieš ankstesnį laikotarpį`;
};

const monthHint = (now: number, before: number): string => {
  const pct = changePercent(now, before);
  return pct === null
    ? "Praeitą mėnesį pardavimų nebuvo"
    : `${pct > 0 ? "+" : ""}${pct}% prieš praeitą mėnesį`;
};

/** KPI cards: revenue, this month's sales (against last month), number of sales and season passes sold (count and amount), with change against the previous period when a range is set. */
export function SalesStats({ stats }: { stats: Stats }) {
  const { current, previous } = stats;
  return (
    <div className="space-y-4">
      {stats.couponsSold > 0 ? (
        <p className="text-sm text-muted-foreground">
          Parduota kuponų už {formatEur(stats.couponsSold)}: į pajamas
          neįtraukta, nes panaudoti jie jau skaičiuojami per rezervacijas.
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Pajamos"
          value={formatEur(current.revenue)}
          hint={compare(current.revenue, previous?.revenue)}
          icon={CoinsIcon}
        />
        <StatCard
          label="Šį mėnesį"
          value={formatEur(stats.thisMonth.revenue)}
          hint={monthHint(stats.thisMonth.revenue, stats.lastMonth.revenue)}
          icon={CalendarBlankIcon}
        />
        <StatCard
          label="Pardavimų skaičius"
          value={String(current.count)}
          hint={compare(current.count, previous?.count)}
          icon={ReceiptIcon}
        />
        <StatCard
          label="Abonementų skaičius"
          value={String(current.subscriptions)}
          hint={`Pardavimų suma ${formatEur(current.subscriptionRevenue)}`}
          icon={TicketIcon}
        />
      </div>
    </div>
  );
}
