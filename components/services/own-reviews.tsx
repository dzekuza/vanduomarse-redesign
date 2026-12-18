import { StarsDisplay } from "@/components/review/stars-display";
import { cn } from "@/lib/utils";
import { averageLabel, reviewCountLabel, type PublicReviews } from "@/lib/review-public";

/** Reviews our own visitors left through the review link, approved by staff (ADR-0166). */
export function OwnReviews({ data }: { data: PublicReviews }) {
  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <StarsDisplay rating={data.average} />
        <span><strong>{averageLabel(data.average)}</strong> iš 5 · {reviewCountLabel(data.total)}</span>
      </p>
      <div className="group overflow-hidden motion-reduce:overflow-x-auto">
        <div className="flex w-max motion-safe:animate-marquee motion-safe:group-hover:pause-animation">
          {[0, 1].map((half) => (
            <ul key={half} aria-hidden={half === 1 || undefined} className={cn("flex gap-3 pr-3", half === 1 && "motion-reduce:hidden")}>
              {data.reviews.map((review, index) => (
                <li key={`${review.name}-${review.date}-${index}`} className="flex w-72 shrink-0 flex-col gap-3 border border-line bg-card p-4 sm:w-80 sm:p-5">
                  <StarsDisplay rating={review.rating} />
                  {review.comment ? <p className="grow text-sm leading-loose whitespace-pre-line">{review.comment}</p> : null}
                  <p className="mt-auto border-t border-line pt-3 text-xs">
                    <span className="font-bold">{review.name}</span> <span className="text-copy">· {review.date}</span>
                  </p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
