import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RANGE_OPTIONS, type RangeDays } from "@/lib/analytics/range";

/** 7 / 28 / 90 days as plain links: the page is server-rendered, the choice lives in `?dienos=`. */
export function RangeNav({ active }: { active: RangeDays }) {
  return (
    <nav aria-label="Laikotarpis" className="flex gap-2">
      {RANGE_OPTIONS.map((days) => (
        <Button key={days} asChild variant={days === active ? "default" : "outline"} className="min-h-11 px-4">
          <Link href={`/admin/analitika?dienos=${days}`} aria-current={days === active ? "page" : undefined} scroll={false}>
            {days} d.
          </Link>
        </Button>
      ))}
    </nav>
  );
}
