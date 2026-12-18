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
  const { lessonInstructors } = useAdmin();
  const [tab, setTab] = useState("pamokos");
  const [lesson, setLesson] = useState<{ event?: ManagedEvent; template?: ManagedEvent } | null>(null);
  const [instructor, setInstructor] = useState<{ instructor?: LessonInstructor } | null>(null);

  return (
    <AdminPage title="Pamokos" description="Vandenlenčių pamokos: data, laikas, instruktorius, vietos ir kaina. Paskelbtos pamokos rodomos Marso akademijos puslapyje.">
      {/* Like /admin/pirtis: the lessons take two columns from xl, the instructors sit in their own card beside them. */}
      <div className="grid gap-6 xl:grid-cols-3 xl:items-start">
      <div className="min-w-0 xl:col-span-2">
      <AdminSection framed hideHeading title="Pamokos">
        <Tabs value={tab} onValueChange={setTab}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AdminTabsList>
              <TabsTrigger value="pamokos" className="min-h-11 px-4">Pamokos</TabsTrigger>
              <TabsTrigger value="istorija" className="min-h-11 px-4">Istorija</TabsTrigger>
            </AdminTabsList>
            <Button onClick={() => setLesson({})}>
              <PlusIcon size={18} /> <span className="hidden sm:inline">Nauja pamoka</span>
              <span className="sr-only sm:hidden">Nauja pamoka</span>
            </Button>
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
        </Tabs>
      </AdminSection>
      </div>
      <div className="min-w-0">
        <InstructorsTab editing={instructor} onEditingChange={setInstructor} />
      </div>
      </div>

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
