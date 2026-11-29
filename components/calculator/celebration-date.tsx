"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";

interface CelebrationDateRequest {
  /** yyyy-mm-dd */
  date: string;
  /** Changes on every request, so picking the same day twice still counts. */
  nonce: number;
}

const CelebrationDateContext = createContext<{ request: CelebrationDateRequest | null; requestDate: (date: string) => void }>({
  request: null,
  requestDate: () => {},
});

/**
 * Hands a day picked in the /sventes calendar to the celebration calculator in the page's panel (ADR-0147: the calendar acts
 * where the visitor is). Without the provider the calendar and the calculator simply work on their own.
 */
export function CelebrationDateProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<CelebrationDateRequest | null>(null);
  const value = useMemo(() => ({
    request,
    requestDate: (date: string) => setRequest((current) => ({ date, nonce: (current?.nonce ?? 0) + 1 })),
  }), [request]);
  return <CelebrationDateContext value={value}>{children}</CelebrationDateContext>;
}

export function useCelebrationDate() {
  return use(CelebrationDateContext);
}
