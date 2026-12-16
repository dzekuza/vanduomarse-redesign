import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: unknown[][] = [];

const builder: Record<string, unknown> = {
  update: (...args: unknown[]) => (calls.push(["update", ...args]), builder),
  delete: () => (calls.push(["delete"]), builder),
  eq: (...args: unknown[]) => (calls.push(["eq", ...args]), builder),
  is: (...args: unknown[]) => (calls.push(["is", ...args]), builder),
  then: (resolve: (v: unknown) => void) => resolve({ error: null }),
};

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/action-helpers", () => ({
  staffClient: vi.fn(async () => ({ ok: true, supabase: { from: () => builder } })),
  done: (data: unknown) => ({ data }),
  fail: (message: string, code?: string) => ({ error: { message, code } }),
  dbError: () => ({ error: { message: "db" } }),
}));

import { deleteDiscountCode } from "@/app/admin/discount-actions";

const ID = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  calls.length = 0;
});

describe("deleteDiscountCode", () => {
  it("hides the code and switches it off instead of deleting the row, so used codes can be removed too", async () => {
    expect(await deleteDiscountCode(ID)).toEqual({ data: null });
    expect(calls).toEqual([
      ["update", { active: false, deleted_at: expect.any(String) }],
      ["eq", "id", ID],
      ["is", "deleted_at", null],
    ]);
  });

  it("rejects a malformed id without writing", async () => {
    expect(await deleteDiscountCode("nope")).toEqual({ error: { message: "Netinkamos reikšmės.", code: "invalid" } });
    expect(calls).toEqual([]);
  });
});
