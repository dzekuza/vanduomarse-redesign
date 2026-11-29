"use client";

import { SquaresFourIcon, TicketIcon, WavesIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { BookingPrice } from "@/components/booking/booking-price";
import { ChoiceStep } from "@/components/booking/choice-step";
import { Cta } from "@/components/cta";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { BookingDetailCard } from "@/components/reservation/booking-detail-card";
import { PLAN_PRIMARY_CLASS } from "@/components/reservation/plan-actions";
import type { Contact } from "@/lib/contacts";
import { formatEuro, isWakeSeasonPass, type WakeOffer } from "@/lib/coupons";
import { ServiceBookingHelp } from "./service-booking-help";
import { WakeCheckoutDialog } from "./wake-checkout-dialog";

// The season pass comes first and is chosen on arrival (owner); "Plaukimas" second.
const TYPES = [
  { id: "season", label: "WAKE abonementas" },
  { id: "ride", label: "Plaukimas" },
] as const;

type WakeType = (typeof TYPES)[number]["id"];

export function useWakeBooking(products?: WakeOffer[], { autoSelect = false } = {}) {
  const hasSeason = (products ?? []).some(isWakeSeasonPass);
  const [type, setType] = useState<WakeType | null>(hasSeason ? "season" : autoSelect ? "ride" : null);
  const [selected, setSelected] = useState<Partial<Record<WakeType, string>>>({});
  const offers: Record<WakeType, WakeOffer[]> = { ride: [], season: [] };
  for (const product of products ?? []) {
    offers[isWakeSeasonPass(product) ? "season" : "ride"].push(product);
  }
  const offerType = type ?? (offers.season.length > 0 ? "season" : "ride");
  const options = offers[offerType];
  const product = type
    // A single offer of the type is chosen with the type: there is nothing else to pick (owner).
    ? options.find(({ id }) => id === selected[type]) ?? (autoSelect || options.length === 1 ? options[0] : undefined)
    : undefined;

  return {
    type,
    setType,
    offers,
    offerType,
    options,
    product,
    selectProduct: (id: string) => {
      if (type) setSelected((current) => ({ ...current, [type]: id }));
    },
  };
}

export function WakeBookingChoices({ type, setType, offers, offerType, options, product, selectProduct }: ReturnType<typeof useWakeBooking>) {
  const season = offerType === "season";
  const OfferIcon = season ? TicketIcon : WavesIcon;

  return (
    <div className="space-y-5">
      {/* One step at a time: the options follow the service. */}
      <ChoiceStep
        legend={<><SquaresFourIcon size={18} aria-hidden /> Tipas</>}
        // Side by side only where "abonementas" fits whole in a tile; the narrow desktop panel (1024 px) stacks them.
        gridClassName="grid grid-cols-1 gap-2 @2xs:grid-cols-2"
        items={TYPES.map(({ id, label }) => {
          const prices = offers[id].map(({ value }) => value);
          const active = id === type;
          const lowest = prices.length ? Math.min(...prices) : undefined;
          const from = prices.some((price) => price !== lowest);
          return {
            key: id,
            node: (
              <FilterChip active={active} onClick={() => setType(id)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                <span className="font-bold">{label}</span>
                {lowest !== undefined ? (
                  <span className={active ? "text-dust/80" : "text-copy"}>{from ? "nuo " : ""}{formatEuro(lowest)}</span>
                ) : null}
              </FilterChip>
            ),
          };
        })}
      />
      {/* The offers step only when there is a choice; one offer is already picked by its type tile. */}
      {type && options.length > 1 ? (
        <ChoiceStep
          legend={<><OfferIcon size={18} aria-hidden /> {season ? "Abonementai" : "Plaukimo pasirinkimai"}</>}
          gridClassName="grid gap-3 lg:@md:grid-cols-3"
          items={options.map((option) => ({
            key: option.id,
            node: (
              <BookingDetailCard
                eyebrow={season ? "Abonementas" : "Plaukimas"}
                title={option.name}
                description={option.description}
                price={formatEuro(option.value)}
                selected={option.id === product?.id}
                onSelect={() => selectProduct(option.id)}
              />
            ),
          }))}
        />
      ) : type && options.length === 0 ? (
        <p className="text-sm text-copy">{season ? "Dėl WAKE abonemento susisiek su Marso Akademija."
          : "Dėl plaukimo susisiek su Marso Akademija."}</p>
      ) : null}
    </div>
  );
}

export function WakeBookingSummary({ product, contact }: { product?: WakeOffer; contact: Contact }) {
  const season = product && isWakeSeasonPass(product);
  const [checkout, setCheckout] = useState(false);

  return (
    <>
      <div className="space-y-3 border-t border-line pt-4">
        <BookingPrice
          amount={formatEuro(product?.value ?? 0)}
          note={!product ? "Pasirink pasiūlymą, kad matytum kainą."
            : product.planId ? `Atsidarys apmokėjimo puslapis: apmokėk dabar, užsiregistruosi vėliau (kontaktai, nuotrauka, taisyklės). ${season ? "Abonementas" : "Planas"} priskiriamas tau, apyrankę parke priskirs darbuotojas.`
            : season ? "Apmokėjus gausi kupono kodą. Abonementą su šiuo kodu aktyvuos komanda parke."
              : "Apmokėjus gausi plaukimo kupono kodą. Plaukimo laiką suderink su Marso Akademija."}
        />
        {/* One verb per kind of action (ADR-0147): a ride or a pass is bought ("Pirkti"); the button appears once one is picked. */}
        {product ? (
          <Cta tone="dark" small className={PLAN_PRIMARY_CLASS}
            href={product.planId ? `/registracija?abonementas=${encodeURIComponent(product.planId)}` : undefined}
            onClick={product.planId ? undefined : () => setCheckout(true)}>
            {season ? "Pirkti abonementą" : "Pirkti plaukimą"}
          </Cta>
        ) : null}
      </div>
      {product && !product.planId ? <WakeCheckoutDialog product={product} open={checkout} onClose={() => setCheckout(false)} /> : null}
      <ServiceBookingHelp contact={contact} />
    </>
  );
}

export function WakeServiceBooking({ products, contact }: { products: WakeOffer[]; contact: Contact }) {
  const booking = useWakeBooking(products, { autoSelect: true });

  return (
    <div className="space-y-5">
      <WakeBookingChoices {...booking} />
      <WakeBookingSummary product={booking.product} contact={contact} />
    </div>
  );
}
