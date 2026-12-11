import { describe, expect, it } from "vitest";
import { PAGE_REVIEW_SERVICE, averageLabel, reviewCountLabel, reviewsJsonLd } from "./review-public";

describe("public review helpers", () => {
  it("declines Lithuanian counts", () => {
    expect(reviewCountLabel(1)).toBe("1 atsiliepimas");
    expect(reviewCountLabel(3)).toBe("3 atsiliepimai");
    expect(reviewCountLabel(10)).toBe("10 atsiliepimų");
    expect(reviewCountLabel(12)).toBe("12 atsiliepimų");
    expect(reviewCountLabel(21)).toBe("21 atsiliepimas");
  });

  it("formats the average with a comma", () => {
    expect(averageLabel(4.8)).toBe("4,8");
    expect(averageLabel(5)).toBe("5,0");
  });

  it("maps each page to one review service", () => {
    expect(PAGE_REVIEW_SERVICE.pirtis).toBe("pirtis");
    expect(PAGE_REVIEW_SERVICE.nakvyne).toBe("nakvyne");
    expect(PAGE_REVIEW_SERVICE["keturraciu-nuoma"]).toBe("keturraciai");
    expect(PAGE_REVIEW_SERVICE.restoranas).toBeUndefined();
  });

  it("builds no rating markup without reviews", () => {
    expect(reviewsJsonLd(null)).toEqual({});
    expect(reviewsJsonLd({ total: 0, average: 0, reviews: [] })).toEqual({});
  });

  it("builds rating markup only from the given reviews", () => {
    const bare = reviewsJsonLd({ total: 1, average: 5, reviews: [{ rating: 5, comment: null, name: "Ona K.", date: "2026-12-01" }] });
    expect(JSON.stringify(bare)).not.toContain("reviewBody");
    const ld = reviewsJsonLd({ total: 2, average: 4.5, reviews: [{ rating: 5, comment: "Super", name: "Jonas P.", date: "2026-12-01" }] });
    expect(ld.aggregateRating).toMatchObject({ ratingValue: "4.5", reviewCount: 2 });
    expect(ld.review).toHaveLength(1);
  });
});
