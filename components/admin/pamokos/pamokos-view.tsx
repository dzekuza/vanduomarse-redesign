"use client";

import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AdminPage } from "../admin-page";
import { AdminSection } from "../admin-section";
import { AdminTabsList } from "../admin-toolbar";
import { useAdmin } from "../admin-store";
import { CategoryEventsList } from "../events/category-events-list";
import { EventDialog } from "../events/event-dialog";
import { InstructorsTab } from "./instructors-tab";
import { LessonHistory } from "./lesson-history";
import type { ManagedEvent } from "@/lib/admin/types";
import type { LessonInstructor } from "@/lib/lessons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";

/** Vandenlenčių pamokos: upcoming lessons (events of category akademija), past ones to duplicate, and their instructors. */
export function PamokosView() {
  const { lessonInstructors, me } = useAdmin();
  const [tab, setTab] = useState("pamokos");
  const [lesson, setLesson] = useState<{ event?: ManagedEvent; template?: ManagedEvent } | null>(null);
  const [instructor, setInstructor] = useState<{ instructor?: LessonInstructor } | null>(null);
  const newLabel = tab === "instruktoriai" ? "Naujas instruktorius" : "Nauja pamoka";

  return (
    <AdminPage title="Pamokos" description="Vandenlenčių pamokos: data, laikas, instruktorius, vietos ir kaina. Paskelbtos pamokos rodomos Marso akademijos puslapyje.">
      <AdminSection framed hideHeading title="Pamokos">
        <Tabs value={tab} onValueChange={setTab}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AdminTabsList>
              <TabsTrigger value="pamokos" className="min-h-11 px-4">Pamokos</TabsTrigger>
              <TabsTrigger value="istorija" className="min-h-11 px-4">Istorija</TabsTrigger>
              <TabsTrigger value="instruktoriai" className="min-h-11 px-4">Instruktoriai</TabsTrigger>
            </AdminTabsList>
            {/* A new instructor gets a login, which only owners create. */}
            {tab === "instruktoriai" && !me.isOwner ? null : (
              <Button onClick={() => (tab === "instruktoriai" ? setInstructor({}) : setLesson({}))}>
                <PlusIcon size={18} /> <span className="hidden sm:inline">{newLabel}</span>
                <span className="sr-only sm:hidden">{newLabel}</span>
              </Button>
            )}
          </div>
          <TabsContent value="pamokos" className="mt-4">
            <CategoryEventsList
              category="akademija"
              emptyText="Būsimų pamokų nėra."
              extra={(e) => lessonInstructors.find((i) => i.id === e.instructorId)?.name ?? "Be instruktoriaus"}
              onEdit={(event) => setLesson({ event })}
              onDuplicate={(template) => setLesson({ template })}
            />
          </TabsContent>
          <TabsContent value="istorija" className="mt-4">
            <LessonHistory onDuplicate={(template) => setLesson({ template })} />
          </TabsContent>
          <TabsContent value="instruktoriai" className="mt-4">
            {me.isOwner ? null : <p className="mb-3 text-sm text-muted-foreground">Naują instruktorių su prisijungimu sukuria savininkas.</p>}
            <InstructorsTab editing={instructor} onEditingChange={setInstructor} />
          </TabsContent>
        </Tabs>
      </AdminSection>

      {lesson ? (
        <EventDialog
          key={lesson.event?.id ?? (lesson.template ? `copy-${lesson.template.id}` : "new")}
          open
          event={lesson.event}
          template={lesson.template}
          presetCategory="akademija"
          onOpenChange={(o) => !o && setLesson(null)}
        />
      ) : null}
    </AdminPage>
  );
}
