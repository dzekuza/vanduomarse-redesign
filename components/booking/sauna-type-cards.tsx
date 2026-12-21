"use client";

import Image from "next/image";
import { Cta } from "@/components/cta";
import {
  scrollToBooking,
  useScheduleRequest,
} from "@/components/services/schedule-request";
import { SAUNA_ROOMS } from "@/components/services/sauna-rooms-content";
import { fromPrice, type Sauna } from "@/lib/sauna";

/**
 * A photo card per sauna, the same card as the cabin types (`StayTypeCards`): photo, name, capacity, "nuo X €" and
 * "Pasirinkti", which opens the private-hire form in the booking panel with that sauna chosen.
 */
export function SaunaTypeCards({ saunas }: { saunas: readonly Sauna[] }) {
  const { requestVenue } = useScheduleRequest();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {saunas.map((sauna) => {
        const photo = SAUNA_ROOMS.find(({ id }) => id === sauna.id)?.photos[0];
        const src = sauna.photos[0]?.url ?? photo?.src;
        return (
          <li key={sauna.id} className="flex flex-col border border-line">
            <div className="relative aspect-4/3 bg-dust-soft">
              {src ? (
                <Image
                  src={src}
                  alt={photo?.alt ?? sauna.name}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              ) : null}
            </div>
            <div className="flex grow flex-col gap-3 p-4">
              <div className="space-y-1">
                <h3 className="text-item font-bold">{sauna.name}</h3>
                <p className="text-xs text-copy">
                  Telpa iki {sauna.rates.maxParty} žmonių
                </p>
              </div>
              <p className="mt-auto text-sm font-bold">
                Nuo {fromPrice(sauna.rates)} €
              </p>
              <Cta
                tone="coral"
                small
                className="w-full"
                onClick={() => {
                  requestVenue(sauna.id);
                  scrollToBooking();
                }}
              >
                Pasirinkti
              </Cta>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
