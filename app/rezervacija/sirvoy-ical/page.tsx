import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { ReservationFlow } from "@/components/reservation/reservation-flow";
import { Skeleton } from "@/components/ui/skeleton";
import { getCustomer } from "@/lib/customer";
import { getCabinPageData, getQuadPageData, getSaunaPageData } from "@/lib/data/public";
import { RESERVATION_DAYS } from "@/lib/reservation";
import { refreshSirvoyBlocks, type SirvoyRefresh } from "@/lib/sirvoy-refresh";
import { paymentsEnabled } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Namelių rezervacija (iCal peržiūra)",
  robots: { index: false, follow: false },
};

const clock = new Intl.DateTimeFormat("lt-LT", { timeZone: "Europe/Vilnius", hour: "2-digit", minute: "2-digit", second: "2-digit" });

function freshness(refresh: SirvoyRefresh | null): string {
  if (!refresh) return "Sirvoy užimtumo nuskaityti nepavyko, rodomi anksčiau išsaugoti duomenys.";
  return `Sirvoy užimtumas nuskaitytas ${clock.format(refresh.at)}: ${refresh.synced} iš ${refresh.synced + refresh.failed} kambarių.`;
}

/** Unlinked preview: our own cabin form, with Sirvoy's room calendars read just before it shows. Bookings here are real. */
export default function SirvoyIcalPreviewPage() {
  return (
    <BookingPage>
      <div className="theme-reservation">
        <Suspense fallback={<Skeleton className="m-gutter h-96 rounded-none" />}>
          <PreviewContent />
        </Suspense>
      </div>
    </BookingPage>
  );
}

async function PreviewContent() {
  // First, so the occupancy below already includes what Sirvoy reports now.
  const refresh = await refreshSirvoyBlocks();
  const availabilityWindow = { days: RESERVATION_DAYS, now: new Date() };
  const [sauna, cabin, quads, customer] = await Promise.all([
    getSaunaPageData(availabilityWindow),
    getCabinPageData(availabilityWindow),
    getQuadPageData(availabilityWindow),
    getCustomer(),
  ]);

  return (
    <div className="px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
      <ReservationFlow
        activity="nakvyne"
        wide
        header={<BookingHeader crumb="Rezervacija" title={["Nameliai"]} intro={["Peržiūra: rezervacija čia yra tikra.", freshness(refresh)]} />}
        data={{ sauna, cabin, quads }}
        payments={paymentsEnabled()}
        initialCustomer={customer}
      />
    </div>
  );
}
