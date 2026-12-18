"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAdmin } from "../admin-store";
import type { LessonInstructor } from "@/lib/lessons";
import { slugify } from "@/lib/sauna";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const schema = z.object({
  name: z.string().trim().min(2, "Įveskite vardą.").max(60, "Daugiausia 60 simbolių."),
  active: z.boolean(),
});
type Values = z.infer<typeof schema>;

/** Create (`instructor` unset) or edit an instruktorius. Remounted per item (key) so defaults reset. */
export function InstructorDialog({ instructor, onOpenChange }: { instructor?: LessonInstructor; onOpenChange: (open: boolean) => void }) {
  const { lessonInstructors, saveLessonInstructor } = useAdmin();
  const { register, control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: instructor?.name ?? "", active: instructor?.active ?? true },
  });
  const err = formState.errors;

  const submit = handleSubmit((v) => {
    if (instructor) {
      saveLessonInstructor({ ...instructor, name: v.name, active: v.active });
    } else {
      const taken = new Set(lessonInstructors.map((i) => i.id));
      const base = slugify(v.name) || "instruktorius";
      let id = base;
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
      saveLessonInstructor({ id, name: v.name, active: v.active, sortOrder: Math.max(-1, ...lessonInstructors.map((i) => i.sortOrder)) + 1 });
    }
    toast.success(instructor ? "Instruktorius atnaujintas" : "Instruktorius pridėtas");
    onOpenChange(false);
  });

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{instructor ? "Redaguoti instruktorių" : "Naujas instruktorius"}</DialogTitle>
          <DialogDescription>Instruktorių galima pasirinkti kuriant ar keičiant pamoką.</DialogDescription>
        </DialogHeader>
        <form id="instructor-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="instructor-name">Vardas</Label>
            <Input id="instructor-name" aria-invalid={!!err.name} {...register("name")} />
            {err.name ? <p className="text-xs text-destructive">{err.name.message}</p> : null}
          </div>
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
