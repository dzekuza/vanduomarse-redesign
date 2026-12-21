import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@/lib/supabase/database.types";

let enabled = true;
const intentsCreate = vi.fn();
const tokensCreate = vi.fn();
vi.mock("@/lib/stripe", () => ({
  paymentsEnabled: () => enabled,
  getStripe: () => ({
    paymentIntents: { create: intentsCreate },
    terminal: { connectionTokens: { create: tokensCreate } },
  }),
  toCents: (n: number) => Math.round(n * 100),
}));

const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));

import {
  createTerminalSetup,
  startTapPayment,
  tapProblem,
} from "@/lib/tap-to-pay";

const request = {
  reference: "PM-1",
  status: "laukia",
  source: "telefonu",
  paid_at: null,
  payments: null,
};
/** A staff client whose single query returns `row`. */
const staffWith = (row: unknown, error: unknown = null) =>
  ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: row, error }) }),
      }),
    }),
  }) as unknown as SupabaseClient<Database>;

beforeEach(() => {
  enabled = true;
  vi.clearAllMocks();
  vi.stubEnv("STRIPE_TERMINAL_LOCATION_ID", "tml_123");
});

describe("tapProblem", () => {
  const base = {
    reference: "PM-1",
    status: "laukia",
    source: "telefonu",
    paidAt: null,
    paymentStatus: null,
  };
  it("lets a staff-entered unpaid request through", () =>
    expect(tapProblem(base)).toBeNull());
  it("leaves website requests to the customer", () =>
    expect(tapProblem({ ...base, source: "svetaine" })?.code).toBe("invalid"));
  it("refuses a cancelled request", () =>
    expect(tapProblem({ ...base, status: "atsaukta" })?.code).toBe("invalid"));
  it("refuses a request already paid at entry or online", () => {
    expect(tapProblem({ ...base, paidAt: "2026-12-02T10:00:00Z" })?.code).toBe(
      "settled",
    );
    expect(tapProblem({ ...base, paymentStatus: "apmoketa" })?.code).toBe(
      "settled",
    );
  });
});

describe("createTerminalSetup", () => {
  it("returns a token and the location", async () => {
    tokensCreate.mockResolvedValue({ secret: "pst_1" });
    expect(await createTerminalSetup()).toEqual({
      ok: true,
      secret: "pst_1",
      locationId: "tml_123",
    });
  });
  it("is off without the location id", async () => {
    vi.stubEnv("STRIPE_TERMINAL_LOCATION_ID", "");
    expect(await createTerminalSetup()).toMatchObject({
      ok: false,
      code: "setup",
    });
    expect(tokensCreate).not.toHaveBeenCalled();
  });
});

describe("startTapPayment", () => {
  it("creates a card-present intent for the request's payment, tagged for the webhook", async () => {
    rpc.mockResolvedValue({
      data: [{ payment_id: "pay-1", amount: 42.5 }],
      error: null,
    });
    intentsCreate.mockResolvedValue({
      id: "pi_1",
      client_secret: "pi_1_secret",
    });
    const out = await startTapPayment(staffWith(request), "booking", "b-1");
    expect(out).toEqual({
      ok: true,
      paymentId: "pay-1",
      amount: 42.5,
      clientSecret: "pi_1_secret",
      paymentIntentId: "pi_1",
    });
    expect(rpc).toHaveBeenCalledWith("start_staff_payment", {
      p_refs: ["PM-1"],
    });
    expect(intentsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 4250,
        currency: "eur",
        allowed_payment_method_types: ["card_present"],
        metadata: { payment_id: "pay-1", source: "tap_to_pay" },
      }),
    );
  });

  it("does not touch Stripe for a request that is already paid", async () => {
    const out = await startTapPayment(
      staffWith({ ...request, paid_at: "2026-12-02T10:00:00Z" }),
      "booking",
      "b-1",
    );
    expect(out).toMatchObject({ ok: false, code: "settled" });
    expect(rpc).not.toHaveBeenCalled();
    expect(intentsCreate).not.toHaveBeenCalled();
  });

  it("reports a request the staff member cannot see", async () => {
    expect(
      await startTapPayment(staffWith(null), "booking", "b-1"),
    ).toMatchObject({ ok: false, code: "invalid" });
  });

  it("refuses an amount under the card minimum", async () => {
    rpc.mockResolvedValue({
      data: [{ payment_id: "pay-1", amount: 0.1 }],
      error: null,
    });
    expect(
      await startTapPayment(staffWith(request), "booking", "b-1"),
    ).toMatchObject({ ok: false, code: "payment" });
    expect(intentsCreate).not.toHaveBeenCalled();
  });

  it("fails cleanly when Stripe is off", async () => {
    enabled = false;
    expect(
      await startTapPayment(staffWith(request), "booking", "b-1"),
    ).toMatchObject({ ok: false, code: "setup" });
  });
});
