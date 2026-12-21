"use client";

import { EnvelopeSimpleIcon, PhoneIcon } from "@phosphor-icons/react";
import { ACTION_LABEL, NEXT_STATUSES, useBookingStatus } from "./booking-actions";
import { useAdmin } from "../admin-store";
import { PaymentActions } from "../payment-actions";
import { PaymentNote } from "../payment-note";
import { BookingStatusBadge, PaymentBadge } from "../status-badge";
import { BOOKING_SOURCE } from "@/lib/admin/labels";
import { bookingTypeLabel, bookingWhen, formatDateTime, formatDay, formatEur } from "@/lib/admin/format";
import type { Booking } from "@/lib/admin/types";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CustomerLink } from "../customer-link";

interface BookingSheetProps {
  booking: Booking | null;
  onOpenChange: (open: boolean) => void;
}

/** Side panel with the full booking, contact shortcuts and status actions. */
export function BookingSheet({ booking, onOpenChange }: BookingSheetProps) {
  const { change, remove, dialog } = useBookingStatus(() => onOpenChange(false));
  const { saunas, stayTypes } = useAdmin();
  const saunaName = saunas.find((s) => s.id === booking?.saunaId)?.name;
  return (
    <Sheet open={!!booking} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-md">
        {booking ? (
          <>
            <SheetHeader>
              <SheetTitle className="flex flex-wrap items-center gap-2">
                {booking.reference} <BookingStatusBadge status={booking.status} byCustomer={booking.cancelledByCustomer} /> <PaymentBadge payment={booking.payment} method={booking.paymentMethod} />
              </SheetTitle>
              <SheetDescription>Gauta {formatDateTime(booking.createdAt)}</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <PaymentNote payment={booking.payment} paidAt={booking.paidAt} method={booking.paymentMethod} />
              <PaymentActions kind="booking" id={booking.id} status={booking.status} source={booking.source} payment={booking.payment} paidAt={booking.paidAt} email={booking.customer.email} />
            </div>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-4 px-4 text-sm sm:grid-cols-2">
              {[
                ["Tipas", saunaName ?? bookingTypeLabel(booking, stayTypes)],
                ["Data", formatDay(booking.date)],
                ["Laikas", bookingWhen(booking)],
                ["Svečiai", booking.guests === null ? "Nenurodyta" : `${booking.guests} asm.`],
                ["Priedai", booking.extras.length ? booking.extras.join(", ") : "-"],
                ["Suma", formatEur(booking.total)],
                ["Šaltinis", BOOKING_SOURCE[booking.source ?? "svetaine"]],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="mt-0.5 font-normal">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mx-4 space-y-2 border-t pt-4 text-sm">
              <p className="font-medium">
                <CustomerLink name={booking.customer.name} riderId={booking.riderId} phone={booking.customer.phone} email={booking.customer.email} />
              </p>
              {booking.customer.email ? (
                <a href={`mailto:${booking.customer.email}`} className="flex min-h-11 items-center gap-2 hover:text-rust">
                  <EnvelopeSimpleIcon size={18} /> {booking.customer.email}
                </a>
              ) : null}
              <a href={`tel:${booking.customer.phone.replace(/\s/g, "")}`} className="flex min-h-11 items-center gap-2 hover:text-rust">
                <PhoneIcon size={18} /> {booking.customer.phone}
              </a>
            </div>
            {booking.note ? <blockquote className="mx-4 border-l-2 border-rust pl-3 text-sm">{booking.note}</blockquote> : null}
            <SheetFooter className="flex-col gap-2 sm:flex-col">
              {NEXT_STATUSES[booking.status].map((s) => (
                <Button key={s} variant={s === "atsaukta" ? "destructive" : s === "patvirtinta" ? "default" : "outline"} onClick={() => change(booking, s)}>
                  {ACTION_LABEL[s]}
                </Button>
              ))}
              {booking.status === "atsaukta" ? (
                <Button variant="outline" className="text-destructive" onClick={() => remove(booking)}>
                  Pašalinti
                </Button>
              ) : null}
            </SheetFooter>
          </>
        ) : null}
        {dialog}
      </SheetContent>
    </Sheet>
  );
}
