"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbError, done, fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";
import type { LessonInstructor } from "@/lib/lessons";

const instructorInput = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/).max(60),
  name: z.string().trim().min(2).max(60),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(32000),
});

/** Create or update an instructor (instruktorius) of the vandenlenčių pamokos. */
export async function saveLessonInstructor(instructor: LessonInstructor): Promise<ActionResult> {
  const ctx = await staffClient("apyrankes");
  if (!ctx.ok) return ctx.error;
  const parsed = instructorInput.safeParse(instructor);
  if (!parsed.success) return fail("Netinkamos reikšmės.", "invalid");
  const i = parsed.data;
  const { error } = await ctx.supabase.from("lesson_instructors").upsert({ id: i.id, name: i.name, active: i.active, sort_order: i.sortOrder });
  revalidatePath("/admin/pamokos");
  return error ? dbError(error) : done(null);
}

/** Removing an instructor leaves their lessons without one. */
export async function deleteLessonInstructor(id: string): Promise<ActionResult> {
  const ctx = await staffClient("apyrankes");
  if (!ctx.ok) return ctx.error;
  if (!instructorInput.shape.id.safeParse(id).success) return fail("Netinkamos reikšmės.", "invalid");
  const { error } = await ctx.supabase.from("lesson_instructors").delete().eq("id", id);
  revalidatePath("/admin/pamokos");
  return error ? dbError(error) : done(null);
}
