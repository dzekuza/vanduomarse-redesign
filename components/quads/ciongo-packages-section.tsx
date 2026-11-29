"use client";

import Link from "next/link";
import { Panel } from "@/components/panel";
import {
  CIONGO_DEFAULT_PEOPLE,
  ciongoPackagesByPrice,
  type CiongoPackage,
  type CiongoPriceSources,
} from "@/lib/ciongo-packages";
import { useCiongoSources } from "./ciongo-package-booking";
import { useCiongoPackage } from "./ciongo-package-state";
import { CiongoPackageCard } from "./ciongo-package-card";

/**
 * "Paketai" on the quads page: the CIONGO x Vanduo Marse packages as framed cards (`CiongoPackageCard`, also used by the
 * booking tiles' info dialog). Cheapest "nuo" price first, "Individualus paketas" last.
 */
export function CiongoPackagesSection({ celebrationsHref }: {
  /** The celebration calculator, for a bigger party without quads; null when /sventes is switched off. */
  celebrationsHref?: string | null;
} = {}) {
  const sources = useCiongoSources();
  return (
    <div className="space-y-5">
      <p className="text-sm leading-loose text-copy">
        CIONGO keturračių turas su gidu, privati pirtis ir vaišės prie vandens vienoje vietoje, 20 min. nuo Kauno: paketai gimtadieniui,
        bernvakariui, mergvakariui, įmonės renginiui ar draugų savaitgaliui. Kiekviename pakete rinkis panoraminę elektrinę pirtį arba lietuvišką
        malkinę pirtį su pirtininku. Kainos nurodytos grupei (dažniausiai {CIONGO_DEFAULT_PEOPLE} žmonių); žmonių skaičių, datą ir nakvynę pasirinksi rezervacijos formoje.
        Nerandi tinkamo? Rinkis individualų paketą.
        {celebrationsHref ? <> Didesnei šventei be keturračių: <Link prefetch={false} href={celebrationsHref} className="font-bold underline underline-offset-4 hover:text-rust">šventės skaičiuoklė</Link>.</> : null}
      </p>
      <div className="space-y-3">
        {ciongoPackagesByPrice(sources).map((pkg) => <PackageRow key={pkg.id} pkg={pkg} sources={sources} />)}
      </div>
    </div>
  );
}

function PackageRow({ pkg, sources }: { pkg: CiongoPackage; sources: CiongoPriceSources }) {
  const { choose } = useCiongoPackage();
  return (
    <Panel as="article" aria-labelledby={`paketas-${pkg.id}`} className="grid gap-4 bg-foam">
      <CiongoPackageCard pkg={pkg} sources={sources} onChoose={() => choose(pkg.id)} />
    </Panel>
  );
}
