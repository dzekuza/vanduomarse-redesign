/** Holds the owner's own session while they look at the dashboard as someone else (ADR-0193). httpOnly, set and read on the server only. */
export const IMPERSONATOR_COOKIE = "vm-impersonator";

/** The owner can stay in another account for this long before the cookie is dropped. */
export const IMPERSONATION_MAX_AGE_SECONDS = 4 * 60 * 60;

export interface SavedSession {
  accessToken: string;
  refreshToken: string;
}

export function parseSavedSession(raw: string | undefined): SavedSession | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const { a, r } = v as { a?: unknown; r?: unknown };
    return typeof a === "string" && typeof r === "string" && a && r ? { accessToken: a, refreshToken: r } : null;
  } catch {
    return null;
  }
}

export const serializeSavedSession = (s: SavedSession) => JSON.stringify({ a: s.accessToken, r: s.refreshToken });
