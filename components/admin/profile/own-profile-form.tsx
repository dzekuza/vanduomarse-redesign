"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAdmin } from "../admin-store";
import { StaffPhotoField } from "../staff/staff-photo-field";
import { ownProfileSchema, type OwnProfileInput } from "@/lib/own-profile";
import type { StaffMember } from "@/lib/admin/types";
import type { SaunaMaster } from "@/lib/sauna-masters";
import { formatEur } from "@/lib/admin/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface OwnProfileFormProps {
  member: StaffMember;
  /** The signed-in person's pirtininkas record, if the owner has linked one. */
  master?: SaunaMaster;
  /** False for an Instruktorius: the sauna wording and the session SMS switch are left out. */
  hasSauna?: boolean;
}

/** The signed-in person's own profile: photo, name, description, SMS number, and whether customers see them as a pirtininkas. Price and shortest session stay with the owner. */
export function OwnProfileForm({ member, master, hasSauna = true }: OwnProfileFormProps) {
  const { saveOwnProfile } = useAdmin();
  const { register, control, handleSubmit, formState } = useForm<OwnProfileInput>({
    resolver: zodResolver(ownProfileSchema),
    defaultValues: { name: member.name, bio: member.bio, phone: member.phone ?? "", listed: master?.active ?? true, notify: member.notifyOwnSessions },
  });
  const err = formState.errors;

  const submit = handleSubmit(async (v) => {
    const result = await saveOwnProfile({ ...v, listed: master ? v.listed : undefined });
    if ("error" in result) return;
    toast.success("Profilis išsaugotas");
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profilis</CardTitle>
        <CardDescription>{hasSauna ? "Vardas, nuotrauka ir aprašymas rodomi klientams pirties puslapiuose. El. paštas nerodomas." : "Vardas, nuotrauka ir aprašymas. El. paštas klientams nerodomas."}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <StaffPhotoField member={member} own />
        <form id="own-profile-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="op-name">Vardas, pavardė</Label>
            <Input id="op-name" autoComplete="off" className="min-h-11" aria-invalid={!!err.name} {...register("name")} />
            {err.name ? <p className="text-xs text-destructive">{err.name.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="op-bio">Aprašymas</Label>
            <Textarea id="op-bio" rows={5} aria-invalid={!!err.bio} {...register("bio")} />
            {err.bio ? <p className="text-xs text-destructive">{err.bio.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="op-phone">Telefonas</Label>
            <Input id="op-phone" type="tel" autoComplete="off" className="min-h-11" aria-invalid={!!err.phone} aria-describedby="op-phone-hint" {...register("phone")} />
            {err.phone ? <p className="text-xs text-destructive">{err.phone.message}</p> : null}
            <p id="op-phone-hint" className="text-xs text-muted-foreground">{hasSauna ? "SMS apie registracijas į jūsų sukurtus pirties seansus. Klientams nerodomas." : "Kontaktinis numeris personalui. Klientams nerodomas."}</p>
          </div>
          {hasSauna ? (
          <Controller
            control={control}
            name="notify"
            render={({ field }) => (
              <label className="flex min-h-11 items-start gap-3 border-t pt-4 text-sm">
                <Switch checked={field.value} onCheckedChange={field.onChange} className="mt-0.5" />
                <span>
                  Gauti SMS ir el. laiškus apie registracijas į mano seansus
                  <span className="block text-xs text-muted-foreground">Siunčiama į aukščiau nurodytą telefoną ir į paskyros el. paštą. Pranešimai varpelyje rodomi visada.</span>
                </span>
              </label>
            )}
          />
          ) : null}
          {master ? (
            <div className="space-y-3 border-t pt-4">
              <Controller
                control={control}
                name="listed"
                render={({ field }) => (
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <Switch checked={!!field.value} onCheckedChange={field.onChange} />
                    Rodyti mane rezervacijoje kaip pirtininką
                  </label>
                )}
              />
              <p className="text-sm text-muted-foreground">
                Kaina už rezervaciją: <strong className="text-foreground">{formatEur(master.price)}</strong> · mažiausia trukmė: <strong className="text-foreground">{master.minHours} val.</strong> Šiuos
                nustatymus keičia savininkas.
              </p>
            </div>
          ) : null}
        </form>
        <Button type="submit" form="own-profile-form" disabled={formState.isSubmitting} className="min-h-11">
          {formState.isSubmitting ? "Saugoma…" : "Išsaugoti"}
        </Button>
      </CardContent>
    </Card>
  );
}
