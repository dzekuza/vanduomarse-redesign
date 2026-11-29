import { describe, expect, it } from "vitest";
import { SERVICE_PAGES } from "@/components/services/service-content";
import { mergeServiceCopy } from "./page-content";

describe("mergeServiceCopy", () => {
  const base = SERVICE_PAGES.pirtis;

  it("keeps the code's shorter search title when the admin left the title alone", () => {
    expect(mergeServiceCopy(base, { summary: "Kita santrauka" }).metaTitle).toBe(base.metaTitle);
  });

  it("drops the shorter search title once the admin edits the title", () => {
    const merged = mergeServiceCopy(base, { title: "Nauja antraštė" });
    expect(merged.title).toBe("Nauja antraštė");
    expect(merged.metaTitle).toBeUndefined();
  });
});
