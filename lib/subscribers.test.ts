import { describe, expect, it } from "vitest";
import { subscribersToCsv, toSubscriber, type OmnisendContact } from "./subscribers";

const forms = new Map([["abc", "Pirtis 10%"]]);

const contact = (sources: { source: string; createdAt: string }[], status = "subscribed"): OmnisendContact => ({
  id: "c1",
  createdAt: "2025-01-01T00:00:00Z",
  identifiers: [{ type: "email", id: "a@example.com", channels: { email: { status } } }],
  consents: sources.map((s) => ({ channel: "email", ...s })),
});

describe("toSubscriber", () => {
  it("reads both website sources and keeps the latest signup time", () => {
    const row = toSubscriber(
      contact([
        { source: "api:vanduomarse.lt poraštės naujienlaiškio forma", createdAt: "2026-12-01T10:00:00Z" },
        { source: "form:abc:gdpr:6", createdAt: "2026-12-05T10:00:00Z" },
      ]),
      forms,
    );
    expect(row).toMatchObject({ email: "a@example.com", sources: ["footer", "popup"], forms: ["Pirtis 10%"], signedUpAt: "2026-12-05T10:00:00Z", subscribed: true });
  });

  it("leaves out contacts that never signed up on the site", () => {
    expect(toSubscriber(contact([{ source: "import", createdAt: "2026-12-01T10:00:00Z" }]), forms)).toBeNull();
  });

  it("marks an unsubscribed contact", () => {
    expect(toSubscriber(contact([{ source: "form:zzz:gdpr:1", createdAt: "2026-12-01T10:00:00Z" }], "unsubscribed"), forms)).toMatchObject({ subscribed: false, forms: [] });
  });

  it("exports one CSV line per subscriber", () => {
    const row = toSubscriber(contact([{ source: "form:abc:gdpr:6", createdAt: "2026-12-05T10:00:00Z" }]), forms)!;
    expect(subscribersToCsv([row]).trim().split("\r\n")).toHaveLength(2);
  });
});
