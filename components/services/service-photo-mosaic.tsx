"use client";

import { DotsNineIcon, XIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { useRef, useState } from "react";
import type { ServicePhoto } from "@/components/landing/content";
import { ServiceGallery } from "@/components/landing/service-gallery";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const VISIBLE_PHOTOS = 6;
/** One large photo and four small ones. */
const BENTO_PHOTOS = 5;

export function ServicePhotoMosaic({ photos, label, variant = "grid" }: {
  photos: ServicePhoto[];
  label: string;
  /** "bento": the page-top collage with a "show all" button; on phones only its first photo shows. */
  variant?: "grid" | "bento";
}) {
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const bento = variant === "bento";
  const tiles = photos.slice(0, !bento ? VISIBLE_PHOTOS : photos.length < BENTO_PHOTOS ? 1 : BENTO_PHOTOS);
  const openAt = (button: HTMLButtonElement, index: number) => {
    trigger.current = button;
    setOpenedAt(index);
  };

  return (
    <Dialog open={openedAt !== null} onOpenChange={(open) => { if (!open) setOpenedAt(null); }}>
      <div className={cn(bento ? "relative grid gap-2 md:h-96 md:grid-cols-4 md:grid-rows-2 lg:h-120" : "grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4")}>
        {tiles.map(({ src, alt }, index) => {
          const showAll = !bento && index === VISIBLE_PHOTOS - 1 && photos.length > VISIBLE_PHOTOS;
          const lead = bento && index === 0;
          const wide = tiles.length <= 2 || (tiles.length !== 4 && (index === 2 || index === 3 || (tiles.length === 5 && index === 4)));
          return (
            <button
              key={src}
              type="button"
              aria-haspopup="dialog"
              aria-label={showAll ? `Žiūrėti visas nuotraukas (${photos.length})` : `Atidaryti nuotrauką. ${alt}`}
              onClick={(event) => openAt(event.currentTarget, showAll ? 0 : index)}
              className={cn("group relative min-w-0 overflow-hidden bg-dust-soft", !bento && "h-32 sm:h-44 lg:h-52", !bento && wide && "lg:col-span-2", !bento && tiles.length === 1 && "col-span-full lg:col-span-full", bento && (lead ? "h-64 sm:h-80 md:col-span-2 md:row-span-2 md:h-auto" : "hidden md:block"), bento && tiles.length === 1 && "md:col-span-4")}
            >
              <Image src={src} alt={alt} fill loading={lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : "auto"} sizes={bento ? (lead ? "(min-width: 768px) 50vw, 100vw" : "25vw") : wide ? "(min-width: 1024px) 34vw, 50vw" : "(min-width: 1024px) 17vw, 50vw"} className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
              {showAll ? (
                <span className="absolute inset-0 grid place-items-center bg-ink/65 p-3 text-center text-xs font-bold text-dust sm:text-sm">
                  Žiūrėti visas nuotraukas ({photos.length})
                </span>
              ) : null}
            </button>
          );
        })}
        {bento && photos.length > 1 ? (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={(event) => openAt(event.currentTarget, 0)}
            className="absolute right-3 bottom-3 flex min-h-11 items-center gap-2 border border-ink bg-foam px-4 text-xs font-bold hover:bg-muted"
          >
            <DotsNineIcon size={18} weight="bold" aria-hidden />
            Rodyti visas nuotraukas ({photos.length})
          </button>
        ) : null}
      </div>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-dvh gap-3 overflow-y-auto rounded-none bg-popover p-3 text-ink sm:max-w-3xl sm:p-5"
        overlayClassName="bg-ink/75"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <DialogTitle>{label}</DialogTitle>
          <DialogClose type="button" aria-label="Uždaryti galeriją" className="grid size-11 shrink-0 place-items-center border border-line hover:border-ink">
            <XIcon size={20} aria-hidden />
          </DialogClose>
        </div>
        {openedAt !== null ? <ServiceGallery photos={photos} variant="lightbox" label={label} initialIndex={openedAt} /> : null}
      </DialogContent>
    </Dialog>
  );
}
