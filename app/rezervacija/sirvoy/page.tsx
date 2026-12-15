import type { Metadata } from "next";
import { SirvoyWidget } from "@/components/booking/sirvoy-widget";
import { ServicePage } from "@/components/services/service-page";
import { getCabinPageData } from "@/lib/data/public";
import { SIRVOY_FORM_ID } from "@/lib/sirvoy";

export const metadata: Metadata = {
  title: "Namelių rezervacija (Sirvoy peržiūra)",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

/** Unlinked preview: the /nakvyne page with Sirvoy's booking engine in the panel. The live flow stays on /rezervacija. */
export default async function SirvoyPreviewPage() {
  const cabin = await getCabinPageData({ now: new Date() });

  return (
    <ServicePage
      slug="nakvyne"
      stayTypes={cabin.stayTypes}
      // Our availability calendar reads our own bookings, not Sirvoy's engine, so it is left out here.
      schedule={false}
      booking={() => (
        <div className="p-3 sm:p-4 lg:overflow-y-auto">
          <h2 id="service-booking-title" tabIndex={-1} data-booking-focus className="mb-3 px-1 text-tile font-bold outline-none">Rezervuoti</h2>
          <SirvoyWidget formId={SIRVOY_FORM_ID} />
        </div>
      )}
    />
  );
}
