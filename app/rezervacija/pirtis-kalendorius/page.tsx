import type { Metadata } from "next";
import { BookingDateDropdownContext } from "@/components/reservation/booking-date-dropdown";
import { SaunaTypeCards } from "@/components/booking/sauna-type-cards";
import { SERVICE_GALLERY } from "@/components/landing/content";
import { activityPhotos } from "@/components/reservation/activity-photos";
import {
  LiveActivityProvider,
  LiveBooking,
} from "@/components/services/live-activity";
import { ServicePage } from "@/components/services/service-page";
import { SmoothScroll } from "@/components/smooth-scroll";
import {
  getCabinPageData,
  getQuadPageData,
  getSaunaPageData,
} from "@/lib/data/public";
import { RESERVATION_DAYS } from "@/lib/reservation";
import { paymentsEnabled } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Pirties rezervacija (baltas peržiūros puslapis)",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

/** Unlinked preview: the /pirtis page in the white layout of the Sirvoy calendar preview, with the live sauna booking panel; "Pirtys" is a photo card per sauna like the cabin types. */
export default async function SaunaPreviewPage() {
  const window = { days: RESERVATION_DAYS, now: new Date() };
  const [sauna, cabin, quads] = await Promise.all([
    getSaunaPageData(window),
    getCabinPageData(window),
    getQuadPageData(window),
  ]);
  const photos = Array.from(
    new Map(
      [
        ...SERVICE_GALLERY.sauna,
        ...activityPhotos("pirtis", { sauna, cabin, quads }),
      ].map((photo) => [photo.src, photo]),
    ).values(),
  );

  return (
    <div className="rounded-preview contents">
      <SmoothScroll />
      <LiveActivityProvider activity="pirtis" initial={{ sauna, cabin, quads }}>
        <ServicePage
          slug="pirtis"
          sauna={sauna}
          rooms={<SaunaTypeCards saunas={sauna.saunas} />}
          photos={photos}
          schedule={false}
          white
          booking={
            <BookingDateDropdownContext value>
              <LiveBooking activity="pirtis" payments={paymentsEnabled()} />
            </BookingDateDropdownContext>
          }
        />
      </LiveActivityProvider>
    </div>
  );
}
