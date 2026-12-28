import { beforeEach, describe, expect, it, vi } from "vitest";

const sent = vi.hoisted(() => [] as { subject: string; text: string; html: string }[]);

vi.mock("server-only", () => ({}));
vi.mock("@/lib/staff-recipients", () => ({ staffEmailsFor: async () => [] }));
vi.mock("./resend", () => ({
  escapeHtml: (s: string) => s,
  emailList: () => [],
  sendEmail: async (mail: { subject: string; text: string; html: string }) => {
    sent.push(mail);
    return true;
  },
}));

const { emailOutcome, emailPaid } = await import("./notify");

const ARRIVAL = "Atvykimas ir parkavimas";
const to = "klientas@example.com";
/** The instructions must reach both bodies of the e-mail. */
const hasArrival = (m: (typeof sent)[number]) => {
  expect(m.html.includes(ARRIVAL)).toBe(m.text.includes(ARRIVAL));
  return m.text.includes(ARRIVAL);
};
const paid = (service: "pirtis" | "renginys") => ({ reference: "PR-1", service, title: "Test", day: "2026-12-28", startTime: "18:00", endTime: "", nights: null });

describe("sauna arrival instructions", () => {
  beforeEach(() => void sent.splice(0));

  it("are in the paid confirmation of a sauna session, not of another event", async () => {
    await emailPaid(to, ["PR-1"], 35, [paid("pirtis")], true);
    await emailPaid(to, ["PR-1"], 45, [paid("renginys")], true);
    expect(sent.map(hasArrival)).toEqual([true, false]);
  });

  it("follow a staff confirmation of a sauna booking, and a ticket only when it is a sauna", async () => {
    await emailOutcome(to, "PM-1", "patvirtinta", "Pirtis");
    await emailOutcome(to, "PR-1", "patvirtinta", "Bilietai");
    await emailOutcome(to, "PR-2", "patvirtinta", "Pirtis", true);
    await emailOutcome(to, "PM-1", "atsaukta", "Pirtis");
    expect(sent.map(hasArrival)).toEqual([true, false, true, false]);
  });
});
