"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useAdmin } from "../admin-store";
import { CredentialsPanel } from "../staff/credentials-panel";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const schema = z.object({
  name: z.string().trim().min(2, "Įveskite vardą.").max(60, "Daugiausia 60 simbolių."),
  email: z.email("Neteisingas el. paštas.").max(120),
  roleId: z.string().min(1, "Pasirinkite rolę."),
  price: z.string().trim().refine((v) => !Number.isNaN(Number(v.replace(",", "."))) && Number(v.replace(",", ".")) >= 0, "Įveskite kainą."),
  minHours: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 12, "1–12 val."),
});
type Values = z.infer<typeof schema>;

/**
 * Creates a pirtininkas together with a staff login (owner-only, like "Naujas instruktorius" on /admin/pamokos): the account
 * with a temporary password, then the linked pirtininkas record (ADR-0174). It stays hidden from customers until the owner lists it.
 */
export function NewMasterDialog({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const { roles, createStaff, saveStaffProfile } = useAdmin();
  const [created, setCreated] = useState<{ email: string; password: string | null } | null>(null);
  const choices = roles.filter((r) => r.isSaunaMaster && !r.isOwner);
  const { register, control, handleSubmit, setError, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", roleId: choices[0]?.id ?? "", price: "0", minHours: "3" },
  });
  const err = formState.errors;

  const submit = handleSubmit(async (v) => {
    const login = await createStaff({ email: v.email, displayName: v.name, roleId: v.roleId });
    if ("error" in login) return setError("root", { message: login.error.message });
    const profile = await saveStaffProfile({
      userId: login.data.userId,
      name: v.name,
      bio: "",
      master: { price: Number(v.price.replace(",", ".")), minHours: Number(v.minHours), listed: false },
    });
    if ("error" in profile) return setError("root", { message: `Paskyra sukurta (žr. Darbuotojai), bet pirtininko įrašo sukurti nepavyko: ${profile.error.message}` });
    setCreated({ email: v.email.toLowerCase(), password: login.data.tempPassword });
  });

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{created ? "Pirtininkas sukurtas" : "Naujas pirtininkas"}</DialogTitle>
          <DialogDescription>
            {created
              ? "Perduokite prisijungimo duomenis pirtininkui. Nuotrauką ir aprašymą pridėkite skiltyje Darbuotojai, tada įjunkite rodymą."
              : "Sukursime pirtininką ir jo prisijungimą su laikinu slaptažodžiu (jis atsiras ir skiltyje Darbuotojai)."}
          </DialogDescription>
        </DialogHeader>
        {created ? (
          created.password ? (
            <CredentialsPanel email={created.email} password={created.password} />
          ) : (
            <p className="text-sm text-muted-foreground">Šis el. paštas jau turėjo paskyrą su slaptažodžiu. Prieiga suteikta, pirtininkas prisijungia savo esamais duomenimis.</p>
          )
        ) : choices.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nėra rolės, pažymėtos kaip pirtininkų. Sukurkite ją skiltyje Darbuotojai → Rolės.</p>
        ) : (
          <form id="master-form" onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="master-name">Vardas, pavardė</Label>
              <Input id="master-name" autoComplete="off" aria-invalid={!!err.name} className="min-h-11" {...register("name")} />
              {err.name ? <p className="text-xs text-destructive">{err.name.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="master-email">El. paštas (prisijungimui)</Label>
              <Input id="master-email" type="email" autoComplete="off" aria-invalid={!!err.email} className="min-h-11" {...register("email")} />
              {err.email ? <p className="text-xs text-destructive">{err.email.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="master-role">Rolė</Label>
              <Controller
                control={control}
                name="roleId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="master-role" className="w-full">
                      <SelectValue placeholder="Pasirinkite rolę" />
                    </SelectTrigger>
                    <SelectContent>
                      {choices.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {err.roleId ? <p className="text-xs text-destructive">{err.roleId.message}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="master-price">Kaina (€)</Label>
                <Input id="master-price" inputMode="decimal" aria-invalid={!!err.price} className="min-h-11" {...register("price")} />
                {err.price ? <p className="text-xs text-destructive">{err.price.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="master-min-hours">Trumpiausias seansas (val.)</Label>
                <Input id="master-min-hours" inputMode="numeric" aria-invalid={!!err.minHours} className="min-h-11" {...register("minHours")} />
                {err.minHours ? <p className="text-xs text-destructive">{err.minHours.message}</p> : null}
              </div>
            </div>
            {err.root?.message ? <p role="alert" className="text-xs text-destructive">{err.root.message}</p> : null}
          </form>
        )}
        <DialogFooter>
          {created ? (
            <Button onClick={() => onOpenChange(false)}>Baigta</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Atšaukti
              </Button>
              {choices.length ? (
                <Button type="submit" form="master-form" disabled={formState.isSubmitting}>
                  {formState.isSubmitting ? "Kuriama..." : "Sukurti"}
                </Button>
              ) : null}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
