import {
  CIONGO_MASTER_PRICE,
  CIONGO_MIN_PEOPLE,
  CIONGO_SAUNA_HOURS,
  ciongoEstimate,
  ciongoOptionalItems,
  ciongoSaunaPrice,
  type CiongoPackage,
  type CiongoPriceSources,
} from "@/lib/ciongo-packages";
import { formatMoney } from "@/lib/event-pricing";

/**
 * What a package costs line by line for the smallest group (`CIONGO_MIN_PEOPLE`): each item with its price, the sauna as both choices
 * (Finnish or wood-fired, Mon–Thu / Fri–Sun), and whatever the visitor may add (optional cabins, sauna, food) as "+… €",
 * left out of the sum. Shared by the package rows and the details popup.
 */
export function CiongoPriceLines({ pkg, sources }: { pkg: CiongoPackage; sources: CiongoPriceSources }) {
  const people = CIONGO_MIN_PEOPLE;
  const sauna = pkg.sauna ?? "suomiska";
  const base = ciongoEstimate(pkg, { people, sauna, overnight: false, day: null }, sources);
  const full = ciongoEstimate(pkg, { people, sauna, overnight: true, day: null, extras: ciongoOptionalItems(pkg).map(({ key }) => key) }, sources);
  const included = new Set(base.lines.map(({ id }) => id));
  const finnish = ciongoSaunaPrice("suomiska", people, sources, null, pkg.weekend);
  const woodRate = ciongoSaunaPrice("malkine", people, sources, null, pkg.weekend);
  // "su pirtininku" prices include the master.
  const wood = woodRate && { min: woodRate.min + CIONGO_MASTER_PRICE, max: woodRate.max + CIONGO_MASTER_PRICE };
  const saunaText = sauna === "malkine"
    // The master has its own line below, so only the sauna rate is named here.
    ? `Lietuviška malkinė ${woodRate ? formatMoney(woodRate) : ""}${finnish ? ` arba panoraminė elektrinė ${formatMoney(finnish)}` : ""}`
    : `Panoraminė elektrinė ${finnish ? formatMoney(finnish) : ""}${wood ? ` arba lietuviška malkinė su pirtininku ${formatMoney(wood)}` : ""}`;

  return (
    <ul className="space-y-2.5">
      {full.lines.map((line) => {
        const optional = !included.has(line.id);
        const title = line.id === "pirtis" ? `Pirtis · ${CIONGO_SAUNA_HOURS} val.` : line.id === "nakvyne" && optional ? "Nakvynė" : line.title;
        const detail = line.id === "pirtis"
          ? `${saunaText} (${pkg.weekend ? "savaitgalį" : "I-IV / V-VII"}).`
          : line.id === "nakvyne" && optional ? "Nameliuose visiems dalyviams." : line.detail;
        return (
          <li key={line.id} className="flex items-start justify-between gap-3 text-xs">
            <span className="min-w-0">
              <span className="block font-bold">{optional ? `${title} · pasirinktinai` : title}</span>
              <span className="block leading-relaxed text-copy">{optional ? `${detail.endsWith(".") ? detail : `${detail}.`} Į sumą neįtraukta.` : detail}</span>
            </span>
            <span className="shrink-0 font-bold tabular-nums">{optional ? "+" : ""}{formatMoney(optional && line.id === "pirtis" && finnish && wood ? { min: finnish.min, max: wood.max } : line.amount)}</span>
          </li>
        );
      })}
    </ul>
  );
}
