import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateLineLabel, hoursLabel, longDateLabel, nextDays, type Sauna, type SaunaRates } from "@/lib/sauna";
import type { SeasonRange } from "@/lib/seasons";
import type { SaunaMaster } from "@/lib/sauna-masters";

const euro = (n: number) => `${String(n).replace(".", ",")} €`;

/** Saunas that share one price sheet are shown as one table (the sheet is the key). */
function groupByRates(saunas: readonly Sauna[]): Sauna[][] {
  const groups = new Map<string, Sauna[]>();
  for (const sauna of saunas) {
    const { weekdayPrices, weekendPrices, includedGuests, extraGuestFee } = sauna.rates;
    const seasons = (sauna.rates.seasons ?? []).map((s) => [s.startsOn, s.endsOn, s.weekdayPrices, s.weekendPrices]);
    const key = JSON.stringify([weekdayPrices, weekendPrices, includedGuests, extraGuestFee, seasons]);
    groups.set(key, [...(groups.get(key) ?? []), sauna]);
  }
  return [...groups.values()];
}

type Tables = Pick<SaunaRates, "weekdayPrices" | "weekendPrices">;

const samePrices = (a: Tables, b: Tables) =>
  JSON.stringify([a.weekdayPrices, a.weekendPrices]) === JSON.stringify([b.weekdayPrices, b.weekendPrices]);

/** "Vasario 1 d. - birželio 30 d." */
function seasonLabel({ startsOn, endsOn }: SeasonRange): string {
  return `${dateLineLabel(nextDays(startsOn, 1)[0])} - ${longDateLabel(nextDays(endsOn, 1)[0])}`;
}

function LengthTable({ tables }: { tables: Tables }) {
  const { weekdayPrices, weekendPrices } = tables;
  const lengths = [...new Set([...Object.keys(weekdayPrices), ...Object.keys(weekendPrices)].map(Number))].sort((a, b) => a - b);
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Trukmė</TableHead>
          <TableHead scope="col">I-IV</TableHead>
          <TableHead scope="col">V-VII</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lengths.map((hours) => (
          <TableRow key={hours}>
            <TableHead scope="row" className="font-medium">{hoursLabel(hours)}</TableHead>
            <TableCell className="font-bold">{weekdayPrices[hours] === undefined ? "-" : euro(weekdayPrices[hours])}</TableCell>
            <TableCell className="font-bold">{weekendPrices[hours] === undefined ? "-" : euro(weekendPrices[hours])}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function SaunaRateTable({ saunas, masters }: { saunas: Sauna[]; masters: readonly SaunaMaster[] }) {
  const { rates } = saunas[0];
  // A season that only opens the calendar repeats the base prices: nothing to show. One inside another season always counts.
  const seasons = rates.seasons ?? [];
  const priced = seasons.some((season) => !samePrices(season, rates)) ? seasons : [];
  const master = masters.length ? masters.reduce((cheapest, m) => (m.price < cheapest.price ? m : cheapest)) : null;
  const masterMin = masters.length ? Math.max(...masters.map((m) => m.minHours)) : 0;
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold">{saunas.map((s) => s.name).join(" · ")}</h3>
      <LengthTable tables={rates} />
      {priced.map((season) => (
        <div key={season.id} className="space-y-2">
          <h4 className="text-xs font-bold">{seasonLabel(season)}</h4>
          <LengthTable tables={season} />
        </div>
      ))}
      <p className="text-xs text-copy">Bazinė kaina galioja iki {rates.includedGuests} žmonių. Už kiekvieną papildomą svečią +{euro(rates.extraGuestFee)}.</p>
      {master ? <p className="text-xs text-copy">Pirtininkas +{euro(master.price)}. Su pirtininku mažiausia rezervacijos trukmė {masterMin} val.</p> : null}
    </div>
  );
}

/** "Kainos" of the private sauna hire: one table per distinct price sheet, straight from the saunas' rates. */
export function SaunaPriceTables({ saunas, masters }: { saunas: readonly Sauna[]; masters: readonly SaunaMaster[] }) {
  return (
    <div className="space-y-6">
      {groupByRates(saunas).map((group) => (
        <SaunaRateTable key={group.map((s) => s.id).join("+")} saunas={group} masters={masters} />
      ))}
    </div>
  );
}
