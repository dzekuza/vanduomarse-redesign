import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), count: vi.fn(), sendEmail: vi.fn(), record: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/phone-verification", () => ({ hashSubscriberEmail: (e: string) => `hash:${e}` }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: mocks.sendEmail, escapeHtml: (s: string) => s }));
vi.mock("@/lib/staff-notifications", () => ({ recordStaffNotification: mocks.record }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: () => ({ insert: mocks.insert, select: () => ({ gte: mocks.count }) }) }),
}));

const { skipWelcome, welcomeSubscriber } = await import("./newsletter-welcome");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.insert.mockResolvedValue({ error: null });
  mocks.count.mockResolvedValue({ count: 1, error: null });
  mocks.sendEmail.mockResolvedValue(true);
});

describe("welcomeSubscriber", () => {
  it("e-mails the subscriber and tells the owner", async () => {
    expect(await welcomeSubscriber(" A@Example.com ", "footer")).toBe(true);
    expect(mocks.sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "a@example.com" }));
    expect(mocks.record).toHaveBeenCalledWith(expect.objectContaining({ kind: "prenumerata", permissions: ["owner"], body: "a@example.com\nPoraštės forma" }));
  });

  it("does nothing for an address already greeted", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "23505", message: "duplicate" } });
    expect(await welcomeSubscriber("a@example.com", "popup")).toBe(false);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.record).not.toHaveBeenCalled();
  });

  it.each([
    ["past the hourly limit", { count: 60, error: null }],
    ["when the count fails", { count: null, error: { message: "down" } }],
  ])("claims nothing %s, so a later run tries again", async (_, counted) => {
    mocks.count.mockResolvedValue(counted);
    expect(await welcomeSubscriber("a@example.com", "footer")).toBe(false);
    expect(mocks.insert).not.toHaveBeenCalled();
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
