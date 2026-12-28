import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ payments: true, price: 45, discount: 0, filed: [] as string[], codes: [] as string[] }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/stripe", () => ({ paymentsEnabled: () => state.payments }));
vi.mock("@/lib/request-identity", () => ({ requester: async () => ({ userId: "u1", phone: "+37061234567", email: undefined, notifyEmail: null }) }));
vi.mock("@/lib/admin/discount-code", () => ({ applyStaffDiscountCode: async (code: string) => {
    state.codes.push(code);
    return { ok: true, applied: state.discount ? { id: "d", code, amount: state.discount } : null };
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { price: state.price, program_id: null }, error: null }) }) }) }),
    rpc: async (name: string) => {
      state.filed.push(name);
      return { data: [{ reference: "PR-1", total: state.price - state.discount }], error: null };
    },
  }),
}));

const { fileEventTicket, fileProgramTicket } = await import("@/lib/event-ticket");

const contact = { customerName: "Jonas", customerPhone: "+37061234567", customerEmail: "", awaitingPayment: true };
const eventId = "00000000-0000-4000-8000-000000000001";
const training = (checkout: boolean) => fileEventTicket({ eventId, people: 1, ...contact }, { checkout });
const session = (checkout: boolean, discountCode?: string) => fileProgramTicket({ eventId, adults: 1, children: 0, discountCode, ...contact }, { checkout });

describe("unpaid event tickets", () => {
  beforeEach(() => Object.assign(state, { payments: true, price: 45, discount: 0, filed: [], codes: [] }));

  it("refuses a priced ticket outside the checkout, whatever the browser says about payment", async () => {
    expect(await training(false)).toMatchObject({ error: { code: "payment_required" } });
    expect(await session(false)).toMatchObject({ error: { code: "payment_required" } });
    expect(state.filed).toEqual([]);
  });

  it("files a priced ticket for the checkout", async () => {
    await training(true);
    await session(true);
    expect(state.filed).toEqual(["create_event_ticket", "create_program_ticket"]);
  });

  it("files a session a discount code covers in full, not one it only reduces", async () => {
    state.discount = 45;
    expect(await session(false, "KODAS")).toHaveProperty("data");
    expect(state.codes).toEqual(["KODAS"]);
    state.discount = 10;
    expect(await session(false)).toMatchObject({ error: { code: "payment_required" } });
  });

  it("files unpaid requests while online payment is off", async () => {
    state.payments = false;
    await session(false);
    expect(state.filed).toEqual(["create_program_ticket"]);
  });
});
