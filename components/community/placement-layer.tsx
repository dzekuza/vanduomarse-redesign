"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { freeSpots, spotAt, WALL_COLS, WALL_ROWS, WALL_STEP, type WallSpot } from "@/lib/community-wall";
import { cn } from "@/lib/utils";
import { spotClass, spotKey } from "./wall-classes";

interface PlacementLayerProps {
  wall: number;
  taken: readonly WallSpot[];
  size: { w: number; h: number };
  previewUrl: string;
  chosen: WallSpot | null;
  onChoose: (spot: WallSpot) => void;
}

const SQUARES = Array.from({ length: (WALL_COLS / WALL_STEP) * (WALL_ROWS / WALL_STEP) }, (_, i) => ({
  col: (i % (WALL_COLS / WALL_STEP)) * WALL_STEP,
  row: Math.floor(i / (WALL_COLS / WALL_STEP)) * WALL_STEP,
}));

/** Squares over the wall while a member picks a spot: pointing at one previews the photo there, a tap chooses it. */
export function PlacementLayer({ wall, taken, size, previewUrl, chosen, onChoose }: PlacementLayerProps) {
  const [hovered, setHovered] = useState<WallSpot | null>(null);
  const free = useMemo(() => freeSpots(taken, wall, size), [taken, wall, size]);
  const shown = hovered ?? (chosen?.wall === wall ? chosen : null);

  return (
    <>
      {SQUARES.map(({ col, row }) => {
        const spot = spotAt(free, col, row);
        return spot ? (
          <button
            key={spotKey({ wall, col, row })}
            type="button"
            aria-label={`Vieta: ${row / WALL_STEP + 1} eilė, ${col / WALL_STEP + 1} stulpelis`}
            aria-pressed={chosen !== null && spotKey(chosen) === spotKey(spot)}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(spot); }}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(spot)}
            onBlur={() => setHovered(null)}
            onClick={() => { setHovered(null); onChoose(spot); }}
            className={cn("z-20 border border-dashed border-ink/25 bg-foam/40 focus-visible:outline-2 focus-visible:outline-ring", spotClass({ col, row, w: WALL_STEP, h: WALL_STEP }))}
          />
        ) : null;
      })}
      {shown ? (
        <div className={cn("pointer-events-none relative z-30 overflow-hidden ring-4 ring-rust", spotClass(shown), hovered && "opacity-80")}>
          <Image src={previewUrl} alt="" fill unoptimized className="object-cover" />
        </div>
      ) : null}
    </>
  );
}
