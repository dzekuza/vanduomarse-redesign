"use client";

import { XIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { StayRangeCalendar, WEEKDAYS } from "@/components/booking/stay-range-calendar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { freeStayUnitsOfKind, MAX_STAY_NIGHTS, nightsLabel, stayBookingDays } from "@/lib/cabin";
import type { CabinPageData } from "@/lib/data/public-types";
import { dateKey, nextDays } from "@/lib/sauna";
import { cn } from "@/lib/utils";

const DATE_LABEL = new Intl.DateTimeFormat("lt-LT", { month: "long", day: "numeric" });

export interface StayRange {
  checkIn?: string;
  checkOut?: string;
}

const nightsBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** "Atvykimas" and "Išvykimas" fields; either one opens the range calendar in a popover. */
export type StayRangeEdit = "checkIn" | "checkOut" | undefined;

interface StayRangeFieldProps {
  data: CabinPageData;
  value: StayRange;
  onChange: (range: StayRange) => void;
  /** Which date the open calendar edits; the parent owns it so it can ask for dates before booking. */
  editing: StayRangeEdit;
  onEditingChange: (editing: StayRangeEdit) => void;
}

export function StayRangeField({ data, value, onChange, editing, onEditingChange: setEditing }: StayRangeFieldProps) {
  const { today, stayTypes, availability } = data;
  const { checkIn, checkOut } = value;
  const opener = useRef<HTMLButtonElement>(null);
  const lastArrival = dateKey(nextDays(today, stayBookingDays(stayTypes, today, "namelis")).at(-1) as Date);
  const freeUnits = (from: string, nights: number) => freeStayUnitsOfKind(stayTypes, availability, nextDays(from, 1)[0], nights, "namelis");
  const free = (from: string, nights: number) => freeUnits(from, nights) > 0;
  const listed = (key: string) => key >= today && key <= lastArrival;
  const canArrive = (key: string) => listed(key) && free(key, 1);
  const canLeave = (from: string, key: string) => {
    const nights = nightsBetween(from, key);
    return nights >= 1 && nights <= MAX_STAY_NIGHTS && free(from, nights);
  };
  const leaving = editing === "checkOut" && Boolean(checkIn);
  const mobile = useIsMobile();
  // Months from today to the last arrival, plus the one a stay can end in.
  const [lastYear, lastMonth] = lastArrival.split("-").map(Number);
  const [thisYear, thisMonth] = today.split("-").map(Number);
  const monthCount = (lastYear - thisYear) * 12 + (lastMonth - thisMonth) + 2;

  function select(key: string) {
    if (leaving && checkIn && canLeave(checkIn, key)) {
      onChange({ checkIn, checkOut: key });
      setEditing(undefined);
      return;
    }
    onChange({ checkIn: key, checkOut: checkOut && canLeave(key, checkOut) ? checkOut : undefined });
    setEditing("checkOut");
  }

  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;

  return (
    <Popover open={Boolean(editing) && !mobile} onOpenChange={(open) => !open && setEditing(undefined)}>
      {/* The trigger anchors the popover; each field says which date it edits. */}
      <PopoverTrigger asChild>
        <div
          role="group"
          aria-label="Datos"
          className="grid grid-cols-2 border border-ink"
          onClick={(event) => event.preventDefault()}
        >
          {(["checkIn", "checkOut"] as const).map((field) => (
            <button
              key={field}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={editing === field}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setEditing(field === "checkOut" && !checkIn ? "checkIn" : field);
              }}
              className={cn(
                "flex min-h-14 flex-col items-start justify-center px-3 text-left",
                field === "checkOut" && "border-l border-ink",
                editing === field && "bg-muted",
              )}
            >
              <span className="text-micro font-bold uppercase">{field === "checkIn" ? "Atvykimas" : "Išvykimas"}</span>
              <span className={cn("text-xs", !value[field] && "text-copy")}>{value[field] ?? "Pridėti datą"}</span>
            </button>
          ))}
        </div>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Pasirink datas"
        className="space-y-4 border-0 bg-white p-3 shadow-float md:p-6"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus({ preventScroll: true });
        }}
      >
        {/* Takes the calendar's width, so a long summary wraps instead of widening the popover. */}
        <div className="w-0 min-w-full">
          <p className="text-heading font-bold">{nights ? nightsLabel(nights) : leaving ? "Pasirink išvykimą" : "Pasirink atvykimą"}</p>
          <p className="text-xs text-copy">
            {checkIn && checkOut
              ? `${DATE_LABEL.format(nextDays(checkIn, 1)[0])} – ${DATE_LABEL.format(nextDays(checkOut, 1)[0])} · laisvų namelių: ${freeUnits(checkIn, nights)}`
              : "Pasirink naktis, kai yra laisvų namelių."}
          </p>
        </div>
        <StayRangeCalendar
          start={checkIn}
          end={checkOut}
          today={today}
          onSelect={select}
          isDisabled={(key) => !((leaving && checkIn && canLeave(checkIn, key)) || canArrive(key))}
          isListed={listed}
          isTaken={(key) => !free(key, 1)}
        />
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-ink" />
            Laisva
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="bg-dust-soft px-1 text-copy line-through">12</span>
            Užimta
          </li>
        </ul>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" className="min-h-11 rounded-none text-xs underline underline-offset-4" onClick={() => { onChange({}); setEditing("checkIn"); }}>
            Išvalyti datas
          </Button>
          <Button className="min-h-11 rounded-none bg-ink px-5 text-xs font-bold text-foam hover:bg-ink-soft" onClick={() => setEditing(undefined)}>
            Uždaryti
          </Button>
        </div>
      </PopoverContent>
      {/* Phones: a bottom sheet with the months stacked, a Clear / Save footer, like a room-booking app. */}
      <Sheet open={Boolean(editing) && mobile} onOpenChange={(open) => !open && setEditing(undefined)}>
        <SheetContent side="bottom" showCloseButton={false} className="data-[side=bottom]:h-[92svh] gap-0 bg-white p-0">
          <div className="flex items-center justify-between px-2 pt-2">
            <SheetClose asChild>
              <Button variant="ghost" className="size-11 rounded-full" aria-label="Uždaryti">
                <XIcon aria-hidden className="size-5" />
              </Button>
            </SheetClose>
            <Button variant="ghost" className="min-h-11 rounded-none px-3 text-sm font-bold underline underline-offset-4" onClick={() => { onChange({}); setEditing("checkIn"); }}>
              Išvalyti datas
            </Button>
          </div>
          <div className="space-y-1 px-5 pb-3">
            <SheetTitle className="font-display text-heading normal-case">{nights ? nightsLabel(nights) : leaving ? "Pasirink išvykimą" : "Pasirink atvykimą"}</SheetTitle>
            <SheetDescription className="text-sm text-copy">
              {checkIn && checkOut
                ? `${DATE_LABEL.format(nextDays(checkIn, 1)[0])} – ${DATE_LABEL.format(nextDays(checkOut, 1)[0])} · laisvų namelių: ${freeUnits(checkIn, nights)}`
                : "Pasirink naktis, kai yra laisvų namelių."}
            </SheetDescription>
          </div>
          <div aria-hidden className="grid grid-cols-7 border-b border-line px-5 pb-2">
            {WEEKDAYS.map((day) => <span key={day} className="text-center text-xs text-copy">{day}</span>)}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" data-lenis-prevent>
            <StayRangeCalendar
              start={checkIn}
              end={checkOut}
              today={today}
              onSelect={select}
              isDisabled={(key) => !((leaving && checkIn && canLeave(checkIn, key)) || canArrive(key))}
              isListed={listed}
              isTaken={(key) => !free(key, 1)}
              scrolling={{ monthCount }}
            />
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-line px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <p className="min-w-0 text-sm font-bold">{nights ? nightsLabel(nights) : "Pasirink datas"}</p>
            <Button className="min-h-11 rounded-none bg-ink px-6 text-sm font-bold text-foam hover:bg-ink-soft" disabled={!checkIn || !checkOut} onClick={() => setEditing(undefined)}>
              Išsaugoti
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </Popover>
  );
}
