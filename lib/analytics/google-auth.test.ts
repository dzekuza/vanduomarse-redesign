import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { googleCredentials, missingGoogleEnv } = await import("./google-auth");

const NAMES = ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET", "GOOGLE_OAUTH_REFRESH_TOKEN", "GOOGLE_SERVICE_ACCOUNT_EMAIL", "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"];

afterEach(() => {
  for (const name of NAMES) vi.stubEnv(name, "");
});

describe("googleCredentials", () => {
  it("is null with nothing set and lists the service account pair as missing", () => {
    expect(googleCredentials()).toBeNull();
    expect(missingGoogleEnv()).toEqual(["GOOGLE_SERVICE_ACCOUNT_EMAIL", "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"]);
  });

  it("treats a blank or quote-only private key as not set", () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "a@b.iam.gserviceaccount.com");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY", '""');
    expect(googleCredentials()).toBeNull();
    expect(missingGoogleEnv()).toEqual(["GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"]);
  });

  it("restores escaped newlines in a service account key", () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "a@b.iam.gserviceaccount.com");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY", '"line1\\nline2"');
    expect(googleCredentials()).toMatchObject({ kind: "service-account", privateKey: "line1\nline2" });
  });

  it("prefers OAuth when all three OAuth values are set", () => {
    vi.stubEnv("GOOGLE_OAUTH_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_OAUTH_CLIENT_SECRET", "secret");
    vi.stubEnv("GOOGLE_OAUTH_REFRESH_TOKEN", "refresh");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "a@b.iam.gserviceaccount.com");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY", "key");
    expect(googleCredentials()).toEqual({ kind: "oauth", clientId: "id", clientSecret: "secret", refreshToken: "refresh" });
  });

  it("names the OAuth values still missing once that route is started", () => {
    vi.stubEnv("GOOGLE_OAUTH_CLIENT_ID", "id");
    expect(missingGoogleEnv()).toEqual(["GOOGLE_OAUTH_CLIENT_SECRET", "GOOGLE_OAUTH_REFRESH_TOKEN"]);
  });
});
