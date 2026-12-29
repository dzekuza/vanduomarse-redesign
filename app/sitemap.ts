import type { MetadataRoute } from "next";
import { SERVICE_GALLERY } from "@/components/landing/content";
import { SERVICE_PAGES } from "@/components/services/service-content";
import { COMMUNITY_PATH } from "@/lib/community-wall";
import { getPublishedArticles } from "@/lib/data/articles";
import { getSaunaMasters } from "@/lib/data/public";
import { saunaMasterHref } from "@/lib/sauna-masters";
import { getCommunityWall } from "@/lib/data/community";
import { PAUSED_PAGES } from "@/lib/hidden-pages";
import { SITE_URL } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

/** Public pages only; /admin, /paskyra, /embed and the payment return page stay out (see robots.ts). */
const PAGES: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/rezervacija", priority: 0.9 },
  { path: "/renginiai", priority: 0.8 },
  { path: "/kainos", priority: 0.8 },
  { path: "/skaiciuokle", priority: 0.8 },
  { path: "/kuponai", priority: 0.7 },
  { path: "/straipsniai", priority: 0.6 },
  { path: COMMUNITY_PATH, priority: 0.5 },
  { path: "/kontaktai", priority: 0.5 },
  { path: "/privatumo-politika", priority: 0.3 },
  ...Object.keys(SERVICE_PAGES).map((slug) => ({ path: `/${slug}`, priority: 0.8 })),
];

/** When the owner last edited each service page (`page_content.updated_at`) by slug, and the pages switched off. Empty when the read fails. */
async function pageRows(): Promise<{ edited: Map<string, Date>; hidden: Set<string> }> {
  try {
    const { data } = await createPublicClient().from("page_content").select("slug, updated_at, hidden");
    const rows = data ?? [];
    return { edited: new Map(rows.map((row) => [row.slug, new Date(row.updated_at)])), hidden: new Set(rows.filter((row) => row.hidden).map((row) => row.slug)) };
  } catch {
    return { edited: new Map(), hidden: new Set() };
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ edited, hidden }, articles, community] = await Promise.all([pageRows(), getPublishedArticles(), getCommunityWall()]);
  const masters = hidden.has("pirtis") ? [] : await getSaunaMasters();
  const articleEntries = articles.map((a) => ({ url: `${SITE_URL}/straipsniai/${a.slug}`, lastModified: new Date(a.updatedAt), priority: 0.6 }));
  // /straipsniai and the community wall are noindex while empty, so they stay out of the sitemap too.
  const empty = new Set([...(articles.length === 0 ? ["/straipsniai"] : []), ...(community.photos.length === 0 ? [COMMUNITY_PATH] : [])]);
  const pages = PAGES.filter(({ path }) => !hidden.has(path.slice(1)) && !PAUSED_PAGES.includes(path.slice(1)) && !empty.has(path)).map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    // Only a real date: pages edited in /admin/puslapiai. Others carry none rather than an invented one.
    lastModified: edited.get(path.slice(1)),
    priority,
    images: path === "/vandenlentes" ? SERVICE_GALLERY.wake.map(({ src }) => `${SITE_URL}${src}`) : undefined,
  }));
  return [...pages, ...masters.map(({ name }) => ({ url: `${SITE_URL}${saunaMasterHref(name)}`, priority: 0.5 })), ...articleEntries];
}
