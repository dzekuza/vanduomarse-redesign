"use server";

import type { ActionResult } from "@/app/admin/actions";
import { reviewSchema, reviewTokenSchema, type ReviewValues } from "@/lib/review-schema";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Public, no login: the unguessable token from the SMS / e-mail is the credential (ADR-0165). Both actions
 * call anon-callable security definer functions; nothing else about the visit is readable or writable.
 */

const fail = (message: string, code?: string): { error: { message: string; code?: string } } => ({ error: { message, code } });

export async function submitReview(token: string, input: ReviewValues): Promise<ActionResult<null>> {
  const parsedToken = reviewTokenSchema.safeParse(token);
  const parsed = reviewSchema.safeParse(input);
  if (!parsedToken.success || !parsed.success) return fail("Patikrinkite įvertinimą.", "invalid");

  const { data, error } = await createPublicClient().rpc("submit_review", {
    p_token: parsedToken.data,
    p_rating: parsed.data.rating,
    p_comment: parsed.data.comment || undefined,
  });
  if (error) {
    console.error("Review: submit", error.message);
    return fail("Nepavyko išsaugoti. Bandykite dar kartą.", "failed");
  }
  if (data === "unknown") return fail("Ši nuoroda nebegalioja.", "unknown");
  if (data === "already") return fail("Atsiliepimą jau gavome. Ačiū!", "already");
  return { data: null };
}

export async function optOutOfReviews(token: string): Promise<ActionResult<null>> {
  const parsedToken = reviewTokenSchema.safeParse(token);
  if (!parsedToken.success) return fail("Ši nuoroda nebegalioja.", "unknown");
  const { data, error } = await createPublicClient().rpc("opt_out_review", { p_token: parsedToken.data });
  if (error || !data) {
    if (error) console.error("Review: opt out", error.message);
    return fail("Nepavyko išsaugoti. Bandykite dar kartą.", "failed");
  }
  return { data: null };
}
