import { ArrowRightIcon, StarIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { PersonPhoto } from "@/components/person-photo";
import { averageLabel, reviewCountLabel } from "@/lib/review-public";

interface SaunaHostProps {
  name: string;
  photoUrl?: string;
  bio?: string;
  /** The pirtininkas' own page, when they have a profile. */
  href?: string;
  /** A short card: square photo beside the name and rating, two lines of the description, then their page (session popup, owner). */
  compact?: boolean;
  rating?: { average: number; total: number };
}

/** The pirtininkas of a session: photo beside the name (a link to their page), the description underneath. */
export function SaunaHost({ name, photoUrl, bio, href, compact = false, rating }: SaunaHostProps) {
  if (compact) {
    return (
      <div className="min-w-0 space-y-2">
        {/* A square photo as tall as the name and the reviews together (owner). */}
        <div className="flex min-w-0 items-center gap-3">
          {photoUrl ? <PersonPhoto url={photoUrl} className="size-10 shrink-0" /> : null}
          <div className="min-w-0">
            <p className="text-sm leading-tight font-bold wrap-anywhere">{name}</p>
            {rating ? (
              <p className="flex items-center gap-1 text-xs">
                <StarIcon size={14} weight="fill" aria-hidden className="text-rust" />
                <span className="sr-only">Įvertinimas </span>
                <strong>{averageLabel(rating.average)}</strong>
                <span className="text-copy">· {reviewCountLabel(rating.total)}</span>
              </p>
            ) : (
              <p className="text-xs text-copy">Atsiliepimų dar nėra</p>
            )}
          </div>
        </div>
        {bio ? <p className="line-clamp-2 text-xs leading-relaxed text-copy">{bio}</p> : null}
        {href ? (
          <Link href={href} className="-mb-2 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold underline underline-offset-4 hover:text-rust">
            Peržiūrėti profilį <ArrowRightIcon size={14} aria-hidden />
          </Link>
        ) : null}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        {photoUrl ? <PersonPhoto url={photoUrl} className="size-14 rounded-full" /> : null}
        <div className="min-w-0 space-y-1">
          <p className="text-micro uppercase text-copy">Pirtininkas</p>
          {href ? (
            <Link href={href} className="-my-3 flex min-h-11 w-fit items-center text-sm font-bold underline underline-offset-4 wrap-anywhere hover:text-rust">{name}</Link>
          ) : (
            <p className="text-sm font-bold wrap-anywhere">{name}</p>
          )}
        </div>
      </div>
      {bio ? <p className="text-xs leading-relaxed whitespace-pre-line text-copy">{bio}</p> : null}
    </div>
  );
}
