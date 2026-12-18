import { beforeEach, describe, expect, it, vi } from "vitest";

const sendSms = vi.fn<(to: string | null, body: string) => Promise<boolean>>(async () => true);
const sendEmail = vi.fn<(m: { to: string }) => Promise<boolean>>(async () => true);
const record = vi.fn<(n: { staffId?: string }) => Promise<boolean>>(async () => true);
let tickets: unknown[] = [];

vi.mock("server-only", () => ({}));
vi.mock("@/lib/sms/twilio", () => ({ sendSms: (to: string | null, body: string) => sendSms(to, body) }));
vi.mock("@/lib/email/resend", async (original) => ({ ...(await original<object>()), sendEmail: (m: { to: string }) => sendEmail(m) }));
vi.mock("@/lib/staff-notifications", () => ({ recordStaffNotification: (n: { staffId?: string }) => record(n) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: () => ({ select: () => ({ in: () => ({ eq: async () => ({ data: tickets, error: null }) }) }) }) }),
}));

const { notifySessionCreator } = await import("@/lib/session-notify");

const staff = { user_id: "u1", email: "p@example.com", phone: "+37061234567", active: true, notify_own_sessions: true, staff_roles: { is_owner: false, permissions: ["pirtis"] } };
const ticket = (creator: object | null) => ({
  reference: "PR-1",
  customer_name: "Jonas",
  customer_phone: "+37060000000",
  people: 2,
  events: { title: "Vakaro seansas", date: "2026-12-12", start_time: "18:00:00", category: "pirtis", event_creators: creator && { staff: creator } },
});

beforeEach(() => vi.clearAllMocks());

describe("notifySessionCreator", () => {
  it("texts, e-mails and rings the bell of the creator with the guest and session", async () => {
    tickets = [ticket(staff)];
    expect(await notifySessionCreator(["PR-1"], "nauja")).toBe(true);
    const sms = sendSms.mock.calls[0][1];
    expect(sendSms.mock.calls[0][0]).toBe("+37061234567");
    for (const part of ["Vakaro seansas", "2026-12-12 18:00", "Jonas", "+37060000000"]) expect(sms).toContain(part);
    expect(sendEmail.mock.calls[0][0].to).toBe("p@example.com");
    expect(record.mock.calls[0][0].staffId).toBe("u1");
  });

  it("sends no SMS or e-mail but still rings the bell when the creator switched them off", async () => {
    tickets = [ticket({ ...staff, notify_own_sessions: false })];
    expect(await notifySessionCreator(["PR-1"], "nauja")).toBe(true);
    expect(sendSms).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
    expect(record.mock.calls[0][0].staffId).toBe("u1");
  });

  it.each([
    ["no recorded creator", null],
    ["an owner", { ...staff, staff_roles: { is_owner: true, permissions: [] } }],
    ["a disabled account", { ...staff, active: false }],
    ["someone without the pirtis permission", { ...staff, staff_roles: { is_owner: false, permissions: ["renginiai"] } }],
  ])("tells nobody for %s", async (_, creator) => {
    tickets = [ticket(creator)];
    expect(await notifySessionCreator(["PR-1"], "nauja")).toBe(false);
    expect(sendSms).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
    expect(record).not.toHaveBeenCalled();
  });
});
