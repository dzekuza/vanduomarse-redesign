import "server-only";
import { toArticle, type Article } from "@/lib/articles";
import { createPublicClient } from "@/lib/supabase/public";

/** Published articles, newest first. Empty when the read fails, so the page still renders. */
export async function getPublishedArticles(): Promise<Article[]> {
  try {
    const { data } = await createPublicClient().from("articles").select("*").eq("published", true).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false });
    return (data ?? []).map(toArticle);
  } catch {
    return [];
  }
}

/** One published article by slug, or null (drafts and future dates are hidden by RLS and the filter). */
export async function getPublishedArticle(slug: string): Promise<Article | null> {
  try {
    const { data } = await createPublicClient().from("articles").select("*").eq("slug", slug).eq("published", true).lte("published_at", new Date().toISOString()).maybeSingle();
    return data ? toArticle(data) : null;
  } catch {
    return null;
  }
}
