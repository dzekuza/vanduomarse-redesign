"use client";

import Image from "next/image";
import { useState } from "react";
import { removeMyCommunityPhoto } from "@/app/actions/community";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CommunityPhoto } from "@/lib/community-wall";
import { photoAlt } from "./wall-tile";

interface PhotoViewerProps {
  photo: CommunityPhoto;
  own: boolean;
  onClose: () => void;
  onRemoved: () => void;
}

/** The whole photo with its name and caption; a member can remove their own here. */
export function PhotoViewer({ photo, own, onClose, onRemoved }: PhotoViewerProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!confirming) return setConfirming(true);
    setBusy(true);
    setError(null);
    try {
      const result = await removeMyCommunityPhoto(photo.id);
      if ("error" in result) return setError(result.error.message);
      onRemoved();
    } catch {
      setError("Nepavyko pašalinti. Patikrink ryšį ir bandyk dar kartą.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{photo.author}</DialogTitle>
          <DialogDescription>{photo.approved ? photo.caption || "Bendruomenės įspūdžiai" : "Laukia patvirtinimo. Kol kas šią nuotrauką matai tik tu."}</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-4/3 bg-muted">
          <Image src={photo.src} alt={photoAlt(photo)} fill sizes="(min-width: 768px) 48rem, 100vw" className="object-contain" />
        </div>
        {error ? <p role="alert" className="text-xs text-rust-ink">{error}</p> : null}
        {own ? (
          <Button variant="destructive" disabled={busy} onClick={() => void remove()} className="justify-self-start">
            {busy ? "Šalinama..." : confirming ? "Tikrai pašalinti?" : "Pašalinti nuotrauką"}
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
