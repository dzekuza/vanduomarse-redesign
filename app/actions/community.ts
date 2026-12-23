"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/admin/action-helpers";
import { COMMUNITY_BUCKET, COMMUNITY_PATH, MAX_PHOTOS_PER_MEMBER, photoSize, placePhotoSchema, toCommunityPhoto, type CommunityPhoto } from "@/lib/community-wall";
import { getCustomer } from "@/lib/customer";
import type { Customer } from "@/lib/customer-types";
import { supabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Members post to the community wall. The database holds the rules (spots, limit, who may do what); these add the messages. */

const fail = (message: string, code?: string): { error: { message: string; code?: string } } => ({ error: { message, code } });

const EXTENSIONS: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg" };
const MAX_BYTES = 3.5 * 1024 * 1024;
const SIGN_IN = "Prisijunk, kad galėtum kelti nuotraukas.";

/** Who is looking and their own photos; the page itself is the same for everyone and cached. */
export async function loadMyWall(): Promise<{ customer: Customer | null; photos: CommunityPhoto[] }> {
  const customer = await getCustomer();
  if (!customer) return { customer: null, photos: [] };
  const { data, error } = await (await createClient()).rpc("my_community_photos");
  if (error) console.error("My community photos:", error.message);
  return { customer, photos: (data ?? []).map((r) => toCommunityPhoto(r, supabaseEnv().url)) };
}

function placeError(e: { code?: string; hint?: string | null; message: string }) {
  if (e.code === "23P01") return fail("Šią vietą ką tik užėmė kitas. Pasirink kitą.", "conflict");
  if (e.hint === "community_limit") return fail(`Sienoje gali turėti iki ${MAX_PHOTOS_PER_MEMBER} nuotraukų. Pašalink vieną, kad įkeltum naują.`, "limit");
  if (e.hint === "community_wall_closed") return fail("Ši siena dar neatidaryta. Pasirink vietą kitoje.", "conflict");
  console.error("Community photo:", e.code, e.message);
  return fail("Nepavyko paskelbti nuotraukos. Bandyk dar kartą.", "db");
}

/** Takes the spot first (that is what can be refused), then uploads the file to the path the database chose. */
export async function placeCommunityPhoto(form: FormData): Promise<ActionResult<null>> {
  if (!(await getCustomer())) return fail(SIGN_IN, "unauthorized");
  const parsed = placePhotoSchema.safeParse(Object.fromEntries(form));
  const file = form.get("file");
  if (!parsed.success || !(file instanceof File)) return fail("Patikrink nuotrauką ir laukus.", "invalid");
  const ext = EXTENSIONS[file.type];
  if (!ext) return fail("Šios nuotraukos formatas netinka.", "invalid");
  if (file.size > MAX_BYTES) return fail("Nuotrauka per didelė.", "invalid");

  const { author, caption, size, wall, col, row } = parsed.data;
  const { w, h } = photoSize(size);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("place_community_photo", { p_author: author, p_caption: caption, p_wall: wall, p_col: col, p_row: row, p_w: w, p_h: h, p_ext: ext });
  if (error) return placeError(error);
  const placed = data[0];
  if (!placed) return placeError({ message: "no row returned" });

  const upload = await supabase.storage.from(COMMUNITY_BUCKET).upload(placed.image_path, file, { contentType: file.type, cacheControl: "31536000" });
  if (upload.error) {
    console.error("Community photo upload:", upload.error.message);
    await supabase.from("community_photos").delete().eq("id", placed.id);
    return fail("Nepavyko įkelti nuotraukos. Bandyk dar kartą.", "storage");
  }
  revalidatePath(COMMUNITY_PATH);
  revalidatePath("/admin", "layout");
  return { data: null };
}

export async function removeMyCommunityPhoto(id: string): Promise<ActionResult<null>> {
  if (!z.uuid().safeParse(id).success) return fail("Nuotrauka nerasta.", "invalid");
  if (!(await getCustomer())) return fail(SIGN_IN, "unauthorized");
  const supabase = await createClient();
  // Staff may delete anyone's photo in the database; from this page only one's own.
  const { data: mine } = await supabase.rpc("my_community_photos");
  const photo = mine?.find((p) => p.id === id);
  if (!photo) return fail("Nuotrauka nerasta.", "not_found");
  const { error } = await supabase.from("community_photos").delete().eq("id", id);
  if (error) return fail("Nepavyko pašalinti. Bandyk dar kartą.", "db");
  const { error: fileError } = await supabase.storage.from(COMMUNITY_BUCKET).remove([photo.image_path]);
  if (fileError) console.error("Community photo file left behind:", photo.image_path, fileError.message);
  revalidatePath(COMMUNITY_PATH);
  revalidatePath("/admin", "layout");
  return { data: null };
}
