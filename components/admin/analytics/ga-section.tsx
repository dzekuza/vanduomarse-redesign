import { MetricCard } from "./metric-card";
import { RankingTable } from "./ranking-table";
import { SourceBlock } from "./source-block";
import { TrendChart } from "./trend-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Ga4Report } from "@/lib/analytics/ga4";
import { formatCount, formatShare } from "@/lib/analytics/format";
import type { SourceResult } from "@/lib/analytics/types";

const SETUP = (
  <>
    <p>1. Google Cloud: sukurkite paslaugos paskyrą ir įjunkite „Google Analytics Data API“. Jos el. paštą ir privatų raktą (JSON) įrašykite į kintamuosius.</p>
    <p>2. Google Analytics → Administravimas → Prieigos valdymas: pridėkite tą el. paštą su „Peržiūrėtojo“ teise.</p>
    <p>3. GA4_PROPERTY_ID: skaitinis savybės ID (Administravimas → Savybės informacija), ne G- matavimo ID.</p>
  </>
);

/** Visitors, sessions and what they did, from Google Analytics 4. Counts only visitors who accepted analytics cookies. */
export function GaSection({ result }: { result: SourceResult<Ga4Report> }) {
  return (
    <SourceBlock
      title="Svetainės lankomumas"
      description="Google Analytics 4. Skaičiuojami tik lankytojai, sutikę su analitikos slapukais, todėl realūs skaičiai didesni."
      result={result}
      setup={SETUP}
    >
      {(data) => (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="Lankytojai" value={formatCount(data.users.current)} metric={data.users} />
            <MetricCard label="Sesijos" value={formatCount(data.sessions.current)} metric={data.sessions} />
            <MetricCard label="Puslapių peržiūros" value={formatCount(data.pageViews.current)} metric={data.pageViews} />
            <MetricCard label="Įsitraukimas" value={formatShare(data.engagementRate.current)} metric={data.engagementRate} />
            <MetricCard label="Pagrindiniai veiksmai" value={formatCount(data.keyEvents.current)} metric={data.keyEvents} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-item">Sesijos pagal dieną</CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart points={data.daily} label="Sesijos" />
            </CardContent>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-item">Iš kur atėjo</CardTitle>
              </CardHeader>
              <CardContent>
                <RankingTable
                  caption="Sesijos pagal kanalą"
                  labelHeader="Kanalas"
                  valueHeaders={["Sesijos", "Veiksmai"]}
                  rows={data.channels.map((c) => ({ key: c.name, label: c.name, values: [formatCount(c.sessions), formatCount(c.keyEvents)] }))}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-item">Populiariausi puslapiai</CardTitle>
              </CardHeader>
              <CardContent>
                <RankingTable
                  caption="Populiariausi puslapiai"
                  labelHeader="Puslapis"
                  valueHeaders={["Peržiūros", "Lankytojai"]}
                  rows={data.pages.map((p) => ({ key: p.path, label: p.path, values: [formatCount(p.views), p.users === null ? "–" : formatCount(p.users)] }))}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </SourceBlock>
  );
}
