import { describe, expect, it } from "vitest";
import { PAGE_REVIEW_SERVICE, averageLabel, reviewCountLabel } from "./review-public";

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
});
