"use client";

import { useAdmin } from "../admin-store";
import { StarsDisplay } from "@/components/review/stars-display";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDay } from "@/lib/admin/format";

/** Answered reviews of the tickets sold for the signed-in pirtininkas's own sessions or instruktorius's own lessons, with the average (first names only). */
export function OwnReviewsCard({ noun = "seansus" }: { /** What the reviews are about, accusative plural: "seansus" or "treniruotes". */ noun?: string }) {
  const { ownReviews } = useAdmin();
  const average = ownReviews.length ? ownReviews.reduce((sum, r) => sum + r.rating, 0) / ownReviews.length : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mano atsiliepimai</CardTitle>
        <CardDescription>
          {average === null ? `Atsiliepimų apie jūsų ${noun} dar nėra.` : <>{ownReviews.length} atsiliepimai · vidurkis <strong className="text-foreground">{average.toFixed(1).replace(".", ",")}</strong> / 5</>}
        </CardDescription>
      </CardHeader>
      {ownReviews.length ? (
        <CardContent>
          <ul className="divide-y">
            {ownReviews.map((r) => (
              <li key={r.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold">{r.customer}</p>
                  <StarsDisplay rating={r.rating} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {r.sessionTitle} · {formatDay(r.visitDate)}
                </p>
                {r.comment ? <p className="whitespace-pre-line">{r.comment}</p> : null}
              </li>
            ))}
          </ul>
        </CardContent>
      ) : null}
    </Card>
  );
}
