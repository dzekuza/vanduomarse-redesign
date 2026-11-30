"use client";

import { trackLead } from "@/lib/analytics";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { registerForEvent } from "@/app/actions/requests";
import { ArrowButton } from "@/components/booking/arrow-button";
import { EmbeddableForm, submitButtonProps } from "@/components/booking/embeddable-form";
import { PhoneGate } from "@/components/booking/phone-gate";
import { Stepper } from "@/components/booking/stepper";
import { ContactFields } from "@/components/quads/contact-fields";
import { Textarea } from "@/components/ui/textarea";
import { messageContactSchema, type MessageContactValues } from "@/lib/request-schema";

/**
 * Registration for an event without a seat limit (/renginiai, the sauna booking panel); staff see it in /admin/uzklausos.
 * Always behind the phone gate: `register_for_event` only takes a verified phone, so the number is confirmed by SMS first
 * (or already is, for the whole tab). `embedded` renders the gate and the form without <form> elements, for use inside
 * another form such as the reservation flow (ADR-0159).
 */
export function EventRegister({ eventId, title, embedded = false }: { eventId: string; title: string; embedded?: boolean }) {
  return (
    <PhoneGate embedded={embedded} description="Registracijai patvirtink telefono numerį: atsiųsime 6 skaitmenų kodą SMS žinute.">
      <EventRegisterForm eventId={eventId} title={title} embedded={embedded} />
    </PhoneGate>
  );
}

function EventRegisterForm({ eventId, title, embedded }: { eventId: string; title: string; embedded: boolean }) {
  const [people, setPeople] = useState(1);
  const [sent, setSent] = useState(false);
  const form = useForm<MessageContactValues>({
    resolver: zodResolver(messageContactSchema),
    defaultValues: { customerName: "", customerPhone: "", customerEmail: "", website: "", message: "" },
  });

  const submit = form.handleSubmit(async (values) => {
    const result = await registerForEvent({ eventId, people, ...values });
    if ("error" in result) return form.setError("root", { message: result.error.message });
    trackLead("event_registration", { itemName: title });
    setSent(true);
  });

  if (sent) {
    return (
      <p role="status" className="text-sm">
        Ačiū, registraciją „{title}“ gavome. Susisieksime telefonu arba el. paštu.
      </p>
    );
  }

  return (
    <FormProvider {...form}>
      <EmbeddableForm embedded={embedded} onSubmit={submit} label={`Registracija: ${title}`} className="space-y-4">
        <Stepper label="Žmonių" value={people} onChange={setPeople} min={1} max={20} />
        <ContactFields idPrefix={`reg-${eventId}`} />
        <Textarea placeholder="Komentaras (nebūtina)" aria-label="Komentaras" {...form.register("message")} />
        {form.formState.errors.root ? (
          <p role="alert" className="text-sm text-destructive">
            {form.formState.errors.root.message}
          </p>
        ) : null}
        <ArrowButton fullWidth {...submitButtonProps(embedded, submit)} disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Siunčiama..." : "Registruotis"}
        </ArrowButton>
      </EmbeddableForm>
    </FormProvider>
  );
}
