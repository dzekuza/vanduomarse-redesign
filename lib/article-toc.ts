import { slugify } from "./articles";

export interface ArticleHeading {
  id: string;
  title: string;
}

const ENTITIES: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&amp;": "&" };

const toText = (html: string) =>
  html
    .replace(/<br\s*\/?>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(lt|gt|quot|#39|nbsp|amp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, " ")
    .trim();

/**
 * Gives every `h2` an anchor id and lists them for the table of contents.
 * Takes sanitised HTML, which has no attributes on headings, so the ids added here are the only ones.
 */
export function withHeadingAnchors(html: string): { html: string; headings: ArticleHeading[] } {
  const headings: ArticleHeading[] = [];
  const used = new Set<string>();
  const anchored = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (match, inner: string) => {
    const title = toText(inner);
    if (!title) return match;
    // The prefix keeps a section called "Turinys" apart from the page's own `main#turinys`.
    const base = `s-${slugify(title) || "skyrius"}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    headings.push({ id, title });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: anchored, headings };
}
