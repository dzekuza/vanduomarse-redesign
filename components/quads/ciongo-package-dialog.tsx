"use client";

import { InfoIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { DialogPhotoClose } from "@/components/reservation/dialog-photo-close";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { CiongoPackage, CiongoPriceSources } from "@/lib/ciongo-packages";
import { CiongoPackageCard } from "./ciongo-package-card";

/**
 * A package's details from the booking tile's info icon: the same card as in "Paketai" (`CiongoPackageCard`), so the popup
 * and the page show the same content in the same order. "Rinktis" picks the package and closes the popup.
 */
export function CiongoPackageDialog({ pkg, sources, onChoose, className }: {
  pkg: CiongoPackage;
  sources: CiongoPriceSources;
  onChoose: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" aria-label={`Daugiau apie: ${pkg.title}`} className={`flex size-11 items-center justify-center transition-opacity duration-150 hover:opacity-70 ${className ?? ""}`}>
          <InfoIcon size={18} aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="max-h-9/10 overflow-y-auto rounded-none border-line bg-popover p-0 text-ink sm:max-w-2xl">
        <div className="grid gap-4 bg-foam p-5">
          <CiongoPackageCard pkg={pkg} sources={sources} inDialog onChoose={() => { setOpen(false); onChoose(); }}>
            <DialogPhotoClose />
          </CiongoPackageCard>
        </div>
      </DialogContent>
    </Dialog>
  );
}
