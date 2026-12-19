"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAdmin } from "../admin-store";
import { CredentialsPanel } from "../staff/credentials-panel";
import type { LessonInstructor } from "@/lib/lessons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const editSchema = z.object({
  name: z.string().trim().min(2, "Įveskite vardą.").max(60, "Daugiausia 60 simbolių."),
  active: z.boolean(),
  userId: z.string(),
});
type EditValues = z.infer<typeof editSchema>;

const createSchema = z.object({
  name: z.string().trim().min(2, "Įveskite vardą.").max(60, "Daugiausia 60 simbolių."),
  email: z.email("Neteisingas el. paštas.").max(120),
  roleId: z.string().min(1, "Pasirinkite rolę."),
});
type CreateValues = z.infer<typeof createSchema>;

/** Edit an instruktorius (name, visibility), or create one together with a staff login. Remounted per item (key). */
export function InstructorDialog({ instructor, onOpenChange }: { instructor?: LessonInstructor; onOpenChange: (open: boolean) => void }) {
  return instructor ? <EditInstructor instructor={instructor} onOpenChange={onOpenChange} /> : <CreateInstructor onOpenChange={onOpenChange} />;
}

function EditInstructor({ instructor, onOpenChange }: { instructor: LessonInstructor; onOpenChange: (open: boolean) => void }) {
  const { saveLessonInstructor, me, staff, roles, lessonInstructors } = useAdmin();
  const { register, control, handleSubmit, formState } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: instructor.name, active: instructor.active, userId: instructor.userId ?? "" },
  });
  // Owners link a login: scanning-role accounts that no other instructor record uses (plus the current one).
  const accounts = staff.filter((m) => {
    const role = roles.find((r) => r.id === m.roleId);
    const taken = lessonInstructors.some((i) => i.userId === m.userId && i.id !== instructor.id);
    return !taken && (m.userId === instructor.userId || (role && !role.isOwner && role.permissions.includes("instruktorius")));
  });
  const err = formState.errors;

  const submit = handleSubmit(async (v) => {
    const result = await saveLessonInstructor({ ...instructor, name: v.name, active: v.active, userId: v.userId || undefined });
    if ("error" in result) return;
    toast.success("Instruktorius atnaujintas");
    onOpenChange(false);
  });

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Redaguoti instruktorių</DialogTitle>
          <DialogDescription>Prisijungimo duomenis keičia savininkas skiltyje Darbuotojai.</DialogDescription>
        </DialogHeader>
        <form id="instructor-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="instructor-name">Vardas</Label>
            <Input id="instructor-name" aria-invalid={!!err.name} className="min-h-11" {...register("name")} />
            {err.name ? <p className="text-xs text-destructive">{err.name.message}</p> : null}
          </div>
          {me.isOwner ? (
            <div className="space-y-1.5">
              <Label htmlFor="instructor-account">Paskyra</Label>
              <Controller
                control={control}
                name="userId"
                render={({ field: f }) => (
                  <Select value={f.value || "none"} onValueChange={(v) => f.onChange(v === "none" ? "" : v)}>
                    <SelectTrigger id="instructor-account" className="min-h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Be paskyros</SelectItem>
                      {accounts.map((m) => (
                        <SelectItem key={m.userId} value={m.userId}>
                          {m.name} ({m.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs text-muted-foreground">Susietas instruktorius mato savo treniruotes ir gali jas kurti.</p>
            </div>
          ) : null}
          <Controller
            control={control}
            name="active"
            render={({ field: f }) => (
              <Label htmlFor="instructor-active" className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-normal">
                Rodomas pasirinkime
                <Switch id="instructor-active" checked={f.value} onCheckedChange={f.onChange} />
              </Label>
            )}
          />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Atšaukti
          </Button>
          <Button type="submit" form="instructor-form">
            Išsaugoti
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Creates the staff login (temporary password) and the instructor in one step, then shows the password once. */
function CreateInstructor({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const { roles, createLessonInstructor } = useAdmin();
  const [created, setCreated] = useState<{ email: string; password: string | null } | null>(null);
  const choices = roles.filter((r) => !r.isOwner);
  const { register, control, handleSubmit, setError, formState } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    // The "Instruktorius" role (apyrankių skenavimas) when it exists.
    defaultValues: { name: "", email: "", roleId: (choices.find((r) => r.name === "Instruktorius") ?? choices[0])?.id ?? "" },
  });
  const err = formState.errors;

  const submit = handleSubmit(async (v) => {
    const result = await createLessonInstructor({ email: v.email, displayName: v.name, roleId: v.roleId });
    if ("error" in result) return setError("root", { message: result.error.message });
    setCreated({ email: v.email.toLowerCase(), password: result.data.tempPassword });
  });

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{created ? "Instruktorius sukurtas" : "Naujas instruktorius"}</DialogTitle>
          <DialogDescription>
            {created ? "Perduokite prisijungimo duomenis instruktoriui." : "Sukursime instruktorių ir jo prisijungimą su laikinu slaptažodžiu (jis atsiras ir skiltyje Darbuotojai)."}
          </DialogDescription>
        </DialogHeader>
        {created ? (
          created.password ? (
            <CredentialsPanel email={created.email} password={created.password} />
          ) : (
            <p className="text-sm text-muted-foreground">Šis el. paštas jau turėjo paskyrą su slaptažodžiu. Prieiga suteikta, instruktorius prisijungia savo esamais duomenimis.</p>
          )
        ) : (
          <form id="instructor-form" onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="instructor-name">Vardas, pavardė</Label>
              <Input id="instructor-name" autoComplete="off" aria-invalid={!!err.name} className="min-h-11" {...register("name")} />
              {err.name ? <p className="text-xs text-destructive">{err.name.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="instructor-email">El. paštas (prisijungimui)</Label>
              <Input id="instructor-email" type="email" autoComplete="off" aria-invalid={!!err.email} className="min-h-11" {...register("email")} />
              {err.email ? <p className="text-xs text-destructive">{err.email.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="instructor-role">Rolė</Label>
              <Controller
                control={control}
                name="roleId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="instructor-role" className="w-full">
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
              <p className="text-xs text-muted-foreground">Rolė nustato, kuriuos skyrius instruktorius mato.</p>
              {err.roleId ? <p className="text-xs text-destructive">{err.roleId.message}</p> : null}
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
              <Button type="submit" form="instructor-form" disabled={formState.isSubmitting}>
                {formState.isSubmitting ? "Kuriama..." : "Sukurti"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
