import { z } from "zod";

export const REVIEW_COMMENT_MAX = 1000;

export const reviewSchema = z.object({
  rating: z.number({ message: "Pasirinkite įvertinimą" }).int().min(1, "Pasirinkite įvertinimą").max(5, "Pasirinkite įvertinimą"),
  comment: z.string().trim().max(REVIEW_COMMENT_MAX, `Daugiausia ${REVIEW_COMMENT_MAX} simbolių`),
});
export type ReviewValues = z.infer<typeof reviewSchema>;

/** The long token (two UUIDs without dashes) or the 9-character short code of the SMS link. */
export const reviewKeySchema = z.string().regex(/^(?:[0-9a-f]{64}|[a-hj-km-np-z2-9]{9})$/);

/** Lowest rating that may be shown on the public service pages (staff still approve each review, ADR-0166). */
export const PUBLIC_REVIEW_MIN_RATING = 4;

/** From this rating on the thank-you page offers the Google review (when `GOOGLE_REVIEW_URL` is set). */
export const GOOGLE_PROMPT_MIN_RATING = 4;
