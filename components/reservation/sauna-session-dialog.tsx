"use client";

import { useRef, type ReactNode } from "react";
import { BookingPrice } from "@/components/booking/booking-price";
import { PriceWithQuantity } from "@/components/booking/price-with-quantity";
import { Cta } from "@/components/cta";
import { SaunaHost } from "@/components/sauna-host";
import { AvailabilityCount } from "@/components/services/availability-count";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { SessionRow } from "@/lib/reservation";
import { formatEuro } from "@/lib/coupons";
import { toSaunaEvent, type SaunaEventData } from "@/lib/sauna-events";
import { sessionPartyPrice, type SaunaProgram } from "@/lib/sauna-programs";
import { BookingFacts } from "./booking-facts";
import { DialogPhotoClose } from "./dialog-photo-close";
import { PLAN_PRIMARY_CLASS } from "./plan-actions";
import { PriceWas } from "@/components/price-was";
import { SessionShareButton } from "./session-share-button";

const sessionDate = new Intl.DateTimeFormat("lt-LT", { month: "long", day: "numeric" });

interface SessionDetails {
  event: SaunaEventData;
  row: SessionRow;
  quantity: { value: number; max: number; onChange: (people: number) => void };
  selected: boolean;
  program: SaunaProgram | null;
  children: number;
}

function SessionPrice({ event, program, quantity, children, row }: SessionDetails) {
  const { price, adults, children: childCount } = sessionPartyPrice(event.pricePerPerson, program, quantity.value, children);
  const unit = formatEuro(program?.price ?? event.pricePerPerson);
  const note = program?.pricing === "group" ? row.rate : program?.pricing === "family"
    ? `${adults} × ${unit} / suaug.${childCount ? ` + ${childCount} × ${formatEuro(program.childPrice ?? program.price)} / vaikui` : ""}`
    : `${quantity.value} × ${unit} / asm.`;
  // A session on sale (no program) shows its pre-sale price struck through before the per-person line.
  return <BookingPrice amount={formatEuro(price)} note={!program && row.regularRate ? <><PriceWas>{row.regularRate}</PriceWas>{note}</> : note} />;
}

export function SaunaSessionDialog({ open, details, onClose, onSelect, onSelectedFocus, actionLabel, register }: {
  open: boolean;
  details?: SessionDetails;
  /** The free registration form, shown in the footer instead of seats and price for a session without a seat limit. */
  register?: ReactNode;
  onClose: () => void;
  onSelect: () => void;
  onSelectedFocus?: () => void;
  actionLabel?: string;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const confirmed = useRef(false);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-xl"
        onOpenAutoFocus={(event) => {
          confirmed.current = false;
          returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          event.preventDefault();
          title.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (confirmed.current && onSelectedFocus) onSelectedFocus();
          else if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true });
        }}
      >
        <DialogPhotoClose />
        {details ? <SessionShareButton key={details.event.key} eventId={details.event.key} title={details.row.title} /> : null}
        <header className="shrink-0 space-y-2 border-b border-line p-5 sm:p-6">
          {/* When it is, above the title; the row also clears the two buttons in the corner (owner). */}
          <p className="flex min-h-8 items-center pr-28 text-xs font-bold first-letter:uppercase">
            <span className="first-letter:uppercase">{details ? `${sessionDate.format(toSaunaEvent(details.event).date)}, ${details.row.time}` : "Seansas"}</span>
          </p>
          <DialogTitle ref={title} tabIndex={-1} className="font-display text-heading outline-none">
            {details?.row.title ?? "Seansas nepasiekiamas"}
          </DialogTitle>
          <DialogDescription className={details ? "sr-only" : "text-copy"}>
            {details ? "Pirties seanso informacija ir vietų pasirinkimas." : "Šio seanso rezervuoti nebegalima. Kitus seansus rasi rezervacijos kalendoriuje."}
          </DialogDescription>
        </header>
        {details ? (
          <>
            {/* Details scroll; the price and booking footer below stays in view (owner). */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              <BookingFacts facts={[
                ["Vieta", details.event.venue || "Pirtis Marse"],
                ["Laisvos vietos", <AvailabilityCount key="seats" free={details.event.spotsLeft} capacity={details.event.capacity} binary unlimited={details.row.registration} />],
              ]} />
              {details.row.description || details.row.details || details.row.host ? (
                <section className="space-y-2 border border-line p-3">
                  <h3 className="text-micro font-bold uppercase">Apie seansą</h3>
                  {details.row.host ? <SaunaHost name={details.row.host} photoUrl={details.row.hostPhotoUrl} bio={details.row.hostBio} href={details.row.hostHref} /> : null}
                  {details.row.description ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{details.row.description}</p> : null}
                  {details.row.details ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{details.row.details}</p> : null}
                </section>
              ) : null}
              {/* A session without a seat limit: the free registration form scrolls with the details (it is taller than a footer). */}
              {details.row.registration && !details.row.blocked ? (
                <section aria-label="Registracija" className="space-y-3 border-t border-line pt-5">
                  <p className="text-item font-bold">{details.row.rate}</p>
                  {register}
                </section>
              ) : null}
            </div>
            {details.row.registration && !details.row.blocked ? null : <footer className="shrink-0 space-y-5 border-t border-line bg-popover p-5 sm:p-6">
              {details.row.blocked ? (
                <>
                  <p className="text-item font-bold">
                    {details.row.regularRate ? <PriceWas>{details.row.regularRate}</PriceWas> : null}
                    {details.row.rate}
                  </p>
                  <p className="text-xs text-rust-ink">{details.event.spotsLeft > 0 || details.row.registration ? "Seanso laikas kertasi su tavo planu." : "Laisvų vietų nebeliko."}</p>
                </>
              ) : (
                <>
                  <PriceWithQuantity label="Vietų skaičius" {...details.quantity} min={1} editable updateOnInput price={<SessionPrice {...details} />} />
                  <Cta tone="dark" small className={PLAN_PRIMARY_CLASS} onClick={() => {
                    confirmed.current = true;
                    onSelect();
                  }}>{actionLabel ?? (details.selected ? "Grįžti į planą" : "Pridėti į planą")}</Cta>
                </>
              )}
            </footer>}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
