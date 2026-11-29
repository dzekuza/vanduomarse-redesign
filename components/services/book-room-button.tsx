"use client";

import { Cta } from "@/components/cta";
import { scrollToBooking, useScheduleRequest } from "./schedule-request";

/**
 * A button that brings the page's booking panel into view: "Rezervuoti …" on a /pirtis card (which also opens the form on
 * private hire with that sauna chosen) and the Tvarkaraštis "Rinktis datą" / "Susisiekti dėl datos". A button, not a
 * `#rezervuoti` link: a repeated hash link does nothing and on phones landed mid-panel.
 */
export function BookRoomButton({ venueId, children }: { venueId?: string; children: string }) {
  const { requestVenue } = useScheduleRequest();
  return (
    <Cta
      tone="dark"
      small
      onClick={() => {
        if (venueId) requestVenue(venueId);
        scrollToBooking();
      }}
    >
      {children}
    </Cta>
  );
}
