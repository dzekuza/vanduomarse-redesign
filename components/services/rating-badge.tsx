import { StarIcon } from "@phosphor-icons/react/dist/ssr";
import { averageLabel, reviewCountLabel, type PublicReviews } from "@/lib/review-public";

/** The page's rating above its heading, linking to the reviews; says so plainly while there are none. */
export function RatingBadge({ data }: { data: PublicReviews | null }) {
  return (
    <a href="#atsiliepimai" className="inline-flex min-h-11 w-fit items-center gap-2 border border-line px-3 text-xs hover:border-ink">
      <StarIcon size={18} weight={data ? "fill" : "regular"} aria-hidden />
      {data ? <span><span className="font-bold">{averageLabel(data.average)}</span> · {reviewCountLabel(data.total)}</span> : "Atsiliepimų dar nėra"}
    </a>
  );
}
