"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createStaff, type NewLogin } from "@/app/admin/staff-actions";
import { dbError, done, fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";
import type { LessonInstructor } from "@/lib/lessons";
import { slugify } from "@/lib/sauna";

const instructorInput = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/).max(60),
  name: z.string().trim().min(2).max(60),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(32000),
  /** The staff login linked to the record; only an owner's value is stored. */
  userId: z.uuid().optional(),
});

const newInstructorInput = z.object({
  email: z.email().max(120),
  displayName: z.string().trim().min(2).max(60),
  roleId: z.uuid(),
});

/**
 * "Naujas instruktorius": creates a staff login (temporary password, shown once) in the chosen role and the instructor
 * record linked to it. Owner-only, like every login. The record id is picked before the login exists, so a failure
 * after it is unlikely; if it happens the account stays in /admin/darbuotojai.
 */
export async function createLessonInstructor(input: z.input<typeof newInstructorInput>): Promise<ActionResult<NewLogin & { instructor: LessonInstructor }>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const parsed = newInstructorInput.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite vardą, el. paštą ir rolę.", "invalid");
  const v = parsed.data;

  const { data: existing, error: readError } = await ctx.supabase.from("lesson_instructors").select("id, sort_order");
  if (readError) return dbError(readError);
  const taken = new Set(existing.map((i) => i.id));
  const base = slugify(v.displayName) || "instruktorius";
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  const sortOrder = Math.max(-1, ...existing.map((i) => i.sort_order)) + 1;

  const login = await createStaff({ email: v.email, displayName: v.displayName, roleId: v.roleId });
  if ("error" in login) return login;

  const { error } = await ctx.supabase.from("lesson_instructors").insert({ id, name: v.displayName, active: true, sort_order: sortOrder, user_id: login.data.userId });
  if (error) return fail("Paskyra sukurta (žr. Darbuotojai), bet instruktoriaus įrašo sukurti nepavyko. Bandykite dar kartą.", "db");
  revalidatePath("/admin/pamokos");
  return done({ ...login.data, instructor: { id, name: v.displayName, active: true, sortOrder, userId: login.data.userId } });
}

/** Create or update an instructor (instruktorius) of the vandenlenčių pamokos. */
export async function saveLessonInstructor(instructor: LessonInstructor): Promise<ActionResult> {
  const ctx = await staffClient("apyrankes");
  if (!ctx.ok) return ctx.error;
  const parsed = instructorInput.safeParse(instructor);
  if (!parsed.success) return fail("Netinkamos reikšmės.", "invalid");
  const i = parsed.data;
  if (ctx.isOwner && i.userId) {
    // Only a login with the scanning permission and no owner role can be linked.
    const { data: member } = await ctx.supabase.from("staff").select("staff_roles(is_owner, permissions)").eq("user_id", i.userId).maybeSingle();
    if (!member?.staff_roles || member.staff_roles.is_owner || !member.staff_roles.permissions.includes("instruktorius")) return fail("Šios paskyros susieti su instruktoriumi negalima.", "invalid");
  }
  const { error } = await ctx.supabase.from("lesson_instructors").upsert({ id: i.id, name: i.name, active: i.active, sort_order: i.sortOrder, ...(ctx.isOwner ? { user_id: i.userId ?? null } : {}) });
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
