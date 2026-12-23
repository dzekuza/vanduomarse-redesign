import type { CommunityPhoto, WallSpot } from "@/lib/community-wall";
import { cn } from "@/lib/utils";
import { spotClass, spotKey } from "./wall-classes";
import { WallTile } from "./wall-tile";

interface WallCanvasProps {
  wall: number;
  photos: readonly CommunityPhoto[];
  /** Spots of other members' photos that wait for approval. */
  held: readonly WallSpot[];
  onOpen: (photo: CommunityPhoto) => void;
  /** The spot picker, drawn over the photos while a member places one. */
  children?: React.ReactNode;
}

/**
 * One wall: a 120 x 64 canvas as wide as the screen. On narrow screens it keeps a readable 960 px and is
 * panned sideways inside its own frame, so the page itself never overflows.
 */
export function WallCanvas({ wall, photos, held, onOpen, children }: WallCanvasProps) {
  return (
    <section aria-label={`${wall} nuotraukų siena`} tabIndex={0} className="w-full overflow-x-auto border-y border-line scrollbar-ink focus-visible:outline-2 focus-visible:outline-ring">
      <div className="grid aspect-15/8 w-full min-w-240 grid-cols-120 grid-rows-64 bg-dust-soft bg-wall-cells">
        {held.map((spot) => (
          <div key={spotKey(spot)} aria-hidden className={cn("border border-line bg-ink/10", spotClass(spot))} />
        ))}
        {photos.map((photo) => (
          <WallTile key={photo.id} photo={photo} onOpen={onOpen} />
        ))}
        {children}
      </div>
    </section>
  );
}
