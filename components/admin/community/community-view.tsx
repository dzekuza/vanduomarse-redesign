"use client";

import { useAdmin } from "../admin-store";
import { AdminPage } from "../admin-page";
import { CommunityPhotoCard } from "./community-photo-card";
import type { CommunityPhoto } from "@/lib/community-wall";

function PhotoGroup({ title, photos, empty }: { title: string; photos: CommunityPhoto[]; empty: string }) {
  return (
    <section className="space-y-3">
      <h2 className="text-item font-bold">{title} ({photos.length})</h2>
      {photos.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {photos.map((photo) => <li key={photo.id}><CommunityPhotoCard photo={photo} /></li>)}
        </ul>
      ) : <p className="text-sm text-muted-foreground">{empty}</p>}
    </section>
  );
}

/** `/admin/bendruomene`: photos members posted to the community wall, the waiting ones first. */
export function CommunityView() {
  const { communityPhotos } = useAdmin();
  return (
    <AdminPage title="Bendruomenė" description="Narių nuotraukos puslapyje „Bendruomenės įspūdžiai“. Lankytojai mato tik patvirtintas. Atmesta ar pašalinta nuotrauka ištrinama, jos vieta sienoje atsilaisvina.">
      <PhotoGroup title="Laukia patvirtinimo" photos={communityPhotos.filter((p) => !p.approved)} empty="Naujų nuotraukų nėra." />
      <PhotoGroup title="Rodomos svetainėje" photos={communityPhotos.filter((p) => p.approved)} empty="Patvirtintų nuotraukų dar nėra." />
    </AdminPage>
  );
}
