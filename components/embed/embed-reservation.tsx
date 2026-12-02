import { Suspense } from "react";
import { ReservationFlow } from "@/components/reservation/reservation-flow";
import { Skeleton } from "@/components/ui/skeleton";
import { getCustomer } from "@/lib/customer";
import {
  getCabinPageData,
  getQuadPageData,
  getSaunaPageData,
} from "@/lib/data/public";
import { RESERVATION_DAYS } from "@/lib/reservation";

type Activity = "pirtis" | "nakvyne" | "keturraciai";

interface EmbedReservationProps {
  activity: Activity;
  /** `?skirtukas=renginiai`: open the sauna on its shared sessions, as on /pirtis. */
  initialSaunaMode?: "session" | "private";
  /** `?pirtis=<id>` preselects a sauna. */
  initialSaunaVenue?: string;
}

/**
 * The same booking form as the service page, without site chrome, for the WordPress widgets (ADR-0014).
 * Online payment is off: Stripe Checkout refuses to load inside a frame, so the widget files requests
 * and staff confirm them, as the old embed forms did.
 */
export function EmbedReservation(props: EmbedReservationProps) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-none" />}>
      <EmbedReservationContent {...props} />
    </Suspense>
  );
}

async function EmbedReservationContent({
  activity,
  initialSaunaMode,
  initialSaunaVenue,
}: EmbedReservationProps) {
  const availabilityWindow = { days: RESERVATION_DAYS, now: new Date() };
  const [sauna, cabin, quads, customer] = await Promise.all([
    getSaunaPageData(availabilityWindow),
    getCabinPageData(availabilityWindow),
    getQuadPageData(availabilityWindow),
    getCustomer(),
  ]);
  return (
    <ReservationFlow
      activity={activity}
      header={null}
      data={{ sauna, cabin, quads }}
      initialSaunaMode={initialSaunaMode}
      initialSaunaVenue={initialSaunaVenue}
      payments={false}
      initialCustomer={customer}
    />
  );
}
