import { beforeAll, describe, expect, it, vi } from "vitest";
import { sanitizeArticleHtml } from "./article-html";
import { SITE_URL } from "./site";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "key");
});

describe("sanitizeArticleHtml", () => {
  it("keeps the site's own photos and drops the rest", () => {
    expect(sanitizeArticleHtml('<img src="/landing/wake.webp" alt="Trasa" />')).toContain('src="/landing/wake.webp"');
    for (const src of ["https://evil.lt/a.webp", "//evil.lt/landing/a.webp", "/landing/../api/x.webp", "/api/x.webp"]) {
      expect(sanitizeArticleHtml(`<img src="${src}" alt="" />`)).toBe("");
    }
  });
  it("opens our own pages in the same tab and others in a new one", () => {
    expect(sanitizeArticleHtml('<a href="/pirtis" target="_blank">P</a>')).toBe('<a href="/pirtis">P</a>');
    expect(sanitizeArticleHtml(`<a href="${SITE_URL}/pirtis">P</a>`)).toBe(`<a href="${SITE_URL}/pirtis">P</a>`);
    for (const href of ["https://kitas.lt/", "//kitas.lt/"]) {
      const link = sanitizeArticleHtml(`<a href="${href}">K</a>`);
      expect(link).toContain(`href="${href}"`);
      expect(link).toContain('target="_blank"');
    }
  });
});
