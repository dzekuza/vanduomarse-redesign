import { describe, expect, it } from "vitest";
import { payLinkCode, paymentIdFromCode, shortPayUrl } from "@/lib/pay-link";

const id = "3f2b8c1e-9a4d-4e7b-bc21-0d5e6f7a8b9c";

describe("short payment link", () => {
  it("turns a payment id into a 22-character code and back", () => {
    const code = payLinkCode(id);
    expect(code).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(paymentIdFromCode(code)).toBe(id);
  });

  it("refuses anything that is not a code", () => {
    expect(paymentIdFromCode("")).toBeNull();
    expect(paymentIdFromCode("abc")).toBeNull();
    expect(paymentIdFromCode("../../admin/aaaaaaaaaa")).toBeNull();
  });

  it("builds the link on the site's own origin", () => {
    expect(shortPayUrl("https://example.test", id)).toBe(`https://example.test/m/${payLinkCode(id)}`);
  });
});
