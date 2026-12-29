import { House, User } from "lucide-react";
import { cn } from "@/lib/utils";

export function AvailabilityCount({ free, capacity, showDot, binary = false, onInk = false, words = false, unit = "person", srLabel = "Laisvų vietų", unlimited = false, left = false }: {
  free: number;
  /** No seat limit (a free-registration session): "Neribota" (with `words`: the person icon and "∞") in the open colour, whatever `free` says. */
  unlimited?: boolean;
  capacity?: number;
  /** A person icon with the free places ("👤 10"), or "Pilna": no fraction to misread (sauna session days). */
  words?: boolean;
  /** "Liko 12" in words with no icon, or "Pilna" at zero: a calendar cell's seats under the start time (owner, 2026-12-29). */
  left?: boolean;
  /** With `words`: a person (sauna places) or a house (free cabins and pitches). */
  unit?: "person" | "house";
  /** Screen-reader lead before the count. */
  srLabel?: string;
  showDot?: boolean;
  binary?: boolean;
  onInk?: boolean;
}) {
  // Keep the status color when a SelectItem applies its focus color to descendants.
  const [dot, text] = unlimited ? ["bg-availability-open", onInk ? "text-availability-open-on-ink!" : "text-availability-open!"]
    : free === 0 ? ["bg-rust", onInk ? "text-rust!" : "text-rust-ink!"]
    : !binary && free <= 2 ? ["bg-signal", onInk ? "text-signal!" : "text-availability-low-ink!"]
    : ["bg-availability-open", onInk ? "text-availability-open-on-ink!" : "text-availability-open!"];

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 font-bold tabular-nums">
      {showDot ? <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full ring-1 ring-current/20", dot)} /> : null}
      {unlimited && words ? (
        // The calendar cell is narrow at 375 px: the person icon with "∞" fits where "Neribota" would not.
        <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap", text)}>
          <User aria-hidden strokeWidth={3} className="size-3 shrink-0" />
          <span className="sr-only">Vietos neribotos</span><span aria-hidden>∞</span>
        </span>
      ) : unlimited ? (
        <span className={cn("whitespace-nowrap", text)}><span className="sr-only">Vietos: </span>Neribota</span>
      ) : left && free > 0 ? (
        <span className={cn("whitespace-nowrap", text)}><span className="sr-only">Laisvų vietų: </span>Liko {free}</span>
      ) : words && free > 0 ? (
        <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap", text)}>
          {/* Lucide's person, since its line can be thicker than Phosphor's boldest (owner). */}
          {unit === "house" ? <House aria-hidden strokeWidth={3} className="size-3 shrink-0" /> : <User aria-hidden strokeWidth={3} className="size-3 shrink-0" />}
          <span className="sr-only">{srLabel}: </span>{free}
        </span>
      ) : (
        <span className={cn("whitespace-nowrap", text)}>{words || left ? "Pilna" : capacity ? `${free}/${capacity}` : free}</span>
      )}
    </span>
  );
}

/** Fill widths in tenths, spelled out so Tailwind generates them. */
const FILL = ["w-0", "w-1/10", "w-2/10", "w-3/10", "w-4/10", "w-5/10", "w-6/10", "w-7/10", "w-8/10", "w-9/10", "w-full"] as const;

/**
 * A thin (2 px) green bar under a seat count (orange with 1–2 places left): how much of the session is still free (full = all seats free, empty = none). It
 * shows at a glance what "10/20" means. Rounded to tenths, never empty while a seat is free.
 */
export function SeatsMeter({ free, capacity, onInk = false, className }: { free: number; capacity: number; onInk?: boolean; className?: string }) {
  const tenths = capacity > 0 ? Math.min(10, Math.max(free > 0 ? 1 : 0, Math.round((free / capacity) * 10))) : 0;
  return (
    <span aria-hidden className={cn("block h-0.5 w-full overflow-hidden", onInk ? "bg-dust/25" : "bg-line", className)}>
      <span className={cn("block h-full origin-left motion-safe:animate-meter-fill", free <= 2 ? "bg-signal" : onInk ? "bg-availability-open-on-ink" : "bg-availability-open", FILL[tenths])} />
    </span>
  );
}
