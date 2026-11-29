import { WavesIcon } from "@phosphor-icons/react";
import { ChoiceStep } from "@/components/booking/choice-step";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { CONTACTS, MAIN_CONTACT } from "@/lib/contacts";
import type { SaunaPageData } from "@/lib/data/public-types";

export interface SaunaServiceVenue {
  id: string;
  label: string;
  /** The sauna has prices to book by the hour. */
  hasPrices: boolean;
  maxParty: number;
  /** Announced ("Netrukus atsidarys"): shown, not selectable. */
  comingSoon?: boolean;
}

const SAUNA_CONTACT = CONTACTS.find(({ name }) => name === "Pirtis Marse") ?? MAIN_CONTACT;

/** Active venues in their Supabase order (the same order as the page's "Pirtys" and Kainos), then announced venues. */
export function saunaServiceVenues(data: SaunaPageData): SaunaServiceVenue[] {
  const active = data.saunas
    .filter(({ active }) => active)
    .map(({ id, name, rates }) => ({
      id,
      label: name,
      maxParty: rates.maxParty,
      hasPrices: Object.keys(rates.weekdayPrices).length + Object.keys(rates.weekendPrices).length > 0,
    }));
  const announced = data.comingSoonSaunas.map(({ id, name, rates }) => ({
    id,
    label: name,
    maxParty: rates.maxParty,
    hasPrices: false,
    comingSoon: true,
  }));
  return [...active, ...announced];
}

interface SaunaServicePrivateOptionsProps {
  venues: SaunaServiceVenue[];
  venueId?: string | null;
  onVenue: (id: string) => void;
  disabled?: boolean;
}

/** Show the venue choices before the private booking mode is selected. */
export function SaunaServicePrivateOptions({ venues, venueId, onVenue, disabled }: SaunaServicePrivateOptionsProps) {
  const venue = venues.find(({ id }) => id === venueId);

  return (
    <div className="space-y-5">
      <ChoiceStep
        id="sauna-step-sauna"
        disabled={disabled}
        legend={<><WavesIcon size={18} aria-hidden /> Pirtis</>}
        // Side by side only where "Panoraminė" fits whole in a tile; the narrow desktop panel (1024 px) stacks them.
        gridClassName="grid grid-cols-1 gap-2 @2xs:grid-cols-2"
        items={venues.map(({ id, label, maxParty, comingSoon }) => ({
          key: id,
          node: (
            <FilterChip active={id === venueId} disabled={comingSoon} onClick={() => onVenue(id)} className={`h-full w-full ${comingSoon ? `${BOOKING_CHOICE_CLASS} border-dashed bg-dust-soft opacity-60` : BOOKING_CHOICE_CLASS}`}>
              <span className="font-bold">{label}</span>
              <span className={id === venueId ? "text-dust/80" : "text-copy"}>Iki {maxParty} žmonių</span>
              {comingSoon ? <span className="text-copy">Netrukus atsidarys</span> : null}
            </FilterChip>
          ),
        }))}
      />
      {venue && !venue.hasPrices ? (
        <div className="space-y-1 border-t border-line pt-3">
          <p className="text-xs leading-relaxed text-copy">Dėl šios pirties laisvų laikų ir kainos susisiek su komanda.</p>
          <a href={`mailto:${SAUNA_CONTACT.email}`} className="inline-flex min-h-11 items-center text-xs font-bold underline underline-offset-4 hover:text-rust">
            {SAUNA_CONTACT.email}
          </a>
        </div>
      ) : null}
    </div>
  );
}
