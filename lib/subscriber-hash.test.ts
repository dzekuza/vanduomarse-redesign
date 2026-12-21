import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { hashSubscriberEmail } = await import("@/lib/phone-verification");

beforeEach(() => vi.stubEnv("PHONE_VERIFICATION_SECRET", "x".repeat(32)));
afterEach(() => vi.unstubAllEnvs());

describe("hashSubscriberEmail", () => {
  it("fits the newsletter_welcomes.email_hash check", () => {
    expect(hashSubscriberEmail("a@example.com")).toMatch(/^[0-9a-f]{64}$/);
  });
});
