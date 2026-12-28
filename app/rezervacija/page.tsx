import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingHeader } from "@/components/booking/booking-header";
import { TrackViewItem } from "@/components/analytics/track-view-item";
import { BookingPage } from "@/components/booking/booking-page";
import { ReservationFlow } from "@/components/reservation/reservation-flow";
import { Skeleton } from "@/components/ui/skeleton";
import { ACTIVITY_ORDER, RESERVATION_DAYS } from "@/lib/reservation";
import { getCabinPageData, getParkEvents, getQuadPageData, getSaunaPageData, getWakeOffers } from "@/lib/data/public";
import { getCustomer } from "@/lib/customer";
import { paymentsEnabled } from "@/lib/stripe";
import { parseSaunaMode } from "@/lib/reservation-links";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Rezervacija: pirtis, nakvynė ir keturračiai",
  description: "Pasirink dieną, laiką ir žmonių skaičių, tada pirtį, keturračius ir nakvynę Kauno rajone vienoje užklausoje. Patvirtinsime telefonu ar el. paštu.",
  path: "/rezervacija",
});

type SearchParams = Promise<{ veikla?: string; tipas?: string | string[]; seansas?: string | string[] }>;

const header = <BookingHeader crumb="Rezervacija" title={["Rezervacija"]} />;
/** The Suspense placeholder streams beside the real header, so it must not add a second `h1`. */
const fallbackHeader = <BookingHeader crumb="Rezervacija" title={["Rezervacija"]} placeholder />;

/** One request for the whole visit: day and group first, then any mix of sauna, stay and quads. */
export default function ReservationPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <BookingPage>
      <div className="theme-reservation">
        <TrackViewItem kind="reservation" itemName="Rezervacija" />
        <Suspense fallback={<ReservationFallback />}>
          <ReservationContent searchParams={searchParams} />
        </Suspense>
      </div>
    </BookingPage>
  );
}

/** Header and a placeholder while the availability queries run; same padding and grid as `ReservationFlow`, so nothing jumps when it arrives. */
function ReservationFallback() {
  return (
    <div className="px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
      <div className="grid gap-10 lg:grid-cols-3 lg:gap-12">
        <div className="min-w-0 space-y-8 lg:col-span-2">
          {fallbackHeader}
          <Skeleton className="h-96 w-full rounded-none" />
        </div>
        <Skeleton className="hidden h-96 rounded-none lg:block" />
      </div>
    </div>
  );
}

async function ReservationContent({ searchParams }: { searchParams: SearchParams }) {
  const { veikla, tipas, seansas } = await searchParams;
  const sessionId = Array.isArray(seansas) ? seansas[0] : seansas;
  const initialTab = sessionId ? "pirtis" : veikla === "wake" ? "wake" : ACTIVITY_ORDER.find((id) => id === veikla);
  const availabilityWindow = { days: RESERVATION_DAYS, now: new Date() };
  const [sauna, cabin, quads, customer, wakeOffers, parkEvents] = await Promise.all([
    // A link-only session (ADR-0152) is loaded only for the visitor whose link names it.
    getSaunaPageData(availabilityWindow, sessionId),
    getCabinPageData(availabilityWindow),
    getQuadPageData(availabilityWindow),
    getCustomer(),
    getWakeOffers(),
    getParkEvents(),
  ]);

  return (
    <ReservationFlow
      // A link from the header dropdown to another type arrives as a new URL: start the flow on it.
      key={`${initialTab ?? ""}:${tipas ?? ""}:${sessionId ?? ""}`}
      header={header}
      data={{ sauna, cabin, quads }}
      initialTab={initialTab}
      initialSaunaMode={parseSaunaMode(tipas)}
      wakeProducts={wakeOffers}
      wakeLessons={parkEvents.filter(({ category }) => category === "akademija")}
      initialDay={sauna.events.find((event) => event.key === sessionId)?.date}
      payments={paymentsEnabled()}
      initialCustomer={customer}
    />
  );
}
