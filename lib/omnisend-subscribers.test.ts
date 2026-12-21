import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { loadWebsiteSubscribers } = await import("@/lib/omnisend-subscribers");

const fetchMock = vi.fn();
const json = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body });

const contact = (id: string, at: string) => ({
  id,
  email: `${id}@example.lt`,
  createdAt: at,
  identifiers: [{ type: "email", id: `${id}@example.lt`, channels: { email: { status: "subscribed", statusChangedAt: at } } }],
  consents: [{ channel: "email", source: "form:f1", createdAt: at }],
});

/** Footer tag: two pages. Pop-up tag: one page, repeating "a". */
function respond(url: string, forms = json({ forms: [{ id: "f1", name: "Pirtis" }] })) {
  const { pathname, searchParams } = new URL(url);
  if (pathname.endsWith("/forms")) return forms;
  if (searchParams.get("tag") === "source: form") return json({ contacts: [contact("a", "2026-12-01T00:00:00Z")] });
  if (searchParams.get("after") === "p2") return json({ contacts: [contact("b", "2026-12-02T00:00:00Z")] });
  return json({ contacts: [contact("a", "2026-12-01T00:00:00Z")], paging: { hasMore: true, cursors: { after: "p2" } } });
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  process.env.OMNISEND_API_KEY = "test-key";
  fetchMock.mockReset().mockImplementation(async (url: string) => respond(url));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete process.env.OMNISEND_API_KEY;
});

describe("loadWebsiteSubscribers", () => {
  it("follows the cursor, lists a contact once and puts the newest first", async () => {
    const list = await loadWebsiteSubscribers();
    expect(list?.map((s) => s.id)).toEqual(["b", "a"]);
    expect(list?.[0].forms).toEqual(["Pirtis"]);
  });

  it("still lists them without the form names", async () => {
    fetchMock.mockImplementation(async (url: string) => respond(url, json({}, 403)));
    expect((await loadWebsiteSubscribers())?.map((s) => s.forms)).toEqual([[], []]);
  });

  it("is null when Omnisend refuses, and when there is more than it reads", async () => {
    fetchMock.mockResolvedValue(json({}, 500));
    expect(await loadWebsiteSubscribers()).toBeNull();
    fetchMock.mockImplementation(async () => json({ contacts: [], paging: { hasMore: true, cursors: { after: "next" } } }));
    expect(await loadWebsiteSubscribers()).toBeNull();
  });
});
