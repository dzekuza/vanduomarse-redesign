"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AdminPage } from "../admin-page";
import { useAdmin } from "../admin-store";
import { AdminTabsList } from "../admin-toolbar";
import { CustomersTab } from "../apyrankes/customers-tab";
import { PlansTab } from "../apyrankes/plans-tab";
import { ScanPanel } from "../instruktorius/instruktorius-view";
import { PamokosPanel } from "../pamokos/pamokos-view";
import type { RidePlanCategory } from "@/lib/admin/types";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";

const TICKET_CATEGORIES: readonly RidePlanCategory[] = [
  "Plaukimas",
  "Abonementai",
];
const EQUIPMENT_CATEGORIES: readonly RidePlanCategory[] = ["Įranga"];

export const WAKE_SECTIONS = [
  "klientai",
  "bilietai",
  "pamokos",
  "skenavimas",
  "iranga",
] as const;
export type WakeSection = (typeof WAKE_SECTIONS)[number];

const SECTION_COPY: Record<WakeSection, string> = {
  klientai: "Wake klientai: pirkėjai, abonementai ir pamokų dalyviai.",
  pamokos:
    "Pamokos: data, laikas, instruktorius, vietos ir kaina. Paskelbtos pamokos rodomos Marso akademijos puslapyje.",
  skenavimas:
    "Apyrankės skenavimas vandenyje: atvykimas, išvykimas ir dabartinės sesijos trukmė.",
  bilietai:
    "Bilietų ir abonementų katalogas: kainos ir kas rodoma pasirenkant planą.",
  iranga: "Įrangos planų katalogas: kainos ir kas rodoma pasirenkant planą.",
};

interface WakeViewProps {
  /** Role may open Vandenlentės and Pamokos (permission `apyrankes`). */
  canManage: boolean;
  /** Role may open Skenavimas (permission `instruktorius`). */
  canScan: boolean;
}

/**
 * Wake: Klientai, Bilietai ir abonementai, Pamokos, Skenavimas and Įranga on one page. The section lives in `?skiltis=`
 * so a tab is linkable and survives a reload. Tabs a role cannot open are hidden.
 */
export function WakeView({ canManage, canScan }: WakeViewProps) {
  const { riderSessions, planPasses } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const allowed = WAKE_SECTIONS.filter((s) =>
    s === "skenavimas" ? canScan : canManage,
  );
  const requested = params.get("skiltis");
  const section = (allowed as readonly string[]).includes(requested ?? "")
    ? (requested as WakeSection)
    : allowed[0];
  const waiting = planPasses.filter((p) => p.status === "apmoketa").length;
  const inWater = riderSessions.filter((s) => s.endedAt === null).length;

  function select(next: string) {
    router.replace(`${pathname}?skiltis=${next}`, { scroll: false });
  }

  return (
    <AdminPage title="Wake" description={SECTION_COPY[section]}>
      <Tabs value={section} onValueChange={select}>
        <AdminTabsList>
          {canManage ? (
            <TabsTrigger value="klientai" className="min-h-11 px-4">
              {waiting > 0 ? `Klientai (${waiting})` : "Klientai"}
            </TabsTrigger>
          ) : null}
          {canManage ? (
            <TabsTrigger value="bilietai" className="min-h-11 px-4">
              Bilietai ir abonementai
            </TabsTrigger>
          ) : null}
          {canManage ? (
            <TabsTrigger value="pamokos" className="min-h-11 px-4">
              Pamokos
            </TabsTrigger>
          ) : null}
          {canScan ? (
            <TabsTrigger value="skenavimas" className="min-h-11 px-4">
              {inWater > 0 ? `Skenavimas (${inWater})` : "Skenavimas"}
            </TabsTrigger>
          ) : null}
          {canManage ? (
            <TabsTrigger value="iranga" className="min-h-11 px-4">
              Įranga
            </TabsTrigger>
          ) : null}
        </AdminTabsList>
        {canManage ? (
          <TabsContent value="klientai" className="mt-6">
            <CustomersTab />
          </TabsContent>
        ) : null}
        {canManage ? (
          <TabsContent value="bilietai" className="mt-6">
            <PlansTab
              categories={TICKET_CATEGORIES}
              title="Bilietai ir abonementai"
              description="Bilietų ir abonementų katalogas. Išjungtas planas dingsta iš sąrašo, bet esamiems naudotojams lieka."
              emptyText="Šioje kategorijoje planų nėra."
            />
          </TabsContent>
        ) : null}
        {canManage ? (
          <TabsContent value="pamokos" className="mt-6">
            <PamokosPanel />
          </TabsContent>
        ) : null}
        {canScan ? (
          <TabsContent value="skenavimas" className="mt-6">
            <ScanPanel />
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
    </AdminPage>
  );
}
