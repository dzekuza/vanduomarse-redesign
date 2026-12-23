import type { Metadata } from "next";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { CommunityWall } from "@/components/community/community-wall";
import { JsonLd } from "@/components/json-ld";
import { COMMUNITY_PATH } from "@/lib/community-wall";
import { getCommunityWall } from "@/lib/data/community";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/structured-data";

export const revalidate = 300;

const TITLE = "Bendruomenės įspūdžiai";

/** An empty wall is thin content, so the page stays out of search until the first approved photo. */
export async function generateMetadata(): Promise<Metadata> {
  const { photos } = await getCommunityWall();
  return {
    ...pageMetadata({ title: TITLE, description: "Vanduo Marse lankytojų nuotraukų siena: vandenlentės, pirtis, poilsis ir šventės Kauno rajone. Įkelk ir savo akimirką.", path: COMMUNITY_PATH }),
    ...(photos.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Photos members posted, on walls of 120 x 64 cells across the whole screen (ADR-0205). */
export default async function CommunityPage() {
  const { photos, held } = await getCommunityWall();
  return (
    <BookingPage>
      <JsonLd data={breadcrumbSchema({ name: TITLE, path: COMMUNITY_PATH })} />
      <div className="theme-reservation">
        <CommunityWall photos={photos} held={held}>
          <BookingHeader crumb={TITLE} title={["Bendruomenės", "įspūdžiai"]} intro="Akimirkos iš Marso, kurias įkėlėte jūs. Pasirink savo nuotraukos dydį ir vietą sienoje." />
        </CommunityWall>
      </div>
    </BookingPage>
  );
}
