"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbError, done, fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";
import { COMMUNITY_BUCKET, COMMUNITY_PATH } from "@/lib/community-wall";

/** /admin/bendruomene: staff approve or remove photos members posted to the community wall (ADR-0205). */

export async function approveCommunityPhoto(id: string): Promise<ActionResult> {
  const ctx = await staffClient("klientai");
  if (!ctx.ok) return ctx.error;
  if (!z.uuid().safeParse(id).success) return fail("Netinkama nuotrauka.", "invalid");
  const { error } = await ctx.supabase.rpc("approve_community_photo", { p_id: id });
  if (error?.code === "P0002") return fail("Nuotraukos nebėra arba jos failas neįkeltas. Pašalinkite įrašą.", "not_found");
  if (error) return dbError(error);
  revalidatePath(COMMUNITY_PATH);
  return done(null);
}

/** Rejects a waiting photo or takes down a public one; its spot is free again. */
export async function deleteCommunityPhoto(id: string): Promise<ActionResult> {
  const ctx = await staffClient("klientai");
  if (!ctx.ok) return ctx.error;
  if (!z.uuid().safeParse(id).success) return fail("Netinkama nuotrauka.", "invalid");
  const { data, error } = await ctx.supabase.from("community_photos").delete().eq("id", id).select("image_path");
  if (error) return dbError(error);
  const path = data[0]?.image_path;
  if (path) {
    const { error: fileError } = await ctx.supabase.storage.from(COMMUNITY_BUCKET).remove([path]);
    if (fileError) console.error("Community photo file left behind:", path, fileError.message);
  }
  revalidatePath(COMMUNITY_PATH);
  return done(null);
}
