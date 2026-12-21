import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { describeDelta, type Delta } from "@/lib/analytics/format";
import type { Metric } from "@/lib/analytics/types";
import { cn } from "cn";

const TONE: Record<Delta["tone"], string> = {
  good: "text-status-ok",
  bad: "text-status-bad",
  flat: "text-muted-foreground",
};

interface MetricCardProps {
  label: string;
  value: string;
  metric: Metric;
  /** Search position: a falling number is the good direction. */
  lowerIsBetter?: boolean;
}

/** One KPI: the value for the chosen window and its change against the window before. */
export function MetricCard({ label, value, metric, lowerIsBetter }: MetricCardProps) {
  const delta = describeDelta(metric, lowerIsBetter);
  return (
    <Card className="gap-2">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="font-display whitespace-nowrap text-figure font-bold sm:text-total">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          <span className={cn("font-bold", TONE[delta.tone])}>{delta.label}</span>
          {delta.percent === null ? null : " nei prieš tai"}
        </p>
      </CardContent>
    </Card>
  );
}
