import type { Metadata } from "next";
import { AnalyticsView } from "@/components/admin/analytics/analytics-view";
import { requirePermission } from "@/lib/admin/guard";
import { parseRangeDays } from "@/lib/analytics/range";

export const metadata: Metadata = { title: "Analitika" };

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ dienos?: string }> }) {
  await requirePermission("owner");
  const { dienos } = await searchParams;
  return <AnalyticsView days={parseRangeDays(dienos)} />;
}
