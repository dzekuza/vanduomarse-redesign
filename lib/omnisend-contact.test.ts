import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { newsletterSchema } from "@/lib/newsletter-schema";
import { NEWSLETTER_SOURCE, newsletterContact } from "@/lib/omnisend-contact";

describe("newsletterContact", () => {
  const now = new Date("2026-11-30T14:00:00Z");

  it("subscribes the e-mail with the consent record and footer tags", () => {
    const body = newsletterContact("vardas@pastas.lt", { ip: "203.0.113.9", userAgent: "UA" }, now);
    expect(body).toEqual({
      identifiers: [
        {
          type: "email",
          id: "vardas@pastas.lt",
          channels: { email: { status: "subscribed", statusChangedAt: "2026-11-30T14:00:00.000Z" } },
          consent: { source: NEWSLETTER_SOURCE, createdAt: "2026-11-30T14:00:00.000Z", ip: "203.0.113.9", userAgent: "UA" },
        },
      ],
      tags: ["newsletter", "source: website footer"],
    });
  });

  it("leaves out an unknown IP and user agent", () => {
    const [id] = newsletterContact("a@b.lt", { ip: null, userAgent: null }, now).identifiers;
    expect(id.consent).toEqual({ source: NEWSLETTER_SOURCE, createdAt: "2026-11-30T14:00:00.000Z" });
  });
});

describe("newsletterSchema", () => {
  it("needs a valid e-mail and the consent tick", () => {
    expect(newsletterSchema.safeParse({ email: "vardas@pastas.lt", consent: true }).success).toBe(true);
    expect(newsletterSchema.safeParse({ email: "vardas@pastas.lt" }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "ne-paštas", consent: true }).success).toBe(false);
  });

  it("passes a filled honeypot through for the action to drop quietly", () => {
    expect(newsletterSchema.safeParse({ email: "a@b.lt", consent: true, website: "x" }).success).toBe(true);
  });
});
