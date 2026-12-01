import { describe, expect, it } from "vitest";
import { isReviewService, reviewEmailParagraphs, reviewSmsText, reviewUrl } from "./review-text";
import { reviewSchema, reviewTokenSchema } from "./review-schema";

describe("review request text", () => {
  it("builds an absolute link from the token", () => {
    expect(reviewUrl("ab".repeat(32), "https://www.vanduomarse.lt")).toBe(`https://www.vanduomarse.lt/atsiliepimas/${"ab".repeat(32)}`);
  });

  it("keeps the SMS ASCII and inside one segment", () => {
    const text = reviewSmsText(reviewUrl("ab".repeat(32), "https://www.vanduomarse.lt"));
    expect(/^[\x20-\x7e]+$/.test(text)).toBe(true);
    expect(text.length).toBeLessThanOrEqual(160);
  });

  it("greets by first name when known", () => {
    expect(reviewEmailParagraphs("Jonas", "pirtis", "PM-1")[0]).toBe("Sveiki, Jonas,");
    expect(reviewEmailParagraphs("", "pirtis", "PM-1")[0]).toBe("Sveiki,");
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

  it("accepts only 64-hex tokens", () => {
    expect(reviewTokenSchema.safeParse("a".repeat(64)).success).toBe(true);
    expect(reviewTokenSchema.safeParse("nope").success).toBe(false);
  });
});
