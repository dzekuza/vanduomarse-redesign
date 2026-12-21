import { AdminPage } from "../admin-page";
import { GaSection } from "./ga-section";
import { GscSection } from "./gsc-section";
import { RangeNav } from "./range-nav";
import { fetchGa4 } from "@/lib/analytics/ga4";
import { buildRange, type RangeDays } from "@/lib/analytics/range";
import { fetchSearchConsole, GSC_LAG_DAYS } from "@/lib/analytics/search-console";

/** Owner-only reporting page. Each source loads on its own, so one that is missing or failing never hides the others. */
export async function AnalyticsView({ days }: { days: RangeDays }) {
  const [ga, gsc] = await Promise.all([fetchGa4(buildRange(days)), fetchSearchConsole(buildRange(days, new Date(), GSC_LAG_DAYS))]);
  return (
    <AdminPage
      title="Analitika"
      description="Kas lanko svetainę ir kaip ji matoma Google paieškoje. Skaičiai lyginami su tokio paties ilgio ankstesniu laikotarpiu, duomenys atnaujinami kas 15 min."
      actions={<RangeNav active={days} />}
    >
      <GaSection result={ga} />
      <GscSection result={gsc} />
    </AdminPage>
  );
}
