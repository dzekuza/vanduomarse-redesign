import "server-only";
import { GoogleApiError, REQUEST_TIMEOUT_MS, googleAccessToken, googleCredentials } from "./google-auth";

/** Reports change slowly and each page view makes several calls: keep answers for 15 minutes. */
const REVALIDATE_SECONDS = 900;

/** POST a JSON body to a Google reporting API as the service account and return the JSON answer. */
export async function googlePost<T>(url: string, body: unknown): Promise<T> {
  const credentials = googleCredentials();
  if (!credentials) throw new GoogleApiError(0, "Google paskyra nesukonfigūruota");
  const token = await googleAccessToken(credentials);
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new GoogleApiError(res.status, `Google API ${res.status}`);
  return (await res.json()) as T;
}

/** A short Lithuanian reason for the dashboard; details stay in the server log. */
export function describeGoogleError(error: unknown, accessHint: string): string {
  if (error instanceof GoogleApiError) {
    console.error("[analytics]", error.status, error.message);
    if (error.status === 403) return `Paslauga neturi prieigos. ${accessHint}`;
    if (error.status === 404) return "Nerastas nurodytas šaltinis. Patikrinkite aplinkos kintamąjį.";
    if (error.status === 400) return "Google atmetė užklausą. Patikrinkite aplinkos kintamąjį.";
    return error.message;
  }
  console.error("[analytics]", error);
  return "Nepavyko gauti duomenų iš Google.";
}
