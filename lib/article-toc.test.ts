import { describe, expect, it } from "vitest";
import { withHeadingAnchors } from "./article-toc";

describe("withHeadingAnchors", () => {
  it("adds ids to h2 only and lists them in order", () => {
    const { html, headings } = withHeadingAnchors("<h2>Kas tai?</h2><p>A</p><h3>Ne</h3><h2>Saugumo <strong>pagrindai</strong></h2>");
    expect(html).toBe('<h2 id="kas-tai">Kas tai?</h2><p>A</p><h3>Ne</h3><h2 id="saugumo-pagrindai">Saugumo <strong>pagrindai</strong></h2>');
    expect(headings).toEqual([{ id: "kas-tai", title: "Kas tai?" }, { id: "saugumo-pagrindai", title: "Saugumo pagrindai" }]);
  });
  it("keeps ids unique, even against a heading that already ends in a number", () => {
    const { headings } = withHeadingAnchors("<h2>Kaina</h2><h2>Kaina 2</h2><h2>Kaina</h2>");
    expect(headings.map(({ id }) => id)).toEqual(["kaina", "kaina-2", "kaina-3"]);
  });
  it("decodes entities once and skips empty headings", () => {
    const { html, headings } = withHeadingAnchors("<h2>Pirtis &amp; SPA &amp;lt;</h2><h2><br /></h2><h2>?!</h2>");
    expect(headings).toEqual([{ id: "pirtis-spa-lt", title: "Pirtis & SPA &lt;" }, { id: "skyrius", title: "?!" }]);
    expect(html).toContain("<h2><br /></h2>");
  });
});
