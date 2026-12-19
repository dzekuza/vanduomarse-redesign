"use client";

import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AdminPage } from "../admin-page";
import { AdminSection } from "../admin-section";
import { useAdmin } from "../admin-store";
import { AdminTabsList } from "../admin-toolbar";
import { CategoryEventsList } from "../events/category-events-list";
import { EventDialog } from "../events/event-dialog";
import { LessonHistory } from "../pamokos/lesson-history";
import { ScanPanel } from "./instruktorius-view";
import { useInstructor } from "./use-instructor";
import type { ManagedEvent } from "@/lib/admin/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";

const TABS = ["skenavimas", "treniruotes", "istorija"] as const;
type InstructorTab = (typeof TABS)[number];

/**
 * The Instruktorius's own screen on /admin/wake (like "Mano seansai" for a Pirtininkas): bracelet scan, the group
 * lessons they lead (create, edit, duplicate) and their past ones. No plans, equipment or other instructors.
 * The tab lives in `?skiltis=`.
 */
export function InstructorDashboard() {
  const { riderSessions } = useAdmin();
  const { instructorId, mine } = useInstructor();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = params.get("skiltis") ?? "";
  const tab: InstructorTab = (TABS as readonly string[]).includes(requested) ? (requested as InstructorTab) : "skenavimas";
  const [lesson, setLesson] = useState<{ event?: ManagedEvent; template?: ManagedEvent } | null>(null);
  const inWater = riderSessions.filter((s) => s.endedAt === null).length;

  return (
    <AdminPage title="Mano treniruotės" description="Apyrankių skenavimas vandenyje ir jūsų grupinės treniruotės: kurkite, keiskite ir dubliuokite. Kainas ir planus keičia savininkas.">
      <Tabs value={tab} onValueChange={(next) => router.replace(`${pathname}?skiltis=${next}`, { scroll: false })}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminTabsList>
            <TabsTrigger value="skenavimas" className="min-h-11 px-4">
              {inWater > 0 ? `Skenavimas (${inWater})` : "Skenavimas"}
            </TabsTrigger>
            <TabsTrigger value="treniruotes" className="min-h-11 px-4">Treniruotės</TabsTrigger>
            <TabsTrigger value="istorija" className="min-h-11 px-4">Istorija</TabsTrigger>
          </AdminTabsList>
          {tab === "skenavimas" ? null : (
            <Button className="min-h-11" disabled={!instructorId} onClick={() => setLesson({})}>
              <PlusIcon size={18} /> <span className="hidden sm:inline">Nauja treniruotė</span>
              <span className="sr-only sm:hidden">Nauja treniruotė</span>
            </Button>
          )}
        </div>
        {instructorId ? null : (
          <p className="mt-4 rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
            Jūsų instruktoriaus profilis dar nesusietas su paskyra. Paprašykite savininko, kad jį susietų (Wake → Instruktoriai).
          </p>
        )}
        <TabsContent value="skenavimas" className="mt-6">
          <ScanPanel />
        </TabsContent>
        <TabsContent value="treniruotes" className="mt-4">
          <AdminSection framed hideHeading title="Grupinės treniruotės">
            <CategoryEventsList
              match={(e) => e.category === "akademija" && mine(e)}
              emptyText="Būsimų treniruočių nėra. Sukurkite pirmąją."
              onEdit={(event) => setLesson({ event })}
              onDuplicate={(template) => setLesson({ template })}
            />
          </AdminSection>
        </TabsContent>
        <TabsContent value="istorija" className="mt-4">
          <AdminSection framed hideHeading title="Istorija">
            <LessonHistory onDuplicate={(template) => setLesson({ template })} />
          </AdminSection>
        </TabsContent>
      </Tabs>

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
