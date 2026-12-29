"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { subscribeToNewsletter } from "@/app/actions/newsletter";
import { ctaClass } from "@/components/cta";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newsletterSchema, type NewsletterValues } from "@/lib/newsletter-schema";

const COPY = {
  kicker: "Marso naujienlaiškis",
  title: ["Sužinok", "pirmas."],
  lead: "Nuolaidos, renginiai ir nauji pirties seansai. Prenumeruok Marso naujienas ir apie viską sužinok pirmas.",
  label: "Tavo el. paštas",
  placeholder: "vardas@pastas.lt",
  submit: "Prenumeruoti",
  submitting: "Siunčiama...",
  consent: "Sutinku el. paštu gauti „Vanduo Marse“ naujienas ir pasiūlymus. Prenumeratos galiu bet kada atsisakyti.",
  privacy: ["Daugiau apie tavo duomenis – ", "privatumo informacijoje", "."],
  done: "Ačiū! Tu jau Marso naujienlaiškio sąraše.",
} as const;

/** The thin eight-ray asterisk from the newsletter design (not the filled `StarMark`). */
function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.25}>
      <path d="M24 0v48M0 24h48M7 7l34 34M41 7 7 41" />
    </svg>
  );
}

/** Footer newsletter block on the aubergine band (owner: the teal did not fit the brand): copy left, form right; signups go to Omnisend (ADR-0156). */
export function NewsletterSignup() {
  const [done, setDone] = useState(false);
  const { register, control, handleSubmit, setError, formState } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "", website: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (values) => {
    const result = await subscribeToNewsletter(values);
    if ("error" in result) return setError("root", { message: result.error });
    setDone(true);
  });

  return (
    <section aria-labelledby="newsletter-title" className="bg-ink px-gutter py-14 text-dust md:py-19">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative">
          <p className="text-sm font-bold uppercase">{COPY.kicker}</p>
          <h2 id="newsletter-title" className="mt-5 font-display text-display">
            {COPY.title[0]}
            <br />
            {COPY.title[1]}
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed md:text-lg">{COPY.lead}</p>
          <Spark className="absolute top-0 right-0 hidden size-12 lg:block" />
        </div>

        {done ? (
          <p role="status" className="self-center text-sm font-bold">
            {COPY.done}
          </p>
        ) : (
          <form onSubmit={submit} noValidate className="grid content-center gap-4">
            <Label htmlFor="newsletter-email" className="text-base">
              {COPY.label}
            </Label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                id="newsletter-email"
                type="email"
                autoComplete="email"
                placeholder={COPY.placeholder}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "newsletter-email-error" : undefined}
                className="min-h-15.5 flex-1 rounded-none border-dust/30 bg-dust/10 px-5 text-base text-dust placeholder:text-dust/60 md:text-base"
                {...register("email")}
              />
              <Button type="submit" disabled={isSubmitting} className={ctaClass({ tone: "coral", className: "justify-center sm:min-w-48" })}>
                {isSubmitting ? COPY.submitting : COPY.submit}
              </Button>
            </div>
            {errors.email ? (
              <p id="newsletter-email-error" role="alert" className="text-xs font-bold">
                {errors.email.message}
              </p>
            ) : null}

            <div className="flex items-start gap-3">
              <Controller
                control={control}
                name="consent"
                render={({ field }) => (
                  <Checkbox
                    id="newsletter-consent"
                    checked={field.value === true}
                    onCheckedChange={(v) => field.onChange(v === true ? true : undefined)}
                    aria-invalid={!!errors.consent}
                    className="mt-0.5 rounded-none border-dust/40 bg-foam data-[state=checked]:border-rust data-[state=checked]:bg-rust"
                  />
                )}
              />
              <Label htmlFor="newsletter-consent" className="block text-sm leading-relaxed md:text-base">
                {COPY.consent}
              </Label>
            </div>
            {errors.consent ? (
              <p role="alert" className="text-xs font-bold">
                {errors.consent.message}
              </p>
            ) : null}

            <p className="text-xs">
              {COPY.privacy[0]}
              <Link href="/privatumo-politika" className="underline underline-offset-4 hover:text-rust">
                {COPY.privacy[1]}
              </Link>
              {COPY.privacy[2]}
            </p>

            {/* Honeypot: hidden from people and screen readers, bots fill it in. */}
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="sr-only" {...register("website")} />

            {errors.root ? (
              <p role="alert" className="text-xs font-bold">
                {errors.root.message}
              </p>
            ) : null}
          </form>
        )}
      </div>
    </section>
  );
}
