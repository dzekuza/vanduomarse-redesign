"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { optOutOfReviews, submitReview } from "@/app/actions/reviews";
import { StarRating } from "@/components/review/star-rating";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GOOGLE_PROMPT_MIN_RATING, REVIEW_COMMENT_MAX, reviewSchema, type ReviewValues } from "@/lib/review-schema";

interface ReviewFormProps {
  token: string;
  /** Set when the visit was already rated: the form is replaced by the thank-you. */
  ratedBefore: number | null;
  googleUrl: string | null;
}

export function ReviewForm({ token, ratedBefore, googleUrl }: ReviewFormProps) {
  const [rating, setRating] = useState<number | null>(ratedBefore);
  const [optedOut, setOptedOut] = useState(false);
  const [pending, startTransition] = useTransition();
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ReviewValues>({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 0, comment: "" } });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const result = await submitReview(token, values);
      if ("error" in result) {
        if (result.error.code === "already") setRating(values.rating);
        else setError("root", { message: result.error.message });
        return;
      }
      setRating(values.rating);
    }),
  );

  if (rating !== null) {
    return (
      <div className="space-y-5" role="status">
        <p className="text-lg font-bold">Ačiū už atsiliepimą!</p>
        <p className="text-copy">Jūsų nuomonė padeda mums tobulėti. Iki kito karto Marse.</p>
        {googleUrl && rating >= GOOGLE_PROMPT_MIN_RATING ? (
          <div className="space-y-3 border-t border-line pt-5">
            <p className="text-copy">Džiaugiamės, kad patiko! Jei turite minutę, pasidalykite nuomone ir „Google“: tai labai padeda kitiems rasti mus.</p>
            <Button asChild size="lg">
              <a href={googleUrl} target="_blank" rel="noopener noreferrer">Palikti „Google“ atsiliepimą</a>
            </Button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="space-y-2">
        <Label>Kaip įvertintumėte savo apsilankymą?</Label>
        <Controller control={control} name="rating" render={({ field }) => <StarRating value={field.value} onChange={field.onChange} invalid={Boolean(errors.rating)} />} />
        {errors.rating ? <p role="alert" className="text-sm text-destructive">{errors.rating.message}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="review-comment">Komentaras (nebūtina)</Label>
        <Textarea id="review-comment" rows={5} maxLength={REVIEW_COMMENT_MAX} placeholder="Kas patiko, ką galėtume daryti geriau?" {...register("comment")} />
        {errors.comment ? <p role="alert" className="text-sm text-destructive">{errors.comment.message}</p> : null}
      </div>
      {errors.root ? <p role="alert" className="text-sm text-destructive">{errors.root.message}</p> : null}
      <Button type="submit" size="lg" disabled={pending} className="min-h-11">
        {pending ? "Siunčiama…" : "Siųsti atsiliepimą"}
      </Button>
      <div className="border-t border-line pt-4 text-sm text-copy">
        {optedOut ? (
          <p role="status">Daugiau nebeprašysime atsiliepimo šiuo numeriu ir el. paštu.</p>
        ) : (
          <Button
            type="button"
            variant="link"
            className="min-h-11 px-0"
            onClick={() => startTransition(async () => { if ("data" in (await optOutOfReviews(token))) setOptedOut(true); })}
          >
            Nebenoriu gauti tokių žinučių
          </Button>
        )}
      </div>
    </form>
  );
}
