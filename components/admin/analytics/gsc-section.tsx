import { MetricCard } from "./metric-card";
import { RankingTable } from "./ranking-table";
import { SourceBlock } from "./source-block";
import { TrendChart } from "./trend-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCount, formatPosition, formatShare, pathOf } from "@/lib/analytics/format";
import type { GscReport, GscRow } from "@/lib/analytics/search-console";
import type { SourceResult } from "@/lib/analytics/types";

const SETUP = (
  <>
    <p>1. Naudokite tą pačią Google paslaugos paskyrą ir įjunkite „Google Search Console API“.</p>
    <p>2. Search Console → Nustatymai → Naudotojai ir leidimai: pridėkite paslaugos el. paštą su „Ribota“ teise.</p>
    <p>3. GSC_SITE_URL: savybė tiksliai kaip rodoma Search Console, pvz. sc-domain:vanduomarse.lt arba https://www.vanduomarse.lt/.</p>
  </>
);

const rows = (items: readonly GscRow[], label: (key: string) => string) =>
  items.map((r) => ({ key: r.key, label: label(r.key), values: [formatCount(r.clicks), formatCount(r.impressions), formatShare(r.ctr), formatPosition(r.position)] }));

const HEADERS = ["Paspaudimai", "Rodymai", "CTR", "Pozicija"];

/** How the site does in Google search: clicks, impressions, the queries and pages that bring them. */
export function GscSection({ result }: { result: SourceResult<GscReport> }) {
  return (
    <SourceBlock title="Paieška Google" description="Google Search Console. Duomenys vėluoja apie dvi dienas, todėl laikotarpis baigiasi anksčiau." result={result} setup={SETUP}>
      {(data) => (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Paspaudimai" value={formatCount(data.clicks.current)} metric={data.clicks} />
            <MetricCard label="Rodymai" value={formatCount(data.impressions.current)} metric={data.impressions} />
            <MetricCard label="CTR" value={formatShare(data.ctr.current)} metric={data.ctr} />
            <MetricCard label="Vidutinė pozicija" value={formatPosition(data.position.current)} metric={data.position} lowerIsBetter />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-item">Paspaudimai pagal dieną</CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart points={data.daily} label="Paspaudimai iš Google" />
            </CardContent>
          </Card>
          <div className="grid gap-4 2xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-item">Paieškos frazės</CardTitle>
              </CardHeader>
              <CardContent>
                <RankingTable caption="Populiariausios paieškos frazės" labelHeader="Frazė" valueHeaders={HEADERS} rows={rows(data.queries, (k) => k)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-item">Puslapiai paieškoje</CardTitle>
              </CardHeader>
              <CardContent>
                <RankingTable caption="Puslapiai pagal paspaudimus iš Google" labelHeader="Puslapis" valueHeaders={HEADERS} rows={rows(data.pages, pathOf)} />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </SourceBlock>
  );
}
