import type { ReviewService } from "@/lib/review-text";

/** The review service each public page shows (a page not listed here has no own reviews). ADR-0166. */
export const PAGE_REVIEW_SERVICE: Partial<Record<string, ReviewService>> = {
  pirtis: "pirtis",
  nakvyne: "nakvyne",
  "keturraciu-nuoma": "keturraciai",
  sventes: "renginys",
  vestuves: "renginys",
  gimtadieniai: "renginys",
  "imoniu-renginiai": "renginys",
};

export interface PublicReview {
  rating: number;
  /** Null when the visitor only gave stars. */
  comment: string | null;
  /** First name and the initial of the last name. */
  name: string;
  /** yyyy-mm-dd of the visit. */
  date: string;
}

export interface PublicReviews {
  total: number;
  average: number;
  reviews: PublicReview[];
}

/** "1 atsiliepimas", "5 atsiliepimai", "10 atsiliepimų", "21 atsiliepimas". */
export function reviewCountLabel(count: number): string {
  const last = count % 10;
  const word = count % 100 >= 11 && count % 100 <= 19 ? "atsiliepimų" : last === 1 ? "atsiliepimas" : last === 0 ? "atsiliepimų" : "atsiliepimai";
  return `${count} ${word}`;
}

/** "4,8" */
export const averageLabel = (average: number) => average.toFixed(1).replace(".", ",");

/**
 * schema.org rating of a Service page. Only built from the approved reviews shown on that page, so every value
 * on it is real and visible; nothing is returned without at least one review.
 */
export function reviewsJsonLd(data: PublicReviews | null): Record<string, unknown> {
  if (!data || data.total < 1 || data.reviews.length < 1) return {};
  return {
    aggregateRating: { "@type": "AggregateRating", ratingValue: data.average.toFixed(1), reviewCount: data.total, bestRating: 5, worstRating: 1 },
    review: data.reviews.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.name },
      datePublished: r.date,
      ...(r.comment ? { reviewBody: r.comment } : {}),
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
    })),
  };
}
