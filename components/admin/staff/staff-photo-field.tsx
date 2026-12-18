"use client";

import { TrashIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useAdmin } from "../admin-store";
import { StaffAvatar } from "../staff-avatar";
import type { StaffMember } from "@/lib/admin/types";
import { resizeImage } from "@/lib/image-resize";
import { Button } from "@/components/ui/button";

/** Profile photo of a staff member; upload and removal save immediately. */
/** `own` is the signed-in person editing their own photo (a Pirtininkas), which uses the narrow own-photo actions. */
export function StaffPhotoField({ member, own = false }: { member: StaffMember; own?: boolean }) {
  const { uploadStaffPhoto, removeStaffPhoto, uploadOwnPhoto, removeOwnPhoto } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  /** The action reports its own errors; this catches a request that never got an answer. */
  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    try {
      await task();
    } catch {
      toast.error("Nepavyko išsaugoti nuotraukos. Bandykite dar kartą.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    await run(async () => {
      const form = new FormData();
      form.append("file", await resizeImage(file, 800));
      await (own ? uploadOwnPhoto(form) : uploadStaffPhoto(member.userId, form));
    });
    if (input.current) input.current.value = "";
  }

  const remove = () => run(() => (own ? removeOwnPhoto() : removeStaffPhoto(member.userId)));

  return (
    <div className="flex flex-wrap items-center gap-3">
      <StaffAvatar name={member.name} photoUrl={member.photoUrl} className="size-20" />
      <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={() => input.current?.click()}>
        <UploadSimpleIcon size={18} /> {busy ? "Saugoma…" : member.photoUrl ? "Keisti nuotrauką" : "Įkelti nuotrauką"}
      </Button>
      {member.photoUrl ? (
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Pašalinti nuotrauką" disabled={busy} onClick={remove}>
          <TrashIcon size={18} />
        </Button>
      ) : null}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => upload(e.target.files?.[0])} />
    </div>
  );
}
