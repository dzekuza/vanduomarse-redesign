import { describe, expect, it } from "vitest";
import { toContactRow } from "./omnisend-contact-list";

describe("toContactRow", () => {
  it("reads both channels", () => {
    expect(
      toContactRow({
        id: "c1",
        firstName: "Ona",
        createdAt: "2026-12-28T09:22:00Z",
        identifiers: [
          { type: "email", id: "a@example.com", channels: { email: { status: "subscribed" } } },
          { type: "phone", id: "+37060000000", channels: { sms: { status: "unsubscribed" } } },
        ],
      }),
    ).toEqual({ id: "c1", name: "Ona", email: "a@example.com", phone: "+37060000000", emailSubscribed: true, smsSubscribed: false, addedAt: "2026-12-28T09:22:00Z" });
  });

  it("lists a contact that has only a phone", () => {
    const row = toContactRow({ id: "c2", createdAt: "2026-01-01T00:00:00Z", identifiers: [{ type: "phone", id: "+37061111111" }] });
    expect(row).toMatchObject({ email: "", phone: "+37061111111", emailSubscribed: false });
  });
});
