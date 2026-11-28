"use client";

import { ArrowButton } from "@/components/booking/arrow-button";
import { ServiceGallery } from "@/components/landing/service-gallery";
import { Panel } from "@/components/panel";
import {
  CIONGO_DEFAULT_PEOPLE,
  ciongoFromPerPerson,
  ciongoFromPrice,
  ciongoPackagesByPrice,
  type CiongoPackage,
  type CiongoPriceSources,
} from "@/lib/ciongo-packages";
import { formatMoney } from "@/lib/event-pricing";
import { useCiongoSources } from "./ciongo-package-booking";
import { useCiongoPackage } from "./ciongo-package-state";
import { CiongoPriceLines } from "./ciongo-price-lines";
import { CiongoProgram } from "./ciongo-program";

/**
 * "Paketai" on the quads page: the CIONGO x Vanduo Marse packages as framed cards: a 16:9 photo carousel with arrows
 * (`ServiceGallery` "card"), tag, title and summary, the program (if any), each item's price for 10, then under a hairline the
 * price on the left and "Rinktis" on the right. A package with a suggested day shows its
 * "Orientacinė programa" above the price, always open.
 * Cheapest "nuo" price first, "Individualus paketas" last.
 */
export function CiongoPackagesSection() {
  const sources = useCiongoSources();
  return (
    <div className="space-y-5">
      <p className="text-sm leading-loose text-copy">
        CIONGO keturračių turas su gidu, privati pirtis ir vaišės prie vandens vienoje vietoje, 20 min. nuo Kauno: paketai gimtadieniui,
        bernvakariui, mergvakariui, įmonės renginiui ar draugų savaitgaliui. Kiekviename pakete rinkis panoraminę elektrinę pirtį arba lietuvišką
        malkinę pirtį su pirtininku. Kainos nurodytos grupei (dažniausiai {CIONGO_DEFAULT_PEOPLE} žmonių); žmonių skaičių, datą ir nakvynę pasirinksi rezervacijos formoje.
        Nerandi tinkamo? Rinkis individualų paketą.
      </p>
      <div className="space-y-3">
        {ciongoPackagesByPrice(sources).map((pkg) => <PackageRow key={pkg.id} pkg={pkg} sources={sources} />)}
      </div>
    </div>
  );
}

function PackageRow({ pkg, sources }: { pkg: CiongoPackage; sources: CiongoPriceSources }) {
  const { choose } = useCiongoPackage();
  const from = ciongoFromPrice(pkg, sources).min;
  const perPerson = ciongoFromPerPerson(pkg, sources);

  return (
    <Panel as="article" aria-labelledby={`paketas-${pkg.id}`} className="grid gap-4 bg-foam">
      {pkg.photos.length > 0 ? (
        <div className="-mx-5 -mt-5">
          <ServiceGallery photos={pkg.photos} variant="card" label={`${pkg.title}: nuotraukos`} />
        </div>
      ) : null}
      <div className="min-w-0">
        <span className="inline-block border border-line px-2 py-0.5 text-micro uppercase">{pkg.tag}</span>
        <h3 id={`paketas-${pkg.id}`} className="mt-2 text-item font-bold">{pkg.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-copy">{pkg.summary}</p>
      </div>
      {pkg.program.length > 0 ? (
        <div className="space-y-3 border-t border-line pt-4">
          <p className="text-sm font-bold">Orientacinė programa</p>
          <CiongoProgram steps={pkg.program} />
        </div>
      ) : null}
      <div className="border-t border-line pt-4">
        <CiongoPriceLines pkg={pkg} sources={sources} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          <p className="flex items-baseline gap-1.5"><span className="text-xs text-copy">nuo</span><span className="font-display text-figure font-bold">{formatMoney({ min: from, max: from })}</span></p>
          <p className="text-xs text-copy">apie {perPerson} € žmogui · {pkg.basePeople} žmonių grupei</p>
        </div>
        <ArrowButton onClick={() => choose(pkg.id)}>Rinktis</ArrowButton>
      </div>
    </Panel>
  );
}
