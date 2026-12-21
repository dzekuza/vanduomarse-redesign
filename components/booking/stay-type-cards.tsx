"use client";

import Image from "next/image";
import Link from "next/link";
import { Cta } from "@/components/cta";
import { guestsLabel, stayRateLabel, type StayType } from "@/lib/cabin";
import { SIRVOY_CHOOSE_EVENT } from "@/lib/sirvoy";

/** The photos are of the park's cabins in general, not of one particular type. */
const SMALL_CABIN = { src: "/landing/nameliai-miegamasis.webp", alt: "Dvigulė lova šviesiame namelio miegamajame" };
const LARGE_CABIN = { src: "/landing/nameliai-kambarys-su-vaizdu.webp", alt: "Namelio miegamasis su panoraminiu vaizdu į vandenį" };

/**
 * A photo card per cabin type; "Pasirinkti" opens Sirvoy (`SirvoyCalendarPanel` listens), where the cabin is chosen.
 * Camper pitches are not sold there, so their row leads to our own booking page.
 */
export function StayTypeCards({ stayTypes }: { stayTypes: StayType[] }) {
  return (
    <div className="space-y-3">
      <ul className="grid gap-3 sm:grid-cols-2">
        {stayTypes.filter((type) => type.kind === "namelis").map((type) => {
          const photo = type.maxGuests > 2 ? LARGE_CABIN : SMALL_CABIN;
          return (
            <li key={type.id} className="flex flex-col border border-line">
              <div className="relative aspect-4/3 bg-dust-soft">
                <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="flex grow flex-col gap-3 p-4">
                <div className="space-y-1">
                  <h3 className="text-item font-bold">{type.label}</h3>
                  <p className="text-xs text-copy">{[`Telpa ${guestsLabel(type.maxGuests)}`, type.note].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="mt-auto text-sm font-bold">{stayRateLabel(type)}</p>
                <Cta tone="coral" small className="w-full" aria-haspopup="dialog" onClick={() => window.dispatchEvent(new CustomEvent(SIRVOY_CHOOSE_EVENT, { detail: type.id }))}>Pasirinkti</Cta>
              </div>
            </li>
          );
        })}
      </ul>
      {stayTypes.filter((type) => type.kind === "kemperis").map((type) => (
        <div key={type.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border border-line p-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold">{type.label} · {stayRateLabel(type)}</h3>
            <p className="text-xs text-copy">{[type.note, `Telpa ${guestsLabel(type.maxGuests)}`].filter(Boolean).join(" · ")}</p>
          </div>
          <Link prefetch={false} href="/nakvyne#rezervuoti" className="inline-flex min-h-11 items-center text-xs underline underline-offset-4 hover:text-rust">Rezervuoti aikštelę</Link>
        </div>
      ))}
    </div>
  );
}
