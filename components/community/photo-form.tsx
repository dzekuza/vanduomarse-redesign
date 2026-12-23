"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { photoDetailsSchema, type PhotoDetails } from "@/lib/community-wall";
import { reencodePhoto } from "@/lib/image-resize";
import { SizePicker } from "./size-picker";

export interface PhotoDraft extends PhotoDetails {
  file: File;
  previewUrl: string;
}

const FieldError = ({ message }: { message?: string }) => (message ? <p role="alert" className="text-xs text-rust-ink">{message}</p> : null);

/** Photo, name, caption and size; continues to picking the spot. The photo is re-encoded here, which removes its location data. */
export function PhotoForm({ defaultName, onReady }: { defaultName: string; onReady: (draft: PhotoDraft) => void }) {
  const [picked, setPicked] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string>();
  const { register, control, handleSubmit, formState } = useForm<PhotoDetails>({
    resolver: zodResolver(photoDetailsSchema),
    defaultValues: { author: defaultName.trim().split(/\s+/)[0] ?? "", caption: "", size: "mazas" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(
    async (values) => {
      if (!picked) return setFileError("Pasirink nuotrauką");
      const file = await reencodePhoto(picked);
      if (!file) return setFileError("Šios nuotraukos atidaryti nepavyko. Pabandyk JPG arba PNG.");
      onReady({ ...values, file, previewUrl: URL.createObjectURL(file) });
    },
    () => { if (!picked) setFileError("Pasirink nuotrauką"); },
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="community-file">Nuotrauka</Label>
        <Input
          id="community-file"
          type="file"
          accept="image/*"
          aria-invalid={!!fileError}
          className="h-11 file:h-full"
          onChange={(e) => { setPicked(e.target.files?.[0] ?? null); setFileError(undefined); }}
        />
        <FieldError message={fileError} />
      </div>
      <Controller control={control} name="size" render={({ field }) => <SizePicker value={field.value} onChange={field.onChange} />} />
      <div className="space-y-1.5">
        <Label htmlFor="community-author">Vardas prie nuotraukos (matys visi)</Label>
        <Input id="community-author" autoComplete="given-name" maxLength={40} aria-invalid={!!errors.author} {...register("author")} />
        <FieldError message={errors.author?.message} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="community-caption">Aprašymas (nebūtinas)</Label>
        <Input id="community-caption" maxLength={140} aria-invalid={!!errors.caption} {...register("caption")} />
        <FieldError message={errors.caption?.message} />
      </div>
      <div className="space-y-1.5">
        <div className="flex items-start gap-3 py-1">
          <Controller control={control} name="consent" render={({ field }) => (
            <Checkbox id="community-consent" checked={field.value === true} onCheckedChange={(checked) => field.onChange(checked === true)} aria-invalid={!!errors.consent} />
          )} />
          <label htmlFor="community-consent" className="text-xs leading-relaxed">
            Nuotrauka mano, joje matomi žmonės (vaikų – tėvai) sutinka, kad ji būtų rodoma viešai. <Link href="/privatumo-politika" target="_blank" className="underline">Privatumo politika</Link>
          </label>
        </div>
        <FieldError message={errors.consent?.message} />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Ruošiama..." : "Rinktis vietą sienoje"}
      </Button>
    </form>
  );
}
