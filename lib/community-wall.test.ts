import { describe, expect, it } from "vitest";
import { freeSpots, openWalls, PHOTO_SIZES, spotAt, WALL_COLS, WALL_ROWS, WALL_STEP, type WallSpot } from "./community-wall";

const spot = (col: number, row: number, w: number, h: number, wall = 1): WallSpot => ({ wall, col, row, w, h });

describe("community wall", () => {
  it("keeps every size on the 8-cell step, inside the canvas", () => {
    for (const { w, h } of PHOTO_SIZES) {
      expect([w % WALL_STEP, h % WALL_STEP]).toEqual([0, 0]);
      expect(freeSpots([], 1, { w, h }).every((s) => s.col + w <= WALL_COLS && s.row + h <= WALL_ROWS)).toBe(true);
    }
    expect(freeSpots([], 1, { w: 8, h: 8 })).toHaveLength(15 * 8);
  });

  it("offers no spot that touches a taken one, but only on the same wall", () => {
    const taken = [spot(8, 8, 16, 16)];
    const free = freeSpots(taken, 1, { w: 16, h: 8 });
    expect(free).not.toContainEqual(spot(0, 8, 16, 8));
    expect(free).toContainEqual(spot(0, 0, 16, 8));
    expect(free).toContainEqual(spot(24, 8, 16, 8));
    expect(freeSpots(taken, 2, { w: 16, h: 8 })).toContainEqual(spot(0, 8, 16, 8, 2));
  });

  it("slides a photo back from the edge or a neighbour", () => {
    const free = freeSpots([spot(48, 0, 8, 8)], 1, { w: 24, h: 16 });
    expect(spotAt(free, 112, 56)).toEqual(spot(96, 48, 24, 16));
    expect(spotAt(free, 40, 0)).toEqual(spot(24, 0, 24, 16));
    expect(spotAt(free, 48, 0)).toBeNull();
  });

  it("opens the next wall at three quarters", () => {
    expect(openWalls([])).toEqual([1]);
    const rows = (n: number) => Array.from({ length: n }, (_, i) => spot(0, i * 8, 120, 8));
    expect(openWalls(rows(5))).toEqual([1]);
    expect(openWalls(rows(6))).toEqual([1, 2]);
    expect(openWalls([spot(0, 0, 8, 8, 2)])).toEqual([1, 2]);
  });
});
