"use client";

import Image from "next/image";
import { useState } from "react";
import { useAdmin } from "@/components/admin/admin-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PHOTO_SIZES, type CommunityPhoto } from "@/lib/community-wall";

/** One member photo: the whole picture (not the wall crop), who and what, approve or remove. Removing asks once more. */
export function CommunityPhotoCard({ photo }: { photo: CommunityPhoto }) {
  const { approveCommunityPhoto, deleteCommunityPhoto } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const size = PHOTO_SIZES.find((s) => s.w === photo.w && s.h === photo.h);

  async function run(action: (id: string) => Promise<unknown>) {
    setBusy(true);
    try {
      await action(photo.id);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <Card className="h-full gap-0 py-0">
      <div className="relative aspect-square bg-muted">
        <Image src={photo.src} alt={photo.caption || `${photo.author} nuotrauka`} fill sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 100vw" className="object-contain" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">{photo.author}</p>
          <Badge variant={photo.approved ? "default" : "secondary"}>{photo.approved ? "Rodoma" : "Laukia"}</Badge>
        </div>
        {photo.caption ? <p className="text-sm">{photo.caption}</p> : null}
        <p className="text-xs text-muted-foreground">
          {photo.createdAt.slice(0, 10)} · {photo.wall} siena{size ? ` · ${size.label.toLowerCase()}` : ""}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 p-4 pt-0">
        {photo.approved ? null : <Button className="flex-1" disabled={busy} onClick={() => void run(approveCommunityPhoto)}>Patvirtinti</Button>}
        <Button variant="destructive" className="flex-1" disabled={busy} onClick={() => (confirming ? void run(deleteCommunityPhoto) : setConfirming(true))}>
          {confirming ? "Tikrai pašalinti?" : photo.approved ? "Pašalinti" : "Atmesti"}
        </Button>
      </div>
    </Card>
  );
}
