"use client";

import type { ReactNode } from "react";
import { DialogPhotoClose } from "@/components/reservation/dialog-photo-close";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AvailabilityCount } from "@/components/services/availability-count";
import { PriceWas } from "@/components/price-was";
import { SaunaHost } from "@/components/sauna-host";
import { formatEuro } from "@/lib/coupons";
import type { ParkEvent } from "@/lib/park-events";
import { dateLineLabel } from "@/lib/sauna";
import { CategoryTag } from "./category-tag";

/**
 * Everything about one Renginiai event, opened by tapping its card (owner): date, time span, place, free places, the sauna
 * master and the full text, with the same action as the card (`action`).
 */
export function EventDetailsDialog({ event, open, onOpenChange, action }: {
  event: ParkEvent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: ReactNode;
}) {
  const time = event.time ? (event.endTime ? `${event.time}-${event.endTime}` : event.time) : null;
  const facts: [string, ReactNode][] = [
    ["Data", dateLineLabel(event.date)],
    ...(time ? [["Laikas", time] as [string, ReactNode]] : []),
    ["Vieta", event.place],
    ...(event.spotsLeft !== undefined
      ? [["Laisvos vietos", <AvailabilityCount key="seats" free={event.spotsLeft} capacity={event.capacity} words />] as [string, ReactNode]]
      : []),
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-xl">
        <DialogPhotoClose />
        <header className="shrink-0 space-y-3 border-b border-line p-5 pr-16 sm:p-6 sm:pr-18">
          <CategoryTag category={event.category} />
          <DialogTitle className="font-display text-heading">{event.title}</DialogTitle>
          <DialogDescription className="sr-only">Renginio informacija</DialogDescription>
        </header>
        <div className="min-h-0 space-y-5 overflow-y-auto p-5 sm:p-6">
          <dl className="grid grid-cols-2 gap-2">
            {facts.map(([label, value]) => (
              <div key={label} className="space-y-1 border border-line bg-card p-3">
                <dt className="text-micro uppercase text-copy">{label}</dt>
                <dd className="text-xs font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          {event.blurb || event.host ? (
            <section className="space-y-2 border border-line p-4">
              <h3 className="text-micro font-bold uppercase">Apie renginį</h3>
              {event.host ? <SaunaHost name={event.host} photoUrl={event.hostPhotoUrl} bio={event.hostBio} /> : null}
              {event.blurb ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{event.blurb}</p> : null}
            </section>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="font-display text-figure font-bold">
              {event.regularPrice !== undefined && event.price !== null ? <PriceWas>{formatEuro(event.regularPrice)}</PriceWas> : null}
              {event.price === null ? "Nemokamai" : formatEuro(event.price)}
            </p>
            {action}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
