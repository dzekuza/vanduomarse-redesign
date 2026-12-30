"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { loadCurrentCustomer, saveCustomerName } from "@/app/actions/customer";
import { startReservationCheckout } from "@/app/actions/payments";
import { ArrowButton } from "@/components/booking/arrow-button";
import { BookingPrice } from "@/components/booking/booking-price";
import { PriceWithQuantity } from "@/components/booking/price-with-quantity";
import { DialogStickyFooter } from "@/components/dialog-sticky-footer";
import { AccountStep, type AccountValues } from "@/components/reservation/account-step";
import { ReservationSubmitDetails } from "@/components/reservation/reservation-submit-details";
import { useReleaseOnBrowserBack } from "@/hooks/use-release-on-back";
import { trackCheckout } from "@/lib/analytics";
import { formatEuro } from "@/lib/coupons";
import type { Customer } from "@/lib/customer-types";
import { customerNameSchema } from "@/lib/customer-schema";
import type { ParkEventData } from "@/lib/park-events";

const schema = z.object({ customerName: customerNameSchema, discountCode: z.string() });

/** A priced training, paid online like a sauna session (ADR-0210): sign in, pick the people, pay at Stripe. */
export function PaidLessonForm({ lesson, max, initialPeople = 1 }: { lesson: ParkEventData; max: number; initialPeople?: number }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [people, setPeople] = useState(Math.min(initialPeople, max));
  const [redirecting, setRedirecting] = useState(false);
  const form = useForm<AccountValues>({ resolver: zodResolver(schema), defaultValues: { customerName: "", discountCode: "" } });
  const total = (lesson.price ?? 0) * people;
  const busy = form.formState.isSubmitting || redirecting;

  useEffect(() => {
    let current = true;
    void loadCurrentCustomer()
      .catch(() => null)
      .then((signedIn) => {
        if (!current || !signedIn) return;
        setCustomer(signedIn);
        if (!form.getValues("customerName") && signedIn.name) form.setValue("customerName", signedIn.name);
      });
    return () => {
      current = false;
    };
  }, [form]);

  // Back from Stripe with the browser's Back button: the unpaid payment is cancelled and the form works again.
  useReleaseOnBrowserBack((released) => {
    setRedirecting(false);
    if (released > 0) form.setError("root", { message: "Mokėjimas nebuvo atliktas, todėl vietos nelaikome. Galite pabandyti dar kartą." });
  });

  const submit = form.handleSubmit(async ({ customerName }) => {
    if (!customer) return;
    void saveCustomerName(customerName).catch(() => null);
    const result = await startReservationCheckout({ contact: { customerName }, requests: [{ type: "eventTicket", input: { eventId: lesson.key, people } }] });
    if ("error" in result) {
      if (result.error.code === "unauthorized") setCustomer(null);
      return form.setError("root", { message: result.error.message });
    }
    trackCheckout("event_registration", { itemName: lesson.title, value: total });
    setRedirecting(true);
    window.location.assign(result.data.url);
  });

  return (
    <FormProvider {...form}>
      <form
        // The dialog is portalled, but React still bubbles its submit to a reservation form around the panel.
        onSubmit={(event) => {
          event.stopPropagation();
          void submit(event);
        }}
        noValidate aria-label={`Registracija: ${lesson.title}`} className="space-y-5">
        <AccountStep customer={customer} onCustomer={setCustomer} />
        <ReservationSubmitDetails payments error={false} />
        <DialogStickyFooter>
          <PriceWithQuantity label="Žmonių" value={people} onChange={setPeople} min={1} max={max} price={<BookingPrice amount={formatEuro(total)} />} />
          <ReservationSubmitDetails payments={false} />
          <ArrowButton fullWidth type="submit" disabled={!customer || busy}>
            {redirecting ? "Nukreipiame į mokėjimą..." : busy ? "Siunčiama..." : `Mokėti ${formatEuro(total)}`}
          </ArrowButton>
        </DialogStickyFooter>
      </form>
    </FormProvider>
  );
}
