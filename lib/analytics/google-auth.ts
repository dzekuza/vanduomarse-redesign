import "server-only";
import { createSign } from "node:crypto";

/**
 * Service-account access to Google's read-only reporting APIs (Analytics Data, Search Console).
 * No SDK: a signed JWT is exchanged for a short-lived token with `fetch`, the same way the other
 * integrations in `lib/` talk to their APIs. The service account's e-mail has to be added as a viewer
 * in Google Analytics and as a user in Search Console; nothing here can write to either.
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

export interface GoogleCredentials {
  email: string;
  privateKey: string;
}

/** Env values may arrive wrapped in quotes and with `\n` written out; normalise both. */
const cleanKey = (raw: string) => raw.trim().replace(/^"|"$/g, "").replace(/\\n/g, "\n");

const configuredKey = () => cleanKey(process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "");

export function googleCredentials(): GoogleCredentials | null {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = configuredKey();
  if (!email || !privateKey) return null;
  return { email, privateKey };
}

/** Names of the shared Google env vars that are not set, for the setup hint. */
export const missingGoogleEnv = (): string[] => [
  ...(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() ? [] : ["GOOGLE_SERVICE_ACCOUNT_EMAIL"]),
  ...(configuredKey() ? [] : ["GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"]),
];

const base64Url = (value: string) => Buffer.from(value).toString("base64url");

let cached: { token: string; expiresAt: number } | null = null;

export async function googleAccessToken(credentials: GoogleCredentials): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(JSON.stringify({ iss: credentials.email, scope: SCOPES.join(" "), aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  let signature: string;
  try {
    signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(credentials.privateKey).toString("base64url");
  } catch {
    throw new GoogleApiError(0, "Google privatus raktas neteisingas");
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${signature}` }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new GoogleApiError(res.status, "Nepavyko prisijungti prie Google paskyros");
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new GoogleApiError(res.status, "Google negrąžino prieigos rakto");
  cached = { token: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return cached.token;
}
