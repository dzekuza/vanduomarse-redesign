"use client";

import { createContext, use } from "react";

/** A day picked in the page's private-hire calendar, handed to the booking form (which reopens on it). */
export interface ScheduleRequest {
  day: string;
  /** The sauna to open on, when only one is free that day. */
  venueId?: string;
  /** Changes on every pick, so picking the same day again still reopens the form. */
  nonce: number;
}

export const ScheduleRequestContext = createContext<{ request: ScheduleRequest | null; requestDay: (day: string, venueId?: string) => void }>({
  request: null,
  requestDay: () => {},
});

/** Lets the schedule hand a picked private-hire day to the booking form. */
export function useScheduleRequest() {
  return use(ScheduleRequestContext);
}
