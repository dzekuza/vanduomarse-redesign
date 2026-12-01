import { describe, expect, it } from "vitest";
import { isReviewService, reviewEmailParagraphs, reviewSmsText, reviewUrl, shortReviewUrl } from "./review-text";
import { reviewSchema, reviewKeySchema } from "./review-schema";

describe("review request text", () => {
  const visit = { service: "pirtis" as const, title: "Pirtis", date: "2026-12-04", time: "18:00" };

  it("builds absolute links", () => {
    expect(reviewUrl("ab".repeat(32), "https://www.vanduomarse.lt")).toBe(`https://www.vanduomarse.lt/atsiliepimas/${"ab".repeat(32)}`);
    expect(shortReviewUrl("k3f9x2abc")).toBe("https://vanduomarse.lt/a/k3f9x2abc");
  });

  it("says what, when and links short", () => {
    expect(reviewSmsText(visit, shortReviewUrl("k3f9x2abc"))).toBe("Vanduo Marse: aciu uz apsilankyma! Pirtis 12-04 18:00. Ivertinkite (30 s): https://vanduomarse.lt/a/k3f9x2abc");
  });

  it("keeps the SMS ASCII with a Lithuanian title", () => {
    const text = reviewSmsText({ ...visit, title: "Moterų pirtis su pirtininke Dovile" }, shortReviewUrl("k3f9x2abc"));
    expect(text).toContain("Moteru pirtis su pirtininke Dovile 12-04 18:00");
    expect(/^[\x20-\x7e]+$/.test(text)).toBe(true);
    expect(text.length).toBeLessThanOrEqual(160);
  });

  it("cuts a very long title so the text still fits", () => {
    const text = reviewSmsText({ ...visit, title: "Ž".repeat(300) }, shortReviewUrl("k3f9x2abc"));
    expect(text.length).toBeLessThanOrEqual(160);
    expect(text.endsWith("https://vanduomarse.lt/a/k3f9x2abc")).toBe(true);
  });

  it("falls back to the service label and leaves out a missing time", () => {
    expect(reviewSmsText({ service: "nakvyne", title: null, date: "2026-12-04", time: null }, shortReviewUrl("k3f9x2abc"))).toContain("Nakvyne 12-04. ");
  });

  it("greets by first name and names the visit in the e-mail", () => {
    const p = reviewEmailParagraphs("Jonas", visit, "PM-1");
    expect(p[0]).toBe("Sveiki, Jonas,");
    expect(p[1]).toContain("Pirtis, 12-04 18:00; PM-1");
    expect(reviewEmailParagraphs("", visit, "PM-1")[0]).toBe("Sveiki,");
  });

  it("knows the four services", () => {
    expect(isReviewService("pirtis")).toBe(true);
    expect(isReviewService("kita")).toBe(false);
  });
});

describe("review schema", () => {
  it("needs a rating from 1 to 5", () => {
    expect(reviewSchema.safeParse({ rating: 0, comment: "" }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 6, comment: "" }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 5, comment: "" }).success).toBe(true);
  });

  it("caps the comment", () => {
    expect(reviewSchema.safeParse({ rating: 4, comment: "a".repeat(1001) }).success).toBe(false);
  });

  it("accepts only a 64-hex token or a 9-character short code", () => {
    expect(reviewKeySchema.safeParse("a".repeat(64)).success).toBe(true);
    expect(reviewKeySchema.safeParse("k3f9x2abc").success).toBe(true);
    expect(reviewKeySchema.safeParse("k3f9x2ab0").success).toBe(false);
    expect(reviewKeySchema.safeParse("nope").success).toBe(false);
  });
});
