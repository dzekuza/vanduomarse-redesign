"use client";

import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { useInstructor } from "../instruktorius/use-instructor";
import { usePirtininkas } from "../sauna/use-pirtininkas";
import { OwnProfileForm } from "./own-profile-form";
import { OwnLessonStats } from "./own-lesson-stats";
import { OwnReviewsCard } from "./own-reviews-card";
import { OwnSessionStats } from "./own-session-stats";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** "Mano profilis": the signed-in person edits their own profile, sees their account data, session numbers and reviews (ADR-0190). */
export function OwnProfileView() {
  const { me, staff, saunaMasters, roles } = useAdmin();
  const { masterId } = usePirtininkas();
  const { instructorId } = useInstructor();
  const hasSauna = me.isOwner || me.permissions.includes("pirtis");
  const member = staff.find((m) => m.userId === me.userId);
  const master = saunaMasters.find((m) => m.id === masterId);
  const needsRecord = !master && (roles.find((r) => r.id === me.roleId)?.isSaunaMaster ?? false);

  if (!member) {
    return (
      <AdminPage title="Mano profilis">
        <p className="text-sm text-muted-foreground">Jūsų darbuotojo profilio rasti nepavyko. Atnaujinkite puslapį arba kreipkitės į savininką.</p>
      </AdminPage>
    );
  }

  return (
    <AdminPage title="Mano profilis" description={hasSauna ? "Jūsų duomenys, nuotrauka ir aprašymas, seansų suvestinė ir klientų atsiliepimai apie jūsų seansus." : "Jūsų duomenys, nuotrauka ir aprašymas, treniruočių suvestinė ir klientų atsiliepimai apie jūsų treniruotes."}>
      {needsRecord ? (
        <p className="max-w-2xl border border-dashed p-4 text-sm text-muted-foreground">
          Pirtininko profilis dar nesukurtas: paprašykite savininko jį susieti su jūsų paskyra (Darbuotojai). Kol to nėra, negalite kurti seansų ir nematysite atsiliepimų.
        </p>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-3 xl:items-start">
        <div className="min-w-0 xl:col-span-2">
          <OwnProfileForm member={member} master={master} hasSauna={hasSauna} />
        </div>
        <div className="grid min-w-0 gap-6 md:grid-cols-2 md:items-start xl:grid-cols-1">
          <Card>
            <CardHeader>
              <CardTitle>Paskyra</CardTitle>
              <CardDescription>Prisijungimo duomenis keičia savininkas.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="wrap-anywhere">
                <span className="text-muted-foreground">El. paštas:</span> {member.email}
              </p>
              <p>
                <span className="text-muted-foreground">Rolė:</span> {me.roleName}
              </p>
            </CardContent>
          </Card>
          {master ? <OwnSessionStats masterId={master.id} /> : null}
          {instructorId ? <OwnLessonStats instructorId={instructorId} /> : null}
        </div>
      </div>
      {master || instructorId ? <OwnReviewsCard noun={hasSauna ? "seansus" : "treniruotes"} /> : null}
    </AdminPage>
  );
}
