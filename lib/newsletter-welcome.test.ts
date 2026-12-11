import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), count: vi.fn(), sendEmail: vi.fn(), record: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/email/resend", () => ({ sendEmail: mocks.sendEmail, escapeHtml: (s: string) => s }));
vi.mock("@/lib/staff-notifications", () => ({ recordStaffNotification: mocks.record }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: () => ({ insert: mocks.insert, select: () => ({ gte: mocks.count }) }) }),
}));

const { welcomeSubscriber } = await import("./newsletter-welcome");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.insert.mockResolvedValue({ error: null });
  mocks.count.mockResolvedValue({ count: 1 });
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

  it("still tells the owner but stops e-mailing past the hourly limit", async () => {
    mocks.count.mockResolvedValue({ count: 61 });
    await welcomeSubscriber("a@example.com", "footer");
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.record).toHaveBeenCalled();
  });
});
