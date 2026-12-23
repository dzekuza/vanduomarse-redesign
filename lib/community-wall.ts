import { z } from "zod";

/**
 * Rules of the community photo wall (/bendruomenes-ispudziai, ADR-0205). A wall is a canvas of 120 x 64 cells;
 * photos have fixed sizes and start on every 8th cell, so they always pack without unusable gaps. The database
 * enforces the same numbers (`community_photos`, `place_community_photo`): change both together.
 */

export const WALL_COLS = 120;
export const WALL_ROWS = 64;
export const WALL_STEP = 8;
/** Photos one member may have on the wall, waiting ones included. */
export const MAX_PHOTOS_PER_MEMBER = 3;
/** The next wall opens when the last one is this full. */
const NEXT_WALL_AT = 0.75;

export const COMMUNITY_BUCKET = "community-photos";
export const COMMUNITY_PATH = "/bendruomenes-ispudziai";

export const PHOTO_SIZES = [
  { id: "mazas", label: "Mažas", w: 8, h: 8 },
  { id: "gulscias", label: "Gulsčias", w: 16, h: 8 },
  { id: "stacias", label: "Stačias", w: 8, h: 16 },
  { id: "vidutinis", label: "Vidutinis", w: 16, h: 16 },
  { id: "didelis", label: "Didelis", w: 24, h: 16 },
] as const;

export type PhotoSizeId = (typeof PHOTO_SIZES)[number]["id"];
export const PHOTO_SIZE_IDS = PHOTO_SIZES.map((s) => s.id) as [PhotoSizeId, ...PhotoSizeId[]];
export const photoSize = (id: PhotoSizeId) => PHOTO_SIZES.find((s) => s.id === id)!;

/** A rectangle of cells on one wall; `col` and `row` count from 0. */
export interface WallSpot {
  wall: number;
  col: number;
  row: number;
  w: number;
  h: number;
}

export interface CommunityPhoto extends WallSpot {
  id: string;
  author: string;
  caption: string;
  src: string;
  approved: boolean;
  /** ISO timestamp */
  createdAt: string;
}

/** The readable columns: `user_id` is closed, so `select("*")` would be refused. */
export const COMMUNITY_PHOTO_COLUMNS = "id, author_name, caption, wall, grid_col, grid_row, grid_w, grid_h, image_path, approved_at, created_at";

interface SpotRow {
  wall: number;
  grid_col: number;
  grid_row: number;
  grid_w: number;
  grid_h: number;
}

interface PhotoRow extends SpotRow {
  id: string;
  author_name: string;
  caption: string;
  image_path: string;
  approved_at: string | null;
  created_at: string;
}

export const toWallSpot = (r: SpotRow): WallSpot => ({ wall: r.wall, col: r.grid_col, row: r.grid_row, w: r.grid_w, h: r.grid_h });

export const toCommunityPhoto = (r: PhotoRow, supabaseUrl: string): CommunityPhoto => ({
  ...toWallSpot(r),
  id: r.id,
  author: r.author_name,
  caption: r.caption,
  src: `${supabaseUrl}/storage/v1/object/public/${COMMUNITY_BUCKET}/${r.image_path}`,
  approved: r.approved_at !== null,
  createdAt: r.created_at,
});

const overlaps = (a: WallSpot, b: WallSpot) => a.wall === b.wall && a.col < b.col + b.w && b.col < a.col + a.w && a.row < b.row + b.h && b.row < a.row + a.h;

/** Wall numbers to show: every wall in use, plus an empty one once the last is nearly full. */
export function openWalls(spots: readonly WallSpot[]): number[] {
  const last = Math.max(1, ...spots.map((s) => s.wall));
  const filled = spots.filter((s) => s.wall === last).reduce((sum, s) => sum + s.w * s.h, 0);
  const count = filled >= WALL_COLS * WALL_ROWS * NEXT_WALL_AT ? last + 1 : last;
  return Array.from({ length: count }, (_, i) => i + 1);
}

/** Every free place on a wall where a photo of this size fits, row by row. */
export function freeSpots(taken: readonly WallSpot[], wall: number, { w, h }: { w: number; h: number }): WallSpot[] {
  const free: WallSpot[] = [];
  for (let row = 0; row + h <= WALL_ROWS; row += WALL_STEP) {
    for (let col = 0; col + w <= WALL_COLS; col += WALL_STEP) {
      const spot = { wall, col, row, w, h };
      if (!taken.some((t) => overlaps(spot, t))) free.push(spot);
    }
  }
  return free;
}

/**
 * The place for a photo when the visitor points at one 8 x 8 square: the free spot covering it whose top-left corner
 * is nearest to it, so squares at the edges and beside other photos work too. Null when nothing fits there.
 */
export function spotAt(free: readonly WallSpot[], col: number, row: number): WallSpot | null {
  const covering = free.filter((s) => col >= s.col && col < s.col + s.w && row >= s.row && row < s.row + s.h);
  return covering.reduce<WallSpot | null>((best, s) => (!best || col - s.col + row - s.row < col - best.col + row - best.row ? s : best), null);
}

export const photoDetailsSchema = z.object({
  author: z.string().trim().min(1, "Įrašyk vardą").max(40, "Vardas per ilgas (iki 40 ženklų)"),
  caption: z.string().trim().max(140, "Aprašymas per ilgas (iki 140 ženklų)"),
  size: z.enum(PHOTO_SIZE_IDS),
  consent: z.literal(true, { error: "Be šio patvirtinimo nuotraukos paskelbti negalime" }),
});

export type PhotoDetails = z.infer<typeof photoDetailsSchema>;

const cell = z.coerce.number().int().min(0).multipleOf(WALL_STEP);

/** What the browser sends with the file. */
export const placePhotoSchema = photoDetailsSchema.omit({ consent: true }).extend({ wall: z.coerce.number().int().min(1).max(1000), col: cell, row: cell });
