"use client";

import { useState } from "react";
import { StarsDisplay } from "@/components/review/stars-display";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { averageLabel, reviewCountLabel, type PublicReviews } from "@/lib/review-public";

/** How many reviews a phone lists before "Rodyti daugiau". */
const PHONE_PREVIEW = 3;

function ReviewCard({ review, className }: { review: PublicReviews["reviews"][number]; className?: string }) {
  return (
    <li className={cn("flex flex-col gap-3 border border-line bg-card p-4 sm:p-5", className)}>
      <StarsDisplay rating={review.rating} />
      <p className="grow text-sm leading-loose whitespace-pre-line">{review.comment}</p>
      <p className="mt-auto border-t border-line pt-3 text-xs">
        <span className="font-bold">{review.name}</span> <span className="text-copy">· {review.date}</span>
      </p>
    </li>
  );
}

/**
 * Reviews our own visitors left through the review link, approved by staff (ADR-0166). Only the written ones get a card
 * (owner): a rating alone still counts in the average. A phone lists them downwards, wider screens scroll them sideways.
 */
export function OwnReviews({ data }: { data: PublicReviews }) {
  const [all, setAll] = useState(false);
  const written = data.reviews.filter(({ comment }) => comment);
  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <StarsDisplay rating={data.average} />
        <span><strong>{averageLabel(data.average)}</strong> iš 5 · {reviewCountLabel(data.total)}</span>
      </p>
      <ul className="space-y-3 md:hidden">
        {(all ? written : written.slice(0, PHONE_PREVIEW)).map((review, index) => (
          <ReviewCard key={`${review.name}-${review.date}-${index}`} review={review} />
        ))}
      </ul>
      {!all && written.length > PHONE_PREVIEW ? (
        <Button type="button" variant="outline" className="min-h-11 w-full rounded-none md:hidden" onClick={() => setAll(true)}>Rodyti daugiau atsiliepimų</Button>
      ) : null}
      <div className="group hidden overflow-hidden motion-reduce:overflow-x-auto md:block">
        <div className="flex w-max motion-safe:animate-marquee motion-safe:group-hover:pause-animation">
          {[0, 1].map((half) => (
            <ul key={half} aria-hidden={half === 1 || undefined} className={cn("flex gap-3 pr-3", half === 1 && "motion-reduce:hidden")}>
              {written.map((review, index) => (
                <ReviewCard key={`${review.name}-${review.date}-${index}`} review={review} className="w-80 shrink-0" />
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
