"use client";

import { DotsThreeIcon, PlusIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminSection } from "../admin-section";
import { useAdmin } from "../admin-store";
import { PlanDialog } from "../apyrankes/plan-dialog";
import { formatPlanPrice, RIDE_PLAN_GROUPS } from "@/lib/ride-plans";
import type { RidePlan, RidePlanCategory } from "@/lib/admin/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** The swimming plans only: Bilietai (`Plaukimas`) and Abonementai, in the order the catalogue groups them. */
const SECTIONS = RIDE_PLAN_GROUPS.find((g) => g.label === "Plaukimas")!.sections;

type Editing = { plan?: RidePlan; category: RidePlanCategory } | null;

/** The "Bilietai ir abonementai" card on the Plaukimas tab, like Priedai on /admin/pirtis: each plan as a row with price and an actions menu. */
export function PlansCard() {
  const { ridePlans, deleteRidePlan } = useAdmin();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<RidePlan | null>(null);

  const bySection = useMemo(() => SECTIONS.map((s) => ({ ...s, plans: ridePlans.filter((p) => p.category === s.category) })), [ridePlans]);

  return (
    <AdminSection
      framed
      title="Bilietai ir abonementai"
      description="Plaukimo bilietų ir abonementų katalogas. Išjungtas planas dingsta iš sąrašo, bet esamiems naudotojams lieka."
      action={
        <Button variant="outline" onClick={() => setEditing({ category: "Plaukimas" })}>
          <PlusIcon size={18} /> <span className="hidden sm:inline">Naujas planas</span>
          <span className="sr-only sm:hidden">Naujas planas</span>
        </Button>
      }
    >
      <div className="space-y-5">
        {bySection.map((section) => (
          <div key={section.category}>
            <h3 className="mb-2 text-sm font-bold">
              {section.label} <span className="font-normal text-muted-foreground">({section.plans.length})</span>
            </h3>
            <div className="divide-y">
              {section.plans.length === 0 ? <p className="text-sm text-muted-foreground">Planų nėra.</p> : null}
              {section.plans.map((p) => (
                <div key={p.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium break-words ${p.active ? "" : "text-muted-foreground line-through"}`}>{p.name}</p>
                    {p.description ? <p className="truncate text-xs text-muted-foreground">{p.description}</p> : null}
                    {p.soldOnline ? <Badge variant="outline">Internetu</Badge> : null}
                  </div>
                  <p className="shrink-0 font-display text-sm font-bold tabular-nums">{formatPlanPrice(p.price)}</p>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Veiksmai: ${p.name}`}>
                        <DotsThreeIcon size={20} weight="bold" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEditing({ plan: p, category: section.category })}>Redaguoti</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onSelect={() => setDeleting(p)}>
                        Ištrinti
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {editing ? <PlanDialog key={editing.plan?.id ?? `new-${editing.category}`} plan={editing.plan} defaultCategory={editing.category} onOpenChange={(o) => !o && setEditing(null)} /> : null}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ištrinti „{deleting?.name}“?</DialogTitle>
            <DialogDescription>Jei šiuo planu dar naudojasi naudotojai, ištrinti nepavyks; tokį verčiau išjunkite.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Palikti
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!deleting) return;
                const result = await deleteRidePlan(deleting.id);
                if ("data" in result) {
                  toast.success("Planas ištrintas");
                  setDeleting(null);
                }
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
