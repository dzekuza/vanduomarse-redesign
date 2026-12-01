"use server";

import { z } from "zod";
import { dbError, done, fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";

/** /admin/atsiliepimai: staff choose which reviews appear on the public service pages (ADR-0166). */

const visibilitySchema = z.object({ id: z.uuid(), show: z.boolean() });

export async function setReviewVisibility(id: string, show: boolean): Promise<ActionResult> {
  const ctx = await staffClient("klientai");
  if (!ctx.ok) return ctx.error;
  const parsed = visibilitySchema.safeParse({ id, show });
  if (!parsed.success) return fail("Netinkamas atsiliepimas.", "invalid");
  const { error } = await ctx.supabase.rpc("set_review_visibility", { p_id: parsed.data.id, p_show: parsed.data.show });
  if (error?.code === "23514") return fail("Rodyti galima tik 4–5 žvaigždučių atsiliepimą su komentaru.", "not_eligible");
  return error ? dbError(error) : done(null);
}
