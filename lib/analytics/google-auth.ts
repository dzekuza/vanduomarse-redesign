import "server-only";
import { createSign } from "node:crypto";

/**
 * Access to Google's read-only reporting APIs (Analytics Data, Search Console). No SDK: a token is fetched with
 * `fetch`, the same way the other integrations in `lib/` talk to their APIs. Two ways in: an owner's OAuth refresh
 * token, or a service account (a signed JWT) whose e-mail was added as a viewer in Analytics and a user in Search
 * Console. Both only read; nothing here can write to either product.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
/** A stalled connection ends in this source's error block instead of holding the whole page. */
export const REQUEST_TIMEOUT_MS = 10_000;
const SCOPES = ["https://www.googleapis.com/auth/analytics.readonly", "https://www.googleapis.com/auth/webmasters.readonly"];

export class GoogleApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "GoogleApiError";
  }
}

export type GoogleCredentials =
  | { kind: "oauth"; clientId: string; clientSecret: string; refreshToken: string }
  | { kind: "service-account"; email: string; privateKey: string };

/** Env values may arrive wrapped in quotes and with `\n` written out; normalise both. */
const cleanKey = (raw: string) => raw.trim().replace(/^"|"$/g, "").replace(/\\n/g, "\n");
const env = (name: string) => process.env[name]?.trim().replace(/^"|"$/g, "") ?? "";
const configuredKey = () => cleanKey(process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "");

const OAUTH_ENV = ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET", "GOOGLE_OAUTH_REFRESH_TOKEN"] as const;

/**
 * Either a signed-in owner (OAuth refresh token, used when Google refuses to add a service account as a user in
 * Analytics or Search Console) or a service account. OAuth wins when both are set.
 */
export function googleCredentials(): GoogleCredentials | null {
  const [clientId, clientSecret, refreshToken] = OAUTH_ENV.map(env);
  if (clientId && clientSecret && refreshToken) return { kind: "oauth", clientId, clientSecret, refreshToken };
  const email = env("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  const privateKey = configuredKey();
  if (email && privateKey) return { kind: "service-account", email, privateKey };
  return null;
}

/** Names of the Google env vars still to set, for the setup hint: the OAuth trio if it was started, else the service account pair. */
export const missingGoogleEnv = (): string[] => {
  if (OAUTH_ENV.some((name) => env(name))) return OAUTH_ENV.filter((name) => !env(name));
  return [
    ...(env("GOOGLE_SERVICE_ACCOUNT_EMAIL") ? [] : ["GOOGLE_SERVICE_ACCOUNT_EMAIL"]),
    ...(configuredKey() ? [] : ["GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"]),
  ];
};

const base64Url = (value: string) => Buffer.from(value).toString("base64url");

let cached: { token: string; expiresAt: number } | null = null;

async function requestToken(body: URLSearchParams): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new GoogleApiError(res.status, "Nepavyko prisijungti prie Google paskyros");
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new GoogleApiError(res.status, "Google negrąžino prieigos rakto");
  cached = { token: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return cached.token;
}

export async function googleAccessToken(credentials: GoogleCredentials): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  if (credentials.kind === "oauth") {
    return requestToken(
      new URLSearchParams({ grant_type: "refresh_token", client_id: credentials.clientId, client_secret: credentials.clientSecret, refresh_token: credentials.refreshToken }),
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(JSON.stringify({ iss: credentials.email, scope: SCOPES.join(" "), aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  let signature: string;
  try {
    signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(credentials.privateKey).toString("base64url");
  } catch {
    throw new GoogleApiError(0, "Google privatus raktas neteisingas");
  }
  return requestToken(new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${signature}` }));
}
