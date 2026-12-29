"use client";

import { createContext, use } from "react";

/**
 * A private-hire start handed to the booking form, which reopens on it: a day picked in the page's calendar, or a sauna
 * picked on its card ("Rezervuoti …"). The pinned booking bar on a phone also hands over a session start (`mode`).
 */
export interface ScheduleRequest {
  /** yyyy-mm-dd; none when only the sauna was picked. */
  day?: string;
  /** The sauna to open on, when only one is free that day. */
  venueId?: string;
  /** The sauna type to open on; private hire when left out. */
  mode?: "session" | "private";
  /** Changes on every pick, so picking the same day again still reopens the form. */
  nonce: number;
}

export const ScheduleRequestContext = createContext<{ request: ScheduleRequest | null; requestDay: (day: string, venueId?: string) => void; requestVenue: (venueId?: string) => void; requestMode: (mode: "session" | "private") => void }>({
  request: null,
  requestDay: () => {},
  requestVenue: () => {},
  requestMode: () => {},
});

/**
 * Brings the booking panel (`#rezervuoti`) into view, reliably on every tap, unlike a repeated `#rezervuoti` link. Its
 * `scroll-mt` keeps it clear of the fixed header. It always shows something: on desktop the sticky panel is usually already
 * on screen, so the panel also gets a brief coral outline and keyboard focus moves into it (its `[data-booking-focus]`
 * heading, or the panel itself).
 */
export function scrollToBooking() {
  // Waits for the booking form to reopen on the pick (a scroll in the same frame as that re-render gets cut short). No
  // explicit behavior: the page's CSS `scroll-behavior` animates it, and turns it off for reduced motion.
  window.setTimeout(() => {
    const panel = document.getElementById("rezervuoti");
    if (!panel) return;
    panel.scrollIntoView({ block: "start" });
    (panel.querySelector<HTMLElement>("[data-booking-focus]") ?? panel).focus({ preventScroll: true });
    panel.dataset.flash = "true";
    window.setTimeout(() => { delete panel.dataset.flash; }, 1500);
  }, 50);
}

/** Lets the schedule hand a picked private-hire day to the booking form. */
export function useScheduleRequest() {
  return use(ScheduleRequestContext);
}
