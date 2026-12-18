"use client";

import { useState } from "react";
import { PersonPhoto } from "@/components/person-photo";
import { StarsDisplay } from "@/components/review/stars-display";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { averageLabel, reviewCountLabel, type PublicReviews } from "@/lib/review-public";
import type { SaunaMaster } from "@/lib/sauna-masters";

interface SaunaMasterCardProps {
  master: SaunaMaster;
  /** Approved reviews of this pirtininkas' sessions, or null while there are none. */
  reviews: PublicReviews | null;
}

/** One pirtininkas on /pirtis: photo, name, rating and a button that opens the full description and their reviews (ADR-0195). */
export function SaunaMasterCard({ master, reviews }: SaunaMasterCardProps) {
  const [open, setOpen] = useState(false);
  const rating = reviews ? (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <StarsDisplay rating={reviews.average} />
      <span>
        <strong>{averageLabel(reviews.average)}</strong> · {reviewCountLabel(reviews.total)}
      </span>
    </p>
  ) : (
    <p className="text-xs text-copy">Atsiliepimų dar nėra</p>
  );

  return (
    <li className="flex min-w-0 flex-col gap-4 border border-line bg-card p-4 sm:p-5">
      <div className="flex items-center gap-4">
        {master.photoUrl ? <PersonPhoto url={master.photoUrl} alt={master.name} className="size-20" /> : <span aria-hidden className="flex size-20 shrink-0 items-center justify-center bg-muted font-display text-heading">{master.name.charAt(0)}</span>}
        <div className="min-w-0 space-y-1.5">
          <h3 className="text-item font-bold wrap-anywhere">{master.name}</h3>
          {rating}
        </div>
      </div>
      {master.description ? <p className="line-clamp-3 text-sm leading-relaxed text-copy">{master.description}</p> : null}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-auto inline-flex min-h-11 w-fit items-center border border-ink px-4 text-xs font-bold hover:bg-ink hover:text-dust"
      >
        Rodyti daugiau
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-9/10 overflow-y-auto rounded-none border-line bg-popover p-5 text-ink sm:max-w-xl sm:p-6">
          <div className="flex items-center gap-4 pr-8">
            {master.photoUrl ? <PersonPhoto url={master.photoUrl} alt={master.name} className="size-24" /> : null}
            <div className="min-w-0 space-y-1.5">
              <DialogTitle className="font-display text-heading wrap-anywhere">{master.name}</DialogTitle>
              <DialogDescription asChild>{rating}</DialogDescription>
            </div>
          </div>
          {master.description ? <p className="text-sm leading-loose whitespace-pre-line">{master.description}</p> : null}
          <section aria-labelledby={`master-${master.id}-reviews`} className="space-y-3 border-t border-line pt-4">
            <h4 id={`master-${master.id}-reviews`} className="text-item font-bold">
              Atsiliepimai
            </h4>
            {reviews ? (
              <ul className="space-y-3">
                {reviews.reviews.map((review, index) => (
                  <li key={`${review.name}-${review.date}-${index}`} className="space-y-2 border border-line bg-card p-4">
                    <StarsDisplay rating={review.rating} />
                    {review.comment ? <p className="text-sm leading-loose whitespace-pre-line">{review.comment}</p> : null}
                    <p className="text-xs">
                      <span className="font-bold">{review.name}</span> <span className="text-copy">· {review.date}</span>
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-copy">Atsiliepimų apie šio pirtininko seansus dar nėra.</p>
            )}
          </section>
        </DialogContent>
      </Dialog>
    </li>
  );
}
