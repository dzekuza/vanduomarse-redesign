import { WALL_STEP, type PhotoSizeId, type WallSpot } from "@/lib/community-wall";
import { cn } from "@/lib/utils";

/** Grid placement as literal class names (Tailwind must see them whole). Index = cell / 8. */
const COL_START = [
  "col-start-1", "col-start-9", "col-start-17", "col-start-25", "col-start-33", "col-start-41", "col-start-49", "col-start-57",
  "col-start-65", "col-start-73", "col-start-81", "col-start-89", "col-start-97", "col-start-105", "col-start-113",
];
const ROW_START = ["row-start-1", "row-start-9", "row-start-17", "row-start-25", "row-start-33", "row-start-41", "row-start-49", "row-start-57"];
const COL_SPAN: Record<number, string> = { 8: "col-span-8", 16: "col-span-16", 24: "col-span-24" };
const ROW_SPAN: Record<number, string> = { 8: "row-span-8", 16: "row-span-16" };

/** `next/image` sizes by photo width: the canvas is as wide as the screen, but never under 960 px. */
const IMAGE_SIZES: Record<number, string> = {
  8: "(min-width: 960px) 7vw, 64px",
  16: "(min-width: 960px) 14vw, 128px",
  24: "(min-width: 960px) 20vw, 192px",
};

/** The size picker's little shapes, in the same proportions as on the wall. */
export const SIZE_SHAPE: Record<PhotoSizeId, string> = { mazas: "h-3 w-3", gulscias: "h-3 w-6", stacias: "h-6 w-3", vidutinis: "size-6", didelis: "h-6 w-9" };

export const spotClass = ({ col, row, w, h }: Pick<WallSpot, "col" | "row" | "w" | "h">) => cn(COL_START[col / WALL_STEP], ROW_START[row / WALL_STEP], COL_SPAN[w], ROW_SPAN[h]);

export const spotImageSizes = (w: number) => IMAGE_SIZES[w];

export const spotKey = ({ wall, col, row }: Pick<WallSpot, "wall" | "col" | "row">) => `${wall}-${col}-${row}`;
