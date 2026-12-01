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
 * Registration for an event without a seat limit (/renginiai, the sauna booking panel); it is a confirmed free ticket (ADR-0164), so it shows in the calendar and the visitor gets the confirmation.
 * Always behind the gate (ADR-0159, ADR-0160): a phone confirmed by SMS code, an email or a signed-in account, with the
 * same form as the account login. `embedded` renders the form without a <form> element, for use inside another form such
 * as the reservation flow.
 */
export function EventRegister({ eventId, title, embedded = false }: { eventId: string; title: string; embedded?: boolean }) {
  return (
    <PhoneGate description="Registracijai patvirtink telefono numerį arba el. paštą: atsiųsime vienkartinį kodą.">
      <EventRegisterForm eventId={eventId} title={title} embedded={embedded} />
    </PhoneGate>
  );
}

function EventRegisterForm({ eventId, title, embedded }: { eventId: string; title: string; embedded: boolean }) {
  const [people, setPeople] = useState(1);
  const [reference, setReference] = useState<string | null>(null);
  const form = useForm<MessageContactValues>({
    resolver: zodResolver(messageContactSchema),
    defaultValues: { customerName: "", customerPhone: "", customerEmail: "", website: "", message: "" },
  });

  const submit = form.handleSubmit(async (values) => {
    const result = await registerForEvent({ eventId, people, ...values });
    if ("error" in result) return form.setError("root", { message: result.error.message });
    trackLead("event_registration", { itemName: title });
    setReference(result.data.reference);
  });

  if (reference) {
    return (
      <p role="status" className="text-sm">
        Registracija „{title}“ patvirtinta. Nr. {reference}. Patvirtinimą atsiuntėme SMS žinute arba el. paštu; registraciją matysi ir skiltyje „Mano rezervacijos“.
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
