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
