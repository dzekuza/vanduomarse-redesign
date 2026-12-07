"use client";

import type { ReactNode } from "react";
import { ArrowButton } from "@/components/booking/arrow-button";
import { ServiceGallery } from "@/components/landing/service-gallery";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CIONGO_MIN_PEOPLE, CIONGO_QUADS, ciongoFromPerPerson, ciongoFromPrice, ciongoPeopleRange, type CiongoPackage, type CiongoPriceSources } from "@/lib/ciongo-packages";
import { formatMoney } from "@/lib/event-pricing";
import { CiongoPriceLines } from "./ciongo-price-lines";
import { CiongoProgram } from "./ciongo-program";

/**
 * One CIONGO package, the same everywhere it is shown (the "Paketai" cards and the booking tiles' info dialog): a photo
 * carousel, tag, title and summary, the "Orientacinė programa" (if any), each item's price for the quoted group, then under
 * a hairline the "nuo" price on the left and "Rinktis" on the right. The caller gives the frame (padding 20 px, which the
 * photo bleeds into); `inDialog` makes the title and summary the dialog's accessible name and description.
 */
export function CiongoPackageCard({ pkg, sources, onChoose, inDialog = false, children }: {
  pkg: CiongoPackage;
  sources: CiongoPriceSources;
  onChoose: () => void;
  inDialog?: boolean;
  /** Overlaid on the photo (the dialog's close button). */
  children?: ReactNode;
}) {
  const from = ciongoFromPrice(pkg, sources).min;
  const perPerson = ciongoFromPerPerson(pkg, sources);
  const size = ciongoPeopleRange(CIONGO_QUADS, pkg);
  const titleClass = "mt-2 text-item font-bold";
  const summaryClass = "mt-1 text-xs leading-relaxed text-copy";

  return (
    <>
      {pkg.photos.length > 0 ? (
        <div className="relative -mx-5 -mt-5">
          <ServiceGallery photos={pkg.photos} variant="card" label={`${pkg.title}: nuotraukos`} />
          {children}
        </div>
      ) : children}
      <div className="min-w-0">
        <span className="inline-block border border-line px-2 py-0.5 text-micro uppercase">{pkg.tag}</span>
        {inDialog ? (
          <>
            <DialogTitle className={titleClass}>{pkg.title}</DialogTitle>
            <DialogDescription className={summaryClass}>{pkg.summary}</DialogDescription>
          </>
        ) : (
          <>
            <h3 id={`paketas-${pkg.id}`} className={titleClass}>{pkg.title}</h3>
            <p className={summaryClass}>{pkg.summary}</p>
          </>
        )}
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
          <p className="text-xs text-copy">{CIONGO_MIN_PEOPLE} asmenų grupei, apie {perPerson} € asmeniui</p>
          <p className="text-xs font-bold">Galima nuo {size.min} iki {size.max} asmenų</p>
        </div>
        <ArrowButton onClick={onChoose}>Rinktis</ArrowButton>
      </div>
    </>
  );
}
