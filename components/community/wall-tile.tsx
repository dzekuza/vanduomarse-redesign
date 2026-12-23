import { ClockIcon } from "@phosphor-icons/react";
import Image from "next/image";
import type { CommunityPhoto } from "@/lib/community-wall";
import { cn } from "@/lib/utils";
import { spotClass, spotImageSizes } from "./wall-classes";

interface WallTileProps {
  photo: CommunityPhoto;
  onOpen: (photo: CommunityPhoto) => void;
}

export const photoAlt = ({ author, caption }: Pick<CommunityPhoto, "author" | "caption">) => (caption ? `${caption} (${author})` : `${author} nuotrauka iš Marso`);

/** One photo on the wall; opens it larger. A member's own waiting photo is dimmed and marked. */
export function WallTile({ photo, onOpen }: WallTileProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(photo)}
      className={cn("group relative overflow-hidden bg-dust-soft focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", spotClass(photo))}
    >
      <Image
        src={photo.src}
        alt={photoAlt(photo)}
        fill
        sizes={spotImageSizes(photo.w)}
        className={cn("object-cover duration-300 ease-out-strong motion-safe:transition-transform motion-safe:group-hover:scale-105", !photo.approved && "opacity-50")}
      />
      {photo.approved ? null : (
        <span className="absolute bottom-1 left-1 bg-ink p-1 text-foam">
          <ClockIcon aria-hidden className="size-4" />
          <span className="sr-only">Laukia patvirtinimo</span>
        </span>
      )}
    </button>
  );
}
