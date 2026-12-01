import "server-only";
import { cache } from "react";
import type { PublicReviews } from "@/lib/review-public";
import type { ReviewService } from "@/lib/review-text";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Approved reviews of one service for its public page (ADR-0166): only what the anon-safe functions return
 * (rating, comment, first name + initial, visit date). Null when there are none or the read failed, so the section stays out.
 */
async function loadPublicReviews(service: ReviewService): Promise<PublicReviews | null> {
  const supabase = createPublicClient();
  const [summary, list] = await Promise.all([
    supabase.rpc("public_review_summary", { p_service: service }),
    supabase.rpc("public_reviews", { p_service: service, p_limit: 6 }),
  ]);
  if (summary.error || list.error) {
    console.error("Public reviews", (summary.error ?? list.error)?.message);
    return null;
  }
  const row = summary.data?.[0];
  if (!row || row.total < 1 || list.data.length < 1) return null;
  return {
    total: row.total,
    average: Number(row.average),
    reviews: list.data.map((r) => ({ rating: r.rating, comment: r.comment, name: r.name, date: r.visit_date })),
  };
}

export const getPublicReviews = cache(loadPublicReviews);
