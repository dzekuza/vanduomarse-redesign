"use client";

import { DotsThreeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminSection } from "../admin-section";
import { useAdmin } from "../admin-store";
import { InstructorDialog } from "./instructor-dialog";
import type { LessonInstructor } from "@/lib/lessons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** The "Instruktoriai" card: who can lead a pamoka, with how many lessons each has. The parent owns the dialog state. */
export function InstructorsTab({ editing, onEditingChange }: { editing: { instructor?: LessonInstructor } | null; onEditingChange: (value: { instructor?: LessonInstructor } | null) => void }) {
  const { lessonInstructors, events, me, deleteLessonInstructor } = useAdmin();
  const [deleting, setDeleting] = useState<LessonInstructor | null>(null);
  const lessons = (id: string) => events.filter((e) => e.instructorId === id).length;

  return (
    <AdminSection
      framed
      title="Instruktoriai"
      description={me.isOwner ? "Naujas instruktorius gauna prisijungimą ir atsiranda skiltyje Darbuotojai." : "Naują instruktorių su prisijungimu sukuria savininkas."}
      action={me.isOwner ? <Button className="min-h-11" onClick={() => onEditingChange({})}>Naujas instruktorius</Button> : undefined}
    >
      <div className="divide-y">
        {lessonInstructors.length === 0 ? <p className="py-3 text-sm text-muted-foreground">Instruktorių dar nėra.</p> : null}
        {lessonInstructors.map((i) => (
          <div key={i.id} className="flex items-center gap-3 py-3 first:pt-0">
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-medium break-words ${i.active ? "" : "text-muted-foreground line-through"}`}>{i.name}</p>
              <p className="text-xs text-muted-foreground">Treniruočių: {lessons(i.id)}</p>
              {i.active ? null : <Badge variant="outline">Paslėptas</Badge>} {i.userId ? null : <Badge variant="outline">Be paskyros</Badge>}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Veiksmai: ${i.name}`}>
                  <DotsThreeIcon size={20} weight="bold" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onEditingChange({ instructor: i })}>Redaguoti</DropdownMenuItem>
                <DropdownMenuItem className="text-destructive" onSelect={() => setDeleting(i)}>
                  Ištrinti
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </div>

      {editing ? <InstructorDialog key={editing.instructor?.id ?? "new"} instructor={editing.instructor} onOpenChange={(o) => !o && onEditingChange(null)} /> : null}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ištrinti „{deleting?.name}“?</DialogTitle>
            <DialogDescription>Jo grupinės treniruotės liks be instruktoriaus. Jei norite tik laikinai nerodyti, verčiau paslėpkite.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Palikti
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!deleting) return;
                const result = await deleteLessonInstructor(deleting.id);
                if ("error" in result) return;
                toast.success("Instruktorius ištrintas");
                setDeleting(null);
              }}
            >
              Ištrinti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminSection>
  );
}
