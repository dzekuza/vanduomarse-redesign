"use client";

import { Cta } from "@/components/cta";
import { scrollToBooking, useScheduleRequest } from "./schedule-request";

/**
 * "Rezervuoti …" on a /pirtis card: opens the booking form on private hire with that sauna already chosen (none for the
 * shared spaces) and scrolls to it. A button, not a `#rezervuoti` link: a repeated hash link does nothing and on phones
 * landed mid-panel.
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
