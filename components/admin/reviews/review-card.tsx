import { StarIcon } from "@phosphor-icons/react/dist/ssr";
import { Badge } from "@/components/ui/badge";
import type { Review } from "@/lib/admin/types";
import { REVIEW_SERVICE_LABEL } from "@/lib/review-text";

const CHANNEL_LABEL: Record<string, string> = { sms: "SMS", email: "El. paštas" };

function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} iš 5`} className="inline-flex text-rust">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} aria-hidden weight={n <= rating ? "fill" : "regular"} className="size-5" />
      ))}
    </span>
  );
}

/** One review request: who and what visit, how it was sent, and the answer once it arrived. */
export function ReviewCard({ review }: { review: Review }) {
  const via = review.sentVia.map((c) => CHANNEL_LABEL[c] ?? c).join(" + ");
  return (
    <li className="space-y-2 border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">
          {review.customerName} <span className="font-normal text-muted-foreground">· {review.reference}</span>
        </p>
        {review.rating !== null ? <Stars rating={review.rating} /> : <Badge variant="outline">{review.sentAt ? "Laukiama atsakymo" : "Dar neišsiųsta"}</Badge>}
      </div>
      <p className="text-sm text-muted-foreground">
        {REVIEW_SERVICE_LABEL[review.service]}, {review.visitDate}
        {via ? ` · išsiųsta: ${via}` : ""}
      </p>
      {review.comment ? <p className="whitespace-pre-line">{review.comment}</p> : null}
    </li>
  );
}
