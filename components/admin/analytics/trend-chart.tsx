import { parseDay } from "@/lib/admin/format";
import { formatCount } from "@/lib/analytics/format";
import type { SeriesPoint } from "@/lib/analytics/types";
import { longDateLabel } from "@/lib/sauna";

const WIDTH = 100;
const HEIGHT = 32;

const dayLabel = (key: string) => longDateLabel(parseDay(key));

interface TrendChartProps {
  points: readonly SeriesPoint[];
  /** What the line counts, for the screen-reader summary ("Sesijos"). */
  label: string;
}

/** Daily line with a soft fill, drawn as an SVG that stretches to its card. Shows nothing but a note when empty. */
export function TrendChart({ points, label }: TrendChartProps) {
  if (points.length === 0) return <p className="border border-dashed p-6 text-sm text-muted-foreground">Šiam laikotarpiui duomenų nėra.</p>;

  const max = Math.max(...points.map((p) => p.value));
  // Scale for drawing only: an all-zero series sits on the baseline while the text still reports a peak of 0.
  const scale = Math.max(max, 1);
  const total = points.reduce((sum, p) => sum + p.value, 0);
  const coords = points.map((p, i) => ({
    x: points.length > 1 ? (i / (points.length - 1)) * WIDTH : WIDTH / 2,
    y: HEIGHT - (p.value / scale) * (HEIGHT - 2) - 1,
  }));
  // A single day has no span to draw: stretch it across the width so it stays visible.
  const drawn = coords.length === 1 ? [{ x: 0, y: coords[0].y }, { x: WIDTH, y: coords[0].y }] : coords;
  const line = drawn.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(2)} ${c.y.toFixed(2)}`).join(" ");
  const area = `${line} L${drawn[drawn.length - 1].x.toFixed(2)} ${HEIGHT} L${drawn[0].x.toFixed(2)} ${HEIGHT} Z`;
  const first = points[0];
  const last = points[points.length - 1];
  const summary = `${label}: iš viso ${formatCount(total)}, daugiausia per dieną ${formatCount(max)}, ${dayLabel(first.date)} - ${dayLabel(last.date)}`;

  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label={summary} className="h-32 w-full">
        <path d={area} className="fill-rust/15" />
        <path d={line} className="fill-none stroke-rust" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span>{dayLabel(first.date)}</span>
        <span>Daugiausia per dieną: {formatCount(max)}</span>
        <span>{dayLabel(last.date)}</span>
      </figcaption>
    </figure>
  );
}
