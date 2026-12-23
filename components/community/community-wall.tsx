"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadMyWall, placeCommunityPhoto } from "@/app/actions/community";
import { Cta } from "@/components/cta";
import { MAX_PHOTOS_PER_MEMBER, openWalls, photoSize, type CommunityPhoto, type WallSpot } from "@/lib/community-wall";
import type { Customer } from "@/lib/customer-types";
import { PhotoComposer } from "./photo-composer";
import type { PhotoDraft } from "./photo-form";
import { PhotoViewer } from "./photo-viewer";
import { PlacementBar } from "./placement-bar";
import { PlacementLayer } from "./placement-layer";
import { spotKey } from "./wall-classes";
import { WallCanvas } from "./wall-canvas";

interface CommunityWallProps {
  /** The page header, beside the upload button. */
  children: React.ReactNode;
  photos: CommunityPhoto[];
  held: WallSpot[];
}

/** The walls and posting to them: details in a dialog, then a tap on a free spot, then it waits for staff. */
export function CommunityWall({ children, photos, held }: CommunityWallProps) {
  const router = useRouter();
  const wallsRef = useRef<HTMLDivElement>(null);
  const [me, setMe] = useState<{ customer: Customer | null; photos: CommunityPhoto[] }>({ customer: null, photos: [] });
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState<PhotoDraft | null>(null);
  const [chosen, setChosen] = useState<WallSpot | null>(null);
  const [opened, setOpened] = useState<CommunityPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [posted, setPosted] = useState(false);

  const reloadMine = useCallback(() => loadMyWall().then(setMe).catch(() => undefined), []);
  useEffect(() => { void reloadMine(); }, [reloadMine]);

  const shown = useMemo(() => {
    const mine = new Set(me.photos.map((p) => p.id));
    return [...photos.filter((p) => !mine.has(p.id)), ...me.photos];
  }, [photos, me.photos]);
  const othersHeld = useMemo(() => {
    const drawn = new Set(shown.map(spotKey));
    return held.filter((s) => !drawn.has(spotKey(s)));
  }, [held, shown]);
  const taken = useMemo(() => [...shown, ...othersHeld], [shown, othersHeld]);
  const size = useMemo(() => (draft ? photoSize(draft.size) : null), [draft]);

  function endPlacement() {
    if (draft) URL.revokeObjectURL(draft.previewUrl);
    setDraft(null);
    setChosen(null);
    setError(null);
  }

  async function publish() {
    if (!draft || !chosen) return;
    setBusy(true);
    setError(null);
    const form = new FormData();
    const { author, caption, size: sizeId } = draft;
    for (const [key, value] of Object.entries({ author, caption, size: sizeId, wall: chosen.wall, col: chosen.col, row: chosen.row })) form.set(key, String(value));
    form.set("file", draft.file);
    try {
      const result = await placeCommunityPhoto(form);
      if ("error" in result) {
        setError(result.error.message);
        if (result.error.code === "conflict") { setChosen(null); router.refresh(); }
        return;
      }
      await reloadMine();
      router.refresh();
      endPlacement();
      setPosted(true);
    } catch {
      setError("Nepavyko įkelti. Patikrink ryšį ir bandyk dar kartą.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-6 px-gutter pt-10 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">{children}</div>
        <div className="space-y-3 lg:text-right">
          <Cta tone="coral" type="button" disabled={draft !== null} onClick={() => { setPosted(false); setComposing(true); }}>Įkelti nuotrauką</Cta>
          <p role="status" className="text-xs text-copy">{posted ? "Nuotrauka įkelta. Visi ją matys, kai patvirtinsime." : null}</p>
        </div>
      </div>
      <div ref={wallsRef} className="scroll-mt-24 space-y-4 pb-16">
        {openWalls(taken).map((wall) => (
          <WallCanvas key={wall} wall={wall} photos={shown.filter((p) => p.wall === wall)} held={othersHeld.filter((s) => s.wall === wall)} onOpen={setOpened}>
            {draft && size ? <PlacementLayer wall={wall} taken={taken} size={size} previewUrl={draft.previewUrl} chosen={chosen} onChoose={setChosen} /> : null}
          </WallCanvas>
        ))}
      </div>
      {draft ? <PlacementBar chosen={chosen !== null} busy={busy} error={error} onConfirm={() => void publish()} onCancel={endPlacement} /> : null}
      {composing ? (
        <PhotoComposer
          customer={me.customer}
          full={me.photos.length >= MAX_PHOTOS_PER_MEMBER}
          onCustomer={() => void reloadMine()}
          onReady={(next) => { setDraft(next); setComposing(false); wallsRef.current?.scrollIntoView(); }}
          onClose={() => setComposing(false)}
        />
      ) : null}
      {opened ? (
        <PhotoViewer
          photo={opened}
          own={me.photos.some((p) => p.id === opened.id)}
          onClose={() => setOpened(null)}
          onRemoved={() => { setOpened(null); void reloadMine(); router.refresh(); }}
        />
      ) : null}
    </>
  );
}
