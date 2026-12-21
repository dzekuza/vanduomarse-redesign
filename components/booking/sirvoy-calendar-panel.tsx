"use client";

import { useEffect, useRef, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { SirvoyWidget } from "@/components/booking/sirvoy-widget";
import { ALL_TYPES, partyLabel, StayPartyFields } from "@/components/booking/stay-party-fields";
import { StayRangeField, type StayRange, type StayRangeEdit } from "@/components/booking/stay-range-field";
import { Cta } from "@/components/cta";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { StickyBookingBar } from "@/components/booking/sticky-booking-bar";
import { lowestStayPrice, nightsLabel } from "@/lib/cabin";
import type { CabinPageData } from "@/lib/data/public-types";
import { dateKey, nextDays } from "@/lib/sauna";
import { SIRVOY_CATEGORY, SIRVOY_CHOOSE_EVENT, SIRVOY_FORM_ID } from "@/lib/sirvoy";

const DAY = new Intl.DateTimeFormat("lt-LT", { month: "long", day: "numeric" });

/** Dates, cabin type and guests on our page, then Sirvoy's free cabins for them in a dialog behind "Rezervuoti dabar". */
export function SirvoyCalendarPanel({ data }: { data: CabinPageData }) {
  const [range, setRange] = useState<StayRange>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StayRangeEdit>();
  const [typeId, setTypeId] = useState(ALL_TYPES);
  const [guests, setGuests] = useState(2);
  const panel = useRef<HTMLDivElement>(null);
  const { checkIn } = range;
  // Sirvoy needs both dates; with only an arrival picked it gets one night.
  const checkOut = range.checkOut ?? (checkIn ? dateKey(nextDays(checkIn, 2)[1]) : undefined);
  const types = data.stayTypes.filter((type) => type.active && type.kind === "namelis");
  const typeLabel = types.find((type) => type.id === typeId)?.label;
  const lowest = lowestStayPrice(types, "namelis");
  const dates = checkIn && checkOut ? `${DAY.format(nextDays(checkIn, 1)[0])} – ${DAY.format(nextDays(checkOut, 1)[0])}` : undefined;

  /** Without dates Sirvoy would open on its own search form, so ask for them here first. */
  function book() {
    if (checkIn) return setOpen(true);
    panel.current?.scrollIntoView({ block: "nearest" });
    setEditing("checkIn");
  }

  useEffect(() => {
    const choose = (event: Event) => {
      if (event instanceof CustomEvent) setTypeId(String(event.detail));
      if (checkIn) return setOpen(true);
      panel.current?.scrollIntoView({ block: "nearest" });
      setEditing("checkIn");
    };
    window.addEventListener(SIRVOY_CHOOSE_EVENT, choose);
    return () => window.removeEventListener(SIRVOY_CHOOSE_EVENT, choose);
  }, [checkIn]);

  return (
    <>
      <div ref={panel} className="space-y-3 p-3 sm:p-4">
        <h2 id="service-booking-title" tabIndex={-1} data-booking-focus className="text-tile font-bold outline-none">Rezervuoti</h2>
        <p className="text-sm text-copy">Pasirink datas, namelį ir svečių skaičių.</p>
        <StayRangeField data={data} value={range} onChange={setRange} editing={editing} onEditingChange={setEditing} />
        <StayPartyFields types={types} typeId={typeId} onTypeChange={setTypeId} guests={guests} onGuestsChange={setGuests} />
        <Cta tone="coral" className="w-full" aria-haspopup="dialog" onClick={book}>Rezervuoti dabar</Cta>
      </div>
      <StickyBookingBar
        target={panel}
        title={lowest === null ? "Nameliai prie vandens" : `Nuo ${lowest} € / naktį`}
        detail={dates ?? "Pasirink datas"}
        onBook={book}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        {/* A compact card over the page, like a room picker: close button, title, then Sirvoy's rooms. */}
        <DialogContent
          showCloseButton={false}
          className="theme-reservation flex max-h-9/10 flex-col gap-0 overflow-hidden bg-white p-0 text-ink ring-0 sm:max-w-xl"
        >
          <header className="flex shrink-0 items-start justify-between gap-3 px-4 pt-4 sm:px-5">
            <div className="min-w-0 pt-1">
              <DialogTitle className="font-display text-heading normal-case">Pasirink namelį</DialogTitle>
              <DialogDescription className="mt-1 text-xs text-copy">
                {checkIn && checkOut
                  ? `${DAY.format(nextDays(checkIn, 1)[0])} – ${DAY.format(nextDays(checkOut, 1)[0])} · ${nightsLabel(Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000))} · ${typeLabel ?? "Visi nameliai"} · ${partyLabel(guests)}`
                  : "Pasirink datas, namelį ir įvesk duomenis."}
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button variant="ghost" className="size-11 shrink-0 rounded-full" aria-label="Uždaryti">
                <XIcon aria-hidden className="size-5" />
              </Button>
            </DialogClose>
          </header>
          <div className="min-h-0 flex-auto overflow-y-auto pt-3">
            {/* Sirvoy sizes its frame 100px taller than its content; the wrapper trims that spare strip. */}
            <div className="overflow-hidden">
              <div className="-mb-20">
                <SirvoyWidget
                  formId={SIRVOY_FORM_ID}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  category={SIRVOY_CATEGORY[typeId]}
                  guests={guests}
                />
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
