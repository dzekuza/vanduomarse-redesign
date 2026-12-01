import { StarIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

/** A read-only 1-5 star rating with a text alternative ("4 iš 5"). */
export function StarsDisplay({ rating, className }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} iš 5`} className={cn("inline-flex text-rust", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} aria-hidden weight={n <= Math.round(rating) ? "fill" : "regular"} className="size-5" />
      ))}
    </span>
  );
}
