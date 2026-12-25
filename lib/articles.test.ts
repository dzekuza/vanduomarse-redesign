import { describe, expect, it } from "vitest";
import { articleParagraphs, articleSummary, htmlToParagraphs, isHtmlBody, readingMinutes, slugify } from "./articles";

describe("articles", () => {
  it("makes slugs without Lithuanian diacritics", () => {
    expect(slugify("Pirties ritualai žiemą!")).toBe("pirties-ritualai-ziema");
    expect(slugify("  Šventė — Ūkanotą rytą  ")).toBe("svente-ukanota-ryta");
  });
  it("splits paragraphs on blank lines", () => {
    expect(articleParagraphs("Vienas\nvis dar vienas\n\n\nDu\n\n")).toEqual(["Vienas\nvis dar vienas", "Du"]);
  });
  it("reads text out of editor HTML", () => {
    const html = "<h2>Antraštė</h2><p>Pirma <strong>dalis</strong> &amp; kita.</p><ul><li>Vienas</li></ul>";
    expect(isHtmlBody(html)).toBe(true);
    expect(isHtmlBody("Paprastas tekstas")).toBe(false);
    expect(htmlToParagraphs(html)).toEqual(["Antraštė", "Pirma dalis & kita.", "Vienas"]);
    expect(articleSummary({ excerpt: "", body: html })).toBe("Antraštė");
  });
  it("estimates the reading time", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes(`<p>${"žodis ".repeat(900)}</p>`)).toBe(5);
  });
  it("falls back to the body start for the summary", () => {
    expect(articleSummary({ excerpt: "", body: "Trumpas tekstas" })).toBe("Trumpas tekstas");
    expect(articleSummary({ excerpt: "Santrauka", body: "x" })).toBe("Santrauka");
    expect(articleSummary({ excerpt: "", body: "a".repeat(200) }).endsWith("…")).toBe(true);
  });
});
