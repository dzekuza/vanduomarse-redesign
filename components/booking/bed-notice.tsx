import { BED_NOTICE } from "@/lib/cabin";
import { cn } from "@/lib/utils";

/**
 * The cabin bed rule, shown wherever a visitor picks a cabin: double beds only, never two single ones. A plain note (10 px grey
 * text, only "Svarbu:" in bold, no icon, no frame) like the sauna's cancellation terms, so it never reads as one of the choice tiles.
 */
export function BedNotice({ className }: { className?: string }) {
  return (
    <aside aria-label="Svarbu apie lovas" className={cn("text-copy", className)}>
      {/* The size sits on the text: `cn` would drop a custom size next to the colour `text-copy`. */}
      <p className="text-fine">
        <strong className="font-bold text-ink">{BED_NOTICE.lead}</strong> {BED_NOTICE.detail}
      </p>
    </aside>
  );
}
