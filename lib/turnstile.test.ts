import { afterEach, describe, expect, it, vi } from "vitest";
import { captchaPassed } from "./turnstile";

vi.mock("server-only", () => ({}));

function configure() {
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
}

function answer(body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body)));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("captchaPassed", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("is off until both keys are set", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const fetchMock = answer({ success: false });
    expect(await captchaPassed(undefined, "1.2.3.4")).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses a missing or oversized token without asking Cloudflare", async () => {
    configure();
    const fetchMock = answer({ success: true });
    expect(await captchaPassed(undefined, "1.2.3.4")).toBe(false);
    expect(await captchaPassed("x".repeat(2049), "1.2.3.4")).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the secret, the token and the visitor's IP", async () => {
    configure();
    const fetchMock = answer({ success: true });
    expect(await captchaPassed("token", "1.2.3.4")).toBe(true);
    const body = fetchMock.mock.calls[0][1].body as URLSearchParams;
    expect(Object.fromEntries(body)).toEqual({ secret: "secret", response: "token", remoteip: "1.2.3.4" });
  });

  it("refuses when Cloudflare says no or cannot be reached", async () => {
    configure();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    answer({ success: false, "error-codes": ["invalid-input-response"] });
    expect(await captchaPassed("token", "unknown")).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await captchaPassed("token", "unknown")).toBe(false);
  });
});
