import { StarsDisplay } from "@/components/review/stars-display";
import { averageLabel, reviewCountLabel, type PublicReviews } from "@/lib/review-public";

/** Reviews our own visitors left through the review link, approved by staff (ADR-0166). */
export function OwnReviews({ data }: { data: PublicReviews }) {
  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <StarsDisplay rating={data.average} />
        <span><strong>{averageLabel(data.average)}</strong> iš 5 · {reviewCountLabel(data.total)}</span>
      </p>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data.reviews.map((review, index) => (
          <li key={`${review.name}-${review.date}-${index}`} className="flex min-w-0 flex-col gap-3 border border-line bg-card p-4 sm:p-5">
            <StarsDisplay rating={review.rating} />
            {review.comment ? <p className="grow text-sm leading-loose whitespace-pre-line">{review.comment}</p> : null}
            <p className="mt-auto border-t border-line pt-3 text-xs">
              <span className="font-bold">{review.name}</span> <span className="text-copy">· {review.date}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
