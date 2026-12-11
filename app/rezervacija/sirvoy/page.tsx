import type { Metadata } from "next";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { SirvoyWidget } from "@/components/booking/sirvoy-widget";

/** Public id, part of every page that embeds the engine. */
const SIRVOY_FORM_ID = "988844e5a21c2744";

export const metadata: Metadata = {
  title: "Namelių rezervacija (Sirvoy peržiūra)",
  robots: { index: false, follow: false },
};

/** Unlinked preview of Sirvoy's booking engine for the cabins; the live flow stays on /rezervacija. */
export default function SirvoyPreviewPage() {
  return (
    <BookingPage>
      <div className="theme-reservation">
        <div className="space-y-8 px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
          <BookingHeader crumb="Rezervacija" title={["Nameliai"]} />
          <SirvoyWidget formId={SIRVOY_FORM_ID} />
        </div>
      </div>
    </BookingPage>
  );
}
