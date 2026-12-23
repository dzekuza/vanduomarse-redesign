import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { normalizeHeadings, seoEventSchema, verifySeoSignature } from "@/lib/seo-publish";

const secret = "whsec_test_secret_0123456789abcdef0123456789";
const sign = (timestamp: string, body: string) => `sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`;
const nowMs = 1_800_000_000_000;
const ts = String(nowMs / 1000);

describe("verifySeoSignature", () => {
  const body = '{"event":"ping"}';
  it("accepts a correct signature", () => {
    expect(verifySeoSignature({ secret, timestamp: ts, body, signature: sign(ts, body), nowMs })).toBe(true);
  });
  it("rejects a changed body, a wrong secret and missing headers", () => {
    expect(verifySeoSignature({ secret, timestamp: ts, body: '{"event":"x"}', signature: sign(ts, body), nowMs })).toBe(false);
    expect(verifySeoSignature({ secret: "other-secret-other-secret-other-secret", timestamp: ts, body, signature: sign(ts, body), nowMs })).toBe(false);
    expect(verifySeoSignature({ secret, timestamp: null, body, signature: sign(ts, body), nowMs })).toBe(false);
    expect(verifySeoSignature({ secret, timestamp: ts, body, signature: null, nowMs })).toBe(false);
  });
  it("rejects a stale or future timestamp", () => {
    const old = String(nowMs / 1000 - 301);
    expect(verifySeoSignature({ secret, timestamp: old, body, signature: sign(old, body), nowMs })).toBe(false);
    const future = String(nowMs / 1000 + 301);
    expect(verifySeoSignature({ secret, timestamp: future, body, signature: sign(future, body), nowMs })).toBe(false);
  });
});

describe("seoEventSchema", () => {
  it("parses a ping and a publish, ignoring extra fields", () => {
    expect(seoEventSchema.safeParse({ event: "ping", version: 1, client: "vanduomarse" }).success).toBe(true);
    const post = { slug: "wake-parkas", title: "Wake parkas", excerpt: null, contentHtml: "<p>Hi</p>", publishedAt: "2026-12-19T10:00:00.000Z", keywords: ["a"] };
    const parsed = seoEventSchema.parse({ event: "post.publish", post });
    expect(parsed).not.toHaveProperty("post.keywords");
  });
  it("rejects a bad slug and unknown events", () => {
    const post = { slug: "Bad Slug", title: "T", excerpt: null, contentHtml: "", publishedAt: "2026-12-19T10:00:00.000Z" };
    expect(seoEventSchema.safeParse({ event: "post.publish", post }).success).toBe(false);
    expect(seoEventSchema.safeParse({ event: "post.delete" }).success).toBe(false);
  });
});

describe("normalizeHeadings", () => {
  it("shifts h1 to h2 and h4-h6 to h3", () => {
    expect(normalizeHeadings("<h1>A</h1><h2 id=x>B</h2><h4>C</h4><h6 class=y>D</h6>")).toBe("<h2>A</h2><h2 id=x>B</h2><h3>C</h3><h3 class=y>D</h3>");
  });
});
