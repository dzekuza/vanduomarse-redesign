/** Holds the owner's own session while they look at the dashboard as someone else (ADR-0193). httpOnly, set and read on the server only. */
export const IMPERSONATOR_COOKIE = "vm-impersonator";

/** The owner can stay in another account for this long before the cookie is dropped. */
export const IMPERSONATION_MAX_AGE_SECONDS = 60 * 60;

export interface SavedSession {
  accessToken: string;
  refreshToken: string;
  /** The staff member being viewed: "back" is allowed only while the browser is still signed in as this person. */
  targetId: string;
}

export function parseSavedSession(raw: string | undefined): SavedSession | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const { a, r, t } = v as { a?: unknown; r?: unknown; t?: unknown };
    return typeof a === "string" && typeof r === "string" && typeof t === "string" && a && r && t ? { accessToken: a, refreshToken: r, targetId: t } : null;
  } catch {
    return null;
  }
}

export const serializeSavedSession = (s: SavedSession) => JSON.stringify({ a: s.accessToken, r: s.refreshToken, t: s.targetId });
