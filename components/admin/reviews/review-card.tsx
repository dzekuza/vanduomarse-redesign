"use client";

import { useAdmin } from "@/components/admin/admin-store";
import { StarsDisplay } from "@/components/review/stars-display";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Review } from "@/lib/admin/types";
import { PUBLIC_REVIEW_MIN_RATING } from "@/lib/review-schema";
import { REVIEW_SERVICE_LABEL } from "@/lib/review-text";

const CHANNEL_LABEL: Record<string, string> = { sms: "SMS", email: "El. paštas" };

/** One review request: who and what visit, how it was sent, and the answer once it arrived. */
export function ReviewCard({ review }: { review: Review }) {
  const { setReviewVisibility } = useAdmin();
  const eligible = (review.rating ?? 0) >= PUBLIC_REVIEW_MIN_RATING && Boolean(review.comment);
  const via = review.sentVia.map((c) => CHANNEL_LABEL[c] ?? c).join(" + ");
  return (
    <li className="space-y-2 border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">
          {review.customerName} <span className="font-normal text-muted-foreground">· {review.reference}</span>
        </p>
        {review.rating !== null ? <StarsDisplay rating={review.rating} /> : <Badge variant="outline">{review.sentAt ? "Laukiama atsakymo" : "Dar neišsiųsta"}</Badge>}
      </div>
      <p className="text-sm text-muted-foreground">
        {REVIEW_SERVICE_LABEL[review.service]}, {review.visitDate}
        {via ? ` · išsiųsta: ${via}` : ""}
      </p>
      {review.comment ? <p className="whitespace-pre-line">{review.comment}</p> : null}
      {eligible ? (
        <div className="flex min-h-11 items-center gap-3 border-t pt-2">
          <Switch id={`show-${review.id}`} checked={review.showOnSite} onCheckedChange={(show) => setReviewVisibility(review.id, show)} />
          <Label htmlFor={`show-${review.id}`}>Rodyti svetainėje</Label>
        </div>
      ) : null}
    </li>
  );
}
