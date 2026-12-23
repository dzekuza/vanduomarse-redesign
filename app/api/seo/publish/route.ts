import { revalidatePath } from "next/cache";
import { sanitizeArticleHtml } from "@/lib/article-html";
import { normalizeHeadings, seoEventSchema, verifySeoSignature } from "@/lib/seo-publish";
import { SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const MAX_BODY_CHARS = 1_000_000;
const MAX_ARTICLE_CHARS = 200_000;

/**
 * Receiver for the SEO dashboard's publish webhook (ADR-0201). Signed with SEO_PUBLISH_SECRET; `ping` checks the
 * wiring, `post.publish` upserts the article by slug through `publish_article_from_seo` and answers the live URL.
 * 401 bad signature, 400 bad payload, 503 secret unset, 502 database error.
 */
export async function POST(request: Request) {
  const secret = process.env.SEO_PUBLISH_SECRET;
  if (!secret) return Response.json({ error: "Not configured" }, { status: 503 });

  const body = await request.text();
  if (body.length > MAX_BODY_CHARS) return Response.json({ error: "Too large" }, { status: 413 });
  const valid = verifySeoSignature({ secret, timestamp: request.headers.get("x-seo-timestamp"), body, signature: request.headers.get("x-seo-signature") });
  if (!valid) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = seoEventSchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid payload" }, { status: 400 });
  if (parsed.data.event === "ping") return Response.json({ ok: true });

  const { post } = parsed.data;
  const articleHtml = sanitizeArticleHtml(normalizeHeadings(post.contentHtml));
  // The `articles.body` column limit; checked here so the dashboard gets a reason, not a database error.
  if (articleHtml.length > MAX_ARTICLE_CHARS) return Response.json({ error: "Article too long" }, { status: 413 });
  const { error } = await createAdminClient().rpc("publish_article_from_seo", {
    p_slug: post.slug,
    p_title: post.title,
    p_excerpt: post.excerpt ?? "",
    p_body: articleHtml,
    p_published_at: post.publishedAt,
  });
  if (error) return Response.json({ error: "Could not save the article" }, { status: 502 });

  revalidatePath("/straipsniai");
  revalidatePath(`/straipsniai/${post.slug}`);
  revalidatePath("/sitemap.xml");
  return Response.json({ url: `${SITE_URL}/straipsniai/${post.slug}` });
}
