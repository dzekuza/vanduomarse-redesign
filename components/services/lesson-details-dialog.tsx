"use client";

import { useState } from "react";
import { BookingPrice } from "@/components/booking/booking-price";
import { PriceWithQuantity } from "@/components/booking/price-with-quantity";
import { Cta } from "@/components/cta";
import { PersonPhoto } from "@/components/person-photo";
import { PriceWas } from "@/components/price-was";
import { BookingFacts } from "@/components/reservation/booking-facts";
import { DialogPhotoClose } from "@/components/reservation/dialog-photo-close";
import { PLAN_PRIMARY_CLASS } from "@/components/reservation/plan-actions";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { parseDay } from "@/lib/admin/format";
import { formatEuro } from "@/lib/coupons";
import type { ParkEventData } from "@/lib/park-events";
import { AvailabilityCount } from "./availability-count";

const lessonDate = new Intl.DateTimeFormat("lt-LT", { dateStyle: "long" });
export const MAX_LESSON_PEOPLE = 20;

/**
 * A lesson's popup, laid out like a sauna session's (owner, 2026-12-29): facts, the coach and the text, with the places,
 * the total and "Rezervuoti" pinned below. "Rezervuoti" goes on to the sign-up popup with the chosen number of places.
 */
export function LessonDetailsDialog({ lesson, onClose, onReserve, initialPeople = 1 }: { initialPeople?: number; lesson: ParkEventData; onClose: () => void; onReserve: (people: number) => void }) {
  const [people, setPeople] = useState(initialPeople);
  const full = lesson.spotsLeft === 0;
  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent showCloseButton={false} className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-xl">
        <DialogPhotoClose />
        <header className="shrink-0 space-y-2 border-b border-line p-5 pr-16 sm:p-6 sm:pr-18">
          <p className="text-micro uppercase text-copy">Treniruotė</p>
          <DialogTitle className="font-display text-heading">{lesson.title}</DialogTitle>
          <DialogDescription className="sr-only">Treniruotės informacija ir vietų pasirinkimas.</DialogDescription>
        </header>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          <BookingFacts facts={[
            ["Data", lessonDate.format(parseDay(lesson.date))],
            ["Laikas", lesson.endTime ? `${lesson.time}-${lesson.endTime}` : lesson.time],
            ["Vieta", lesson.place || "Vanduo Marse"],
            ["Laisvos vietos", <AvailabilityCount key="seats" free={lesson.spotsLeft ?? 0} capacity={lesson.capacity} binary unlimited={lesson.capacity === undefined} />],
          ]} />
          {lesson.blurb || lesson.host ? (
            <section className="space-y-2 border border-line p-3">
              <h3 className="text-micro font-bold uppercase">Apie treniruotę</h3>
              {lesson.host ? (
                <div className="flex items-start gap-3">
                  {lesson.hostPhotoUrl ? <PersonPhoto url={lesson.hostPhotoUrl} className="size-14" /> : null}
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-bold">Treneris · {lesson.host}</p>
                    {lesson.hostBio ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{lesson.hostBio}</p> : null}
                  </div>
                </div>
              ) : null}
              {lesson.blurb ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{lesson.blurb}</p> : null}
            </section>
          ) : null}
        </div>
        <footer className="shrink-0 space-y-5 border-t border-line bg-popover p-5 sm:p-6">
          {full ? <p className="text-xs text-rust-ink">Laisvų vietų nebeliko.</p> : (
            <>
              <PriceWithQuantity label="Vietų skaičius" free={lesson.capacity === undefined ? undefined : lesson.spotsLeft} value={people} onChange={setPeople} min={1} max={Math.max(1, Math.min(MAX_LESSON_PEOPLE, lesson.spotsLeft ?? MAX_LESSON_PEOPLE))} editable updateOnInput price={
                <BookingPrice
                  amount={lesson.price === null ? "Nemokama" : formatEuro(lesson.price * people)}
                  note={lesson.price === null ? "Registracija nemokama." : (
                    <>{lesson.regularPrice !== undefined ? <PriceWas>{formatEuro(lesson.regularPrice)}</PriceWas> : null}{people} × {formatEuro(lesson.price)} / asm.</>
                  )}
                />
              } />
              <Cta tone="dark" small className={PLAN_PRIMARY_CLASS} onClick={() => onReserve(people)}>Rezervuoti</Cta>
            </>
          )}
        </footer>
      </DialogContent>
    </Dialog>
  );
}
