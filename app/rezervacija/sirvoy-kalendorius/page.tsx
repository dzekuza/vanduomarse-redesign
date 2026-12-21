import type { Metadata } from "next";
import { SirvoyCalendarPanel } from "@/components/booking/sirvoy-calendar-panel";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ServicePage } from "@/components/services/service-page";
import { getCabinPageData } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Namelių rezervacija (Sirvoy peržiūra su kalendoriumi)",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

/** Unlinked preview, second variant: our availability calendar in the panel, Sirvoy's form in a full-screen dialog. */
export default async function SirvoyCalendarPreviewPage() {
  const cabin = await getCabinPageData({ now: new Date() });

  return (
    <div className="rounded-preview contents">
      <SmoothScroll />
      <ServicePage
        slug="nakvyne"
        stayTypes={cabin.stayTypes}
        schedule={false}
        white
        booking={() => <SirvoyCalendarPanel data={cabin} />}
      />
    </div>
  );
}
