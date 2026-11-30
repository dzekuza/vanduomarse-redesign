"use client";

import { trackLead } from "@/lib/analytics";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { registerForEvent } from "@/app/actions/requests";
import { ArrowButton } from "@/components/booking/arrow-button";
import { Stepper } from "@/components/booking/stepper";
import { ContactFields } from "@/components/quads/contact-fields";
import { Textarea } from "@/components/ui/textarea";
import { messageContactSchema, type MessageContactValues } from "@/lib/request-schema";

/**
 * Registration form for an event without a seat limit; staff see it in /admin/uzklausos. `embedded` renders it without its
 * own <form> (the button submits it), for use inside another form such as the reservation flow, where a nested form is
 * invalid and its submit would reach the outer one.
 */
export function EventRegister({ eventId, title, embedded = false }: { eventId: string; title: string; embedded?: boolean }) {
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

  const Wrapper = embedded ? "div" : "form";
  return (
    <FormProvider {...form}>
      <Wrapper {...(embedded ? {
        role: "group",
        "aria-label": `Registracija: ${title}`,
        // Enter in a field submits this registration, not the surrounding form.
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement)) return;
          e.preventDefault();
          void submit();
        },
      } : { onSubmit: submit, noValidate: true })} className="space-y-4">
        <Stepper label="Žmonių" value={people} onChange={setPeople} min={1} max={20} />
        <ContactFields idPrefix={`reg-${eventId}`} />
        <Textarea placeholder="Komentaras (nebūtina)" aria-label="Komentaras" {...form.register("message")} />
        {form.formState.errors.root ? (
          <p role="alert" className="text-sm text-destructive">
            {form.formState.errors.root.message}
          </p>
        ) : null}
        <ArrowButton fullWidth type={embedded ? "button" : "submit"} onClick={embedded ? () => void submit() : undefined} disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Siunčiama..." : "Registruotis"}
        </ArrowButton>
      </Wrapper>
    </FormProvider>
  );
}
