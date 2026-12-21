"use client";

import { BarcodeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { AdminTabsList } from "../admin-toolbar";
import { PlansTab } from "../apyrankes/plans-tab";
import { InstructorDashboard } from "../instruktorius/instructor-dashboard";
import { ScanPanel } from "../instruktorius/instruktorius-view";
import { PamokosPanel } from "../pamokos/pamokos-view";
import type { RidePlanCategory } from "@/lib/admin/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";

const EQUIPMENT_CATEGORIES: readonly RidePlanCategory[] = ["Įranga"];

export const WAKE_SECTIONS = ["plaukimas", "iranga"] as const;
export type WakeSection = (typeof WAKE_SECTIONS)[number];

const SECTION_COPY: Record<WakeSection, string> = {
  plaukimas:
    "Plaukimas: grupinės treniruotės, instruktoriai, bilietai ir abonementai. Paskelbtos treniruotės rodomos Marso akademijos puslapyje.",
  iranga: "Įrangos planų katalogas: kainos ir kas rodoma pasirenkant planą.",
};

interface WakeViewProps {
  /** Role may open Plaukimas and Įranga (permission `apyrankes`). */
  canManage: boolean;
  /** Role may open the Skenavimas dialog (permission `instruktorius`). */
  canScan: boolean;
}

/**
 * Wake: Plaukimas and Įranga tabs on one page, plus a Skenavimas button that opens the bracelet scan in a dialog.
 * The tab lives in `?skiltis=` so it is linkable and survives a reload; `?skiltis=skenavimas` opens the dialog.
 * Tabs a role cannot open are hidden.
 */
export function WakeView({ canManage, canScan }: WakeViewProps) {
  const { riderSessions } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const instructorOnly = canScan && !canManage;
  const [scanOpen, setScanOpen] = useState(
    params.get("skiltis") === "skenavimas" || !canManage,
  );
  const requested = params.get("skiltis");
  const section: WakeSection = (WAKE_SECTIONS as readonly string[]).includes(
    requested ?? "",
  )
    ? (requested as WakeSection)
    : "plaukimas";
  const inWater = riderSessions.filter((s) => s.endedAt === null).length;

  function select(next: string) {
    router.replace(`${pathname}?skiltis=${next}`, { scroll: false });
  }

  // An Instruktorius gets their own screen (scan, own lessons, history), like a Pirtininkas on /admin/pirtis.
  if (instructorOnly) return <InstructorDashboard />;

  return (
    <AdminPage title="Wake" description={canManage ? SECTION_COPY[section] : "Apyrankės skenavimas vandenyje."}>
      <Tabs value={section} onValueChange={select}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminTabsList>
            {canManage ? (
              <TabsTrigger value="plaukimas" className="min-h-11 px-4">
                Plaukimas
              </TabsTrigger>
            ) : null}
            {canManage ? (
              <TabsTrigger value="iranga" className="min-h-11 px-4">
                Įranga
              </TabsTrigger>
            ) : null}
          </AdminTabsList>
          {canScan ? (
            <Button className="min-h-11" onClick={() => setScanOpen(true)}>
              <BarcodeIcon size={18} />{" "}
              {inWater > 0 ? `Skenavimas (${inWater})` : "Skenavimas"}
            </Button>
          ) : null}
        </div>
        {canManage ? (
          <TabsContent value="plaukimas" className="mt-6">
            <PamokosPanel />
          </TabsContent>
        ) : null}
        {canManage ? (
          <TabsContent value="iranga" className="mt-6">
            <PlansTab
              categories={EQUIPMENT_CATEGORIES}
              title="Įranga"
              description="Įrangos katalogas. Išjungta įranga dingsta iš sąrašo, bet esamiems naudotojams lieka."
              emptyText="Įrangos dar nėra."
            />
          </TabsContent>
        ) : null}
      </Tabs>
      {canScan ? (
        <Dialog open={scanOpen} onOpenChange={setScanOpen}>
          <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Skenavimas</DialogTitle>
              <DialogDescription>
                Apyrankės skenavimas vandenyje: atvykimas, išvykimas ir
                dabartinės sesijos trukmė.
              </DialogDescription>
            </DialogHeader>
            <ScanPanel />
          </DialogContent>
        </Dialog>
      ) : null}
    </AdminPage>
  );
}
