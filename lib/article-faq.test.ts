import { describe, expect, it } from "vitest";
import { splitArticleFaq } from "./article-faq";

describe("splitArticleFaq", () => {
  it("reads h3 questions and keeps the sections around them", () => {
    const { html, questions } = splitArticleFaq('<h2>A</h2><p>a</p><h2>Dažniausi klausimai</h2><h3>Ar galima?</h3><p>Taip, <a href="/pirtis">čia</a>.</p><h3>Kiek?</h3><p>Du.</p><h2>B</h2><p>b</p>');
    expect(html).toBe("<h2>A</h2><p>a</p><h2>B</h2><p>b</p>");
    expect(questions).toEqual([
      { question: "Ar galima?", answerHtml: '<p>Taip, <a href="/pirtis">čia</a>.</p>', answerText: "Taip, čia." },
      { question: "Kiek?", answerHtml: "<p>Du.</p>", answerText: "Du." },
    ]);
  });
  it("reads bold questions, with or without a line break", () => {
    const { questions } = splitArticleFaq("<h2>Dažniausiai užduodami klausimai</h2><p><strong>Ar galima?</strong><br />Taip.</p><p><strong>Kiek?</strong> Du.</p><p>Arba trys.</p>");
    expect(questions.map(({ question, answerText }) => [question, answerText])).toEqual([["Ar galima?", "Taip."], ["Kiek?", "Du. Arba trys."]]);
  });
  it("leaves the body alone without a readable questions section", () => {
    for (const html of ["<h2>A</h2><p>a</p>", "<h2>Dažni klausimai</h2><p>Rašyk mums.</p>", '<h2>Dažni klausimai</h2><img src="/landing/a.webp" alt="" /><h3>Ar?</h3><p>Taip.</p><h3>Kiek?</h3><p>Du.</p>', "<h2>Dažni klausimai</h2><p>Įžanga.</p><h3>Ar?</h3><p>Taip.</p><h3>Kiek?</h3><p>Du.</p>"]) {
      expect(splitArticleFaq(html)).toEqual({ html, questions: [] });
    }
  });
});
