import { StarIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { PersonPhoto } from "@/components/person-photo";
import { averageLabel, reviewCountLabel, type PublicReviews } from "@/lib/review-public";
import { saunaMasterHref, type SaunaMaster } from "@/lib/sauna-masters";

interface SaunaMasterCardProps {
  master: SaunaMaster;
  /** Approved reviews of this pirtininkas' sessions, or null while there are none. */
  reviews: PublicReviews | null;
}

/** One pirtininkas on /pirtis: photo, name and rating, leading to their own page (ADR-0217). */
export function SaunaMasterCard({ master, reviews }: SaunaMasterCardProps) {
  const href = saunaMasterHref(master.name);
  return (
    <li className="flex min-w-0 flex-col gap-4 border border-line bg-card p-4 sm:p-5">
      <div className="flex items-center gap-4">
        {master.photoUrl ? <PersonPhoto url={master.photoUrl} alt={master.name} className="size-20" /> : <span aria-hidden className="flex size-20 shrink-0 items-center justify-center bg-muted font-display text-heading">{master.name.charAt(0)}</span>}
        <div className="min-w-0 space-y-1.5">
          <h3 className="text-item font-bold wrap-anywhere">
            <Link href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{master.name}</Link>
          </h3>
          {reviews ? (
            /* One star and the numbers on one line (owner). */
            <p className="flex items-center gap-1 text-xs whitespace-nowrap">
              <StarIcon size={16} weight="fill" aria-hidden className="shrink-0 text-rust" />
              <span><span className="sr-only">Įvertinimas </span><strong>{averageLabel(reviews.average)}</strong> · {reviewCountLabel(reviews.total)}</span>
            </p>
          ) : (
            <p className="text-xs text-copy">Atsiliepimų dar nėra</p>
          )}
        </div>
      </div>
      {master.description ? <p className="line-clamp-3 text-sm leading-relaxed text-copy">{master.description}</p> : null}
      <Link href={href} aria-label={`Rodyti daugiau apie: ${master.name}`} className="mt-auto inline-flex min-h-11 w-fit items-center border border-ink px-4 text-xs font-bold hover:bg-ink hover:text-dust">
        Rodyti daugiau
      </Link>
    </li>
  );
}
