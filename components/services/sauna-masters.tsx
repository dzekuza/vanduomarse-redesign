import { getMasterReviews } from "@/lib/data/public-reviews";
import type { SaunaMaster } from "@/lib/sauna-masters";
import { SaunaMasterCard } from "./sauna-master-card";

/** "Pirtininkai" on /pirtis, after the gallery: each listed pirtininkas with photo, name, rating and their own reviews (ADR-0195). */
export async function SaunaMasters({ masters }: { masters: readonly SaunaMaster[] }) {
  const reviews = await getMasterReviews();
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {masters.map((master) => (
        <SaunaMasterCard key={master.id} master={master} reviews={reviews[master.id] ?? null} />
      ))}
    </ul>
  );
}
