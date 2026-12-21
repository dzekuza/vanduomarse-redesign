"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAdmin } from "../admin-store";
import { NEW_RECORD, profileSchema, type ProfileValues } from "./profile-schema";
import { SaunaMasterFields } from "./sauna-master-fields";
import { StaffPhotoField } from "./staff-photo-field";
import type { StaffMember } from "@/lib/admin/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** A staff member's profile: photo, name, description and, for a pirtininkai role, how they are booked. */
export function StaffProfileDialog({ member, onOpenChange }: { member: StaffMember; onOpenChange: (open: boolean) => void }) {
  const { roles, saunaMasters, saunaMasterLinks, saveStaffProfile } = useAdmin();
  const isMaster = roles.find((r) => r.id === member.roleId)?.isSaunaMaster ?? false;
  const linked = saunaMasters.find((m) => saunaMasterLinks[m.id] === member.userId);
  const unlinked = saunaMasters.filter((m) => !saunaMasterLinks[m.id]);
  // A hand-typed record with the same name is offered first; otherwise the owner has to choose, so nobody is doubled.
  const match = linked ? undefined : unlinked.find((m) => m.name.trim().toLowerCase() === member.name.trim().toLowerCase());
  const source = linked ?? match;
  const schema = useMemo(() => profileSchema(isMaster), [isMaster]);
  const form = useForm<ProfileValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: member.name,
      bio: member.bio || match?.description || "",
      phone: member.phone ?? "",
      linkMasterId: linked?.id ?? match?.id ?? (unlinked.length ? "" : NEW_RECORD),
      price: source ? String(source.price) : "",
      minHours: source ? String(source.minHours) : "3",
      listed: source?.active ?? true,
    },
  });
  const { register, handleSubmit, formState } = form;
  const err = formState.errors;

  const submit = handleSubmit(async (v) => {
    const result = await saveStaffProfile({
      userId: member.userId,
      name: v.name,
      bio: v.bio,
      phone: v.phone,
      master: isMaster
        ? {
            price: Number(v.price.replace(",", ".")),
            minHours: Number(v.minHours),
            listed: v.listed && member.active,
            linkMasterId: linked || v.linkMasterId === NEW_RECORD ? undefined : v.linkMasterId,
          }
        : undefined,
    });
    if ("error" in result) return;
    toast.success("Profilis išsaugotas");
    onOpenChange(false);
  });

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Profilis: {member.name}</DialogTitle>
          <DialogDescription>
            {isMaster ? "Vardas, nuotrauka ir aprašymas rodomi klientams pirties puslapiuose. El. paštas nerodomas." : "Vardas, nuotrauka ir aprašymas."}
          </DialogDescription>
        </DialogHeader>
        <StaffPhotoField member={member} />
        <FormProvider {...form}>
          <form id="staff-profile-form" onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sp-name">Vardas, pavardė</Label>
              <Input id="sp-name" autoComplete="off" className="min-h-11" aria-invalid={!!err.name} {...register("name")} />
              {err.name ? <p className="text-xs text-destructive">{err.name.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sp-bio">Aprašymas</Label>
              <Textarea id="sp-bio" rows={4} aria-invalid={!!err.bio} {...register("bio")} />
              {err.bio ? <p className="text-xs text-destructive">{err.bio.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sp-phone">Telefonas</Label>
              <Input id="sp-phone" type="tel" autoComplete="off" className="min-h-11" aria-invalid={!!err.phone} aria-describedby="sp-phone-hint" {...register("phone")} />
              {err.phone ? <p className="text-xs text-destructive">{err.phone.message}</p> : null}
              <p id="sp-phone-hint" className="text-xs text-muted-foreground">SMS apie registracijas į šio darbuotojo sukurtus pirties seansus. Klientams nerodomas.</p>
            </div>
            {isMaster ? <SaunaMasterFields linked={!!linked} unlinked={unlinked} disabled={!member.active} /> : null}
          </form>
        </FormProvider>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Atšaukti
          </Button>
          <Button type="submit" form="staff-profile-form" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? "Saugoma…" : "Išsaugoti"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
