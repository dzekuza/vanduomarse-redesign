import { z } from "zod";
import type { Tables } from "@/lib/supabase/database.types";

/** Cover images live in the public page-photos bucket under this folder (owners only, see the `articles` migration). */
export const ARTICLE_COVER_FOLDER = "straipsniai";

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverUrl: string | null;
  coverAlt: string;
  published: boolean;
  /** ISO timestamp; null while a draft that was never published. */
  publishedAt: string | null;
  updatedAt: string;
}

export const toArticle = (row: Tables<"articles">): Article => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  excerpt: row.excerpt,
  body: row.body,
  coverUrl: row.cover_url,
  coverAlt: row.cover_alt,
  published: row.published,
  publishedAt: row.published_at,
  updatedAt: row.updated_at,
});

const text = (max: number) => z.string().trim().max(max);

/** What the editor submits. `slug` empty means "make one from the title". */
export const articleInputSchema = z.object({
  id: z.string().uuid().nullable(),
  title: text(160).min(1, "Įveskite pavadinimą"),
  slug: text(80).regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Tik mažosios raidės be diakritikų, skaičiai ir brūkšneliai"),
  excerpt: text(300),
  body: text(200000),
  coverUrl: text(600).nullable(),
  coverAlt: text(200),
  published: z.boolean(),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;

const LT: Record<string, string> = { ą: "a", č: "c", ę: "e", ė: "e", į: "i", š: "s", ų: "u", ū: "u", ž: "z" };

/** "Pirties ritualai žiemą" -> "pirties-ritualai-ziema". */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[ąčęėįšųūž]/g, (c) => LT[c] ?? c)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** Body text -> paragraphs: a blank line starts a new one. */
export const articleParagraphs = (body: string): string[] =>
  body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

/** Bodies from the editor are HTML; older plain-text bodies do not start with a tag. */
export const isHtmlBody = (body: string): boolean => /^\s*</.test(body);

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

/** Text of an HTML body, one paragraph per block element. Input is already sanitised, so a tag strip is enough. */
export function htmlToParagraphs(html: string): string[] {
  return html
    .replace(/<(iframe|img|hr)[^>]*>/gi, "\n\n")
    .replace(/<\/(p|h[1-6]|li|blockquote|div|ul|ol)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** Excerpt, or the start of the body when the owner left it empty. */
export function articleSummary({ excerpt, body }: Pick<Article, "excerpt" | "body">): string {
  if (excerpt) return excerpt;
  const first = (isHtmlBody(body) ? htmlToParagraphs(body) : articleParagraphs(body))[0] ?? "";
  return first.length > 160 ? `${first.slice(0, 157).trimEnd()}…` : first;
}

const WORDS_PER_MINUTE = 180;

/** Rounded reading time of a body, at least one minute. */
export function readingMinutes(body: string): number {
  const words = (isHtmlBody(body) ? htmlToParagraphs(body).join(" ") : body).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export const formatArticleDate = (iso: string): string =>
  new Intl.DateTimeFormat("lt-LT", { year: "numeric", month: "long", day: "numeric", timeZone: "Europe/Vilnius" }).format(new Date(iso));
