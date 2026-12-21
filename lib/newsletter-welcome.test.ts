import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), rpc: vi.fn(), sendEmail: vi.fn(), record: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/phone-verification", () => ({ hashSubscriberEmail: (e: string) => `hash:${e}` }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: mocks.sendEmail, escapeHtml: (s: string) => s }));
vi.mock("@/lib/staff-notifications", () => ({ recordStaffNotification: mocks.record }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: () => ({ insert: mocks.insert }), rpc: mocks.rpc }),
}));

const { skipWelcome, welcomeSubscriber } = await import("./newsletter-welcome");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.insert.mockResolvedValue({ error: null });
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  mocks.sendEmail.mockResolvedValue(true);
});

describe("welcomeSubscriber", () => {
  it("e-mails the subscriber and tells the owner", async () => {
    expect(await welcomeSubscriber(" A@Example.com ", "footer")).toBe(true);
    expect(mocks.sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "a@example.com" }));
    expect(mocks.record).toHaveBeenCalledWith(expect.objectContaining({ kind: "prenumerata", permissions: ["owner"], body: "a@example.com\nPoraštės forma" }));
  });

  it("does nothing for an address already greeted or over the hourly limit", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    expect(await welcomeSubscriber("a@example.com", "popup")).toBe(false);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it("claims through the limit check", async () => {
    await welcomeSubscriber("a@example.com", "footer");
    expect(mocks.rpc).toHaveBeenCalledWith("claim_newsletter_welcome", { p_hash: "hash:a@example.com", p_source: "footer", p_limit: 60 });
  });

  it("sends nothing when the claim cannot be made", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "down" } });
    expect(await welcomeSubscriber("a@example.com", "footer")).toBe(false);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("does not report a greeting when the e-mail is refused", async () => {
    mocks.sendEmail.mockResolvedValue(false);
    expect(await welcomeSubscriber("a@example.com", "footer")).toBe(false);
    expect(mocks.record).toHaveBeenCalled();
  });

  it("claims an existing subscriber without greeting them", async () => {
    await skipWelcome("A@example.com", "footer");
    expect(mocks.insert).toHaveBeenCalledWith({ email_hash: "hash:a@example.com", source: "footer" });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.record).not.toHaveBeenCalled();
  });
});
