import { Flame } from "lucide-react";

/**
 * The fire mark of the wood-fired sauna (Lucide's flame, which reads as fire better than Phosphor's). `weight` matches
 * the line of the Phosphor icons next to it: regular 1.5, bold 2.25 at 24 px. Server-safe.
 */
export function FlameIcon({ size = 18, weight = "regular", className }: { size?: number; weight?: "regular" | "bold"; className?: string }) {
  return <Flame size={size} strokeWidth={weight === "bold" ? 2.25 : 1.5} aria-hidden className={className} />;
}
