"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { createEventTicket, registerForEvent } from "@/app/actions/requests";
import { ArrowButton } from "@/components/booking/arrow-button";
import { BookingPrice } from "@/components/booking/booking-price";
import { DialogBackButton } from "@/components/dialog-back-button";
import { DialogStickyFooter } from "@/components/dialog-sticky-footer";
import { EmbeddableForm, submitButtonProps } from "@/components/booking/embeddable-form";
import { PhoneGate } from "@/components/booking/phone-gate";
import { PriceWithQuantity } from "@/components/booking/price-with-quantity";
import { ContactFields } from "@/components/quads/contact-fields";
import { DialogPhotoClose } from "@/components/reservation/dialog-photo-close";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { parseDay } from "@/lib/admin/format";
import { trackLead } from "@/lib/analytics";
import { formatEuro } from "@/lib/coupons";
import type { ParkEventData } from "@/lib/park-events";
import { PaidLessonForm } from "./paid-lesson-form";
import { dateLineLabel } from "@/lib/sauna";
import { messageContactSchema, type MessageContactValues } from "@/lib/request-schema";

const MAX_PEOPLE = 20;

/**
 * Sign-up for one wakeboard lesson (an `akademija` event, ADR-0197). A priced lesson with a seat limit is paid online
 * (`PaidLessonForm`, ADR-0210). Otherwise: people and contact details behind the phone / account gate; a free lesson with a
 * limit becomes a ticket the team confirms, one without a limit a confirmed registration.
 */
export function LessonBookingDialog({ lesson, payments, open, onClose, onBack, initialPeople = 1 }: { initialPeople?: number; /** Back to the training's popup. */ onBack: () => void; lesson: ParkEventData; /** Online payment is on. */ payments: boolean; open: boolean; onClose: () => void }) {
  const priced = (lesson.price ?? 0) > 0;
  const limited = lesson.capacity !== undefined;
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent showCloseButton={false} className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-xl">
        <DialogPhotoClose />
        <header className="shrink-0 space-y-3 p-6 pr-18">
          <DialogBackButton onClick={onBack} />
          <DialogTitle className="font-display text-heading font-bold uppercase">Užbaik rezervaciją</DialogTitle>
          <DialogDescription className="text-copy">{lesson.title}, {dateLineLabel(parseDay(lesson.date))} {lesson.time}</DialogDescription>
        </header>
        <div className="min-h-0 overflow-y-auto p-6 pt-0">
          {priced && !limited ? (
            // A registration is free, so a priced lesson without a seat limit has no way to be booked online.
            <p className="text-sm">Dėl registracijos į šią treniruotę susisiek su Marso Akademija.</p>
          ) : priced && payments ? (
            <PaidLessonForm lesson={lesson} initialPeople={initialPeople} max={Math.max(1, Math.min(MAX_PEOPLE, lesson.spotsLeft ?? MAX_PEOPLE))} />
          ) : (
            <PhoneGate description="Registracijai patvirtink telefono numerį arba el. paštą: atsiųsime vienkartinį kodą.">
              <LessonForm lesson={lesson} initialPeople={initialPeople} />
            </PhoneGate>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LessonForm({ lesson, initialPeople }: { lesson: ParkEventData; initialPeople: number }) {
  const limited = lesson.capacity !== undefined;
  const [people, setPeople] = useState(initialPeople);
  const [reference, setReference] = useState<string | null>(null);
  const form = useForm<MessageContactValues>({
    resolver: zodResolver(messageContactSchema),
    defaultValues: { customerName: "", customerPhone: "", customerEmail: "", website: "", message: "" },
  });
  const total = (lesson.price ?? 0) * people;
  const max = limited ? Math.max(1, Math.min(MAX_PEOPLE, lesson.spotsLeft ?? MAX_PEOPLE)) : MAX_PEOPLE;

  const submit = form.handleSubmit(async (values) => {
    const input = { eventId: lesson.key, people, ...values };
    const result = limited ? await createEventTicket(input) : await registerForEvent(input);
    if ("error" in result) return form.setError("root", { message: result.error.message });
    trackLead("event_registration", { itemName: lesson.title, value: result.data.total });
    setReference(result.data.reference);
  });

  if (reference) {
    return (
      <p role="status" className="text-sm">
        Registracija į „{lesson.title}“ priimta. Nr. {reference}.{" "}
        {limited && total > 0 ? "Dėl apmokėjimo su tavimi susisieks komanda. " : ""}
        Patvirtinimą atsiuntėme SMS žinute arba el. paštu; registraciją matysi ir skiltyje „Mano rezervacijos“.
      </p>
    );
  }

  return (
    <FormProvider {...form}>
      <EmbeddableForm embedded={false} onSubmit={submit} label={`Registracija: ${lesson.title}`} className="space-y-4">
        <ContactFields idPrefix={`lesson-${lesson.key}`} />
        <DialogStickyFooter>
          <PriceWithQuantity label="Žmonių" value={people} onChange={setPeople} min={1} max={max}
            price={<BookingPrice amount={lesson.price === null ? "Nemokama" : formatEuro(total)} />}
            note={lesson.price === null ? "Registracija nemokama." : "Dėl apmokėjimo su tavimi susisieks komanda."} />
          {form.formState.errors.root ? <p role="alert" className="text-sm text-rust-ink">{form.formState.errors.root.message}</p> : null}
          <ArrowButton fullWidth {...submitButtonProps(false, submit)} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Siunčiama..." : "Registruotis"}
          </ArrowButton>
        </DialogStickyFooter>
      </EmbeddableForm>
    </FormProvider>
  );
}
