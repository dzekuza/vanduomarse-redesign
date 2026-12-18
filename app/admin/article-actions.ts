"use server";

import { revalidatePath } from "next/cache";
import { dbError, done, fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";
import { sanitizeArticleHtml } from "@/lib/article-html";
import { ARTICLE_COVER_FOLDER, articleInputSchema, slugify, toArticle, type Article } from "@/lib/articles";
import { PAGE_PHOTO_BUCKET, pagePhotoPath, pagePhotoUrl } from "@/lib/page-content";
import { supabaseEnv } from "@/lib/supabase/env";

/** /admin/straipsniai writes: owner-only (RLS enforces the same). */

const COVER_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif" };

const ownCoverPath = (src: string) => {
  if (!src.startsWith(`${supabaseEnv().url}/`)) return null;
  const path = pagePhotoPath(src);
  return path?.startsWith(`${ARTICLE_COVER_FOLDER}/`) ? path : null;
};

const revalidateArticles = (slug: string) => {
  revalidatePath("/straipsniai");
  revalidatePath(`/straipsniai/${slug}`);
  revalidatePath("/sitemap.xml");
};

/** Creates or updates an article. Publishing sets the date once; unpublishing keeps it. */
export async function saveArticle(input: unknown): Promise<ActionResult<Article>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const parsed = articleInputSchema.safeParse(input);
  if (!parsed.success) return fail("Patikrinkite laukus: vienas ar daugiau netinkami.", "invalid");
  const v = parsed.data;
  const slug = v.slug || slugify(v.title);
  if (!slug) return fail("Nepavyko sudaryti nuorodos iš pavadinimo. Įveskite ją ranka.", "invalid");
  if (v.coverUrl && !ownCoverPath(v.coverUrl)) return fail("Netinkama viršelio nuotrauka.", "invalid");
  const { supabase } = ctx;

  const existing = v.id ? (await supabase.from("articles").select("published_at, slug, cover_url").eq("id", v.id).maybeSingle()).data : null;
  if (v.id && !existing) return fail("Straipsnis nerastas.", "not_found");
  const publishedAt = v.published ? (existing?.published_at ?? new Date().toISOString()) : (existing?.published_at ?? null);

  const row = { slug, title: v.title, excerpt: v.excerpt, body: sanitizeArticleHtml(v.body), cover_url: v.coverUrl, cover_alt: v.coverAlt, published: v.published, published_at: publishedAt };
  const query = v.id ? supabase.from("articles").update(row).eq("id", v.id) : supabase.from("articles").insert(row);
  const { data, error } = await query.select("*").single();
  if (error) return error.code === "23505" ? fail("Straipsnis su tokia nuoroda jau yra.", "duplicate") : dbError(error);

  const oldCover = existing?.cover_url && existing.cover_url !== v.coverUrl ? ownCoverPath(existing.cover_url) : null;
  if (oldCover) await supabase.storage.from(PAGE_PHOTO_BUCKET).remove([oldCover]);
  if (existing?.slug && existing.slug !== slug) revalidatePath(`/straipsniai/${existing.slug}`);
  revalidateArticles(slug);
  return done(toArticle(data));
}

export async function deleteArticle(id: string): Promise<ActionResult<null>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  if (typeof id !== "string") return fail("Netinkamos reikšmės.", "invalid");
  const { supabase } = ctx;
  const { data } = await supabase.from("articles").select("slug, cover_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("articles").delete().eq("id", id);
  if (error) return dbError(error);
  const cover = data?.cover_url ? ownCoverPath(data.cover_url) : null;
  if (cover) await supabase.storage.from(PAGE_PHOTO_BUCKET).remove([cover]);
  revalidateArticles(data?.slug ?? "");
  return done(null);
}

/** Uploads an image (cover or in-text) and returns its public URL; a cover is attached when the article is saved. */
export async function uploadArticleImage(form: FormData): Promise<ActionResult<{ src: string }>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Netinkamos reikšmės.", "invalid");
  const ext = COVER_TYPES[file.type];
  if (!ext) return fail("Tinka JPG, PNG, WebP arba AVIF nuotraukos.", "invalid");
  if (file.size > 5 * 1024 * 1024) return fail("Nuotrauka per didelė (daugiausia 5 MB).", "invalid");
  const path = `${ARTICLE_COVER_FOLDER}/${crypto.randomUUID()}.${ext}`;
  const { error } = await ctx.supabase.storage.from(PAGE_PHOTO_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) return fail("Nepavyko įkelti nuotraukos. Bandykite dar kartą.", "storage");
  return { data: { src: pagePhotoUrl(supabaseEnv().url, path) } };
}
