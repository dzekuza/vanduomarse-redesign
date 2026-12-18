"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAdmin } from "../admin-store";
import { AdminSection } from "../admin-section";
import { MasterDialog } from "./master-dialog";
import { MasterRow } from "./master-row";
import { NewMasterDialog } from "./new-master-dialog";
import type { SaunaMaster } from "@/lib/sauna-masters";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Pirtininkai a customer can add to private sauna bookings and programs. They come from staff accounts (ADR-0174). */
export function MastersCard() {
  const { me, saunaMasters, saunaMasterLinks, deleteSaunaMaster } = useAdmin();
  const [editing, setEditing] = useState<SaunaMaster | null>(null);
  const [deleting, setDeleting] = useState<SaunaMaster | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove(id: string) {
    setBusy(true);
    try {
      const result = await deleteSaunaMaster(id);
      if ("error" in result) return;
      toast.success("Pirtininkas ištrintas");
      // Another record's dialog may have been opened meanwhile.
      setDeleting((current) => (current?.id === id ? null : current));
    } catch {
      toast.error("Nepavyko ištrinti. Bandykite dar kartą.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminSection
      framed
      title="Pirtininkai"
      description="Pirtininkai yra darbuotojai, kurių rolė pažymėta kaip pirtininkų. Naujas pirtininkas gauna prisijungimą ir atsiranda skiltyje Darbuotojai. Susietų pirtininkų vardas, nuotrauka ir aprašymas keičiami jų profilyje, įrašai „Be paskyros“ redaguojami čia."
      action={
        me.isOwner ? (
          <Button className="min-h-11" onClick={() => setCreating(true)}>
            Naujas pirtininkas
          </Button>
        ) : undefined
      }
    >
      <div className="divide-y">
        {saunaMasters.length === 0 ? <p className="text-sm text-muted-foreground">Pirtininkų nėra.</p> : null}
        {saunaMasters.map((m) => {
          const linked = !!saunaMasterLinks[m.id];
          return <MasterRow key={m.id} master={m} linked={linked} onEdit={() => setEditing(m)} onDelete={linked ? undefined : () => setDeleting(m)} />;
        })}
      </div>

      {creating ? <NewMasterDialog onOpenChange={(o) => !o && setCreating(false)} /> : null}

      {editing ? <MasterDialog key={editing.id} master={editing} linked={!!saunaMasterLinks[editing.id]} onOpenChange={(o) => !o && setEditing(null)} /> : null}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ištrinti „{deleting?.name}“?</DialogTitle>
            <DialogDescription>
              Esamos rezervacijos išlieka, bet seansai neteks pirtininko. Jei šis žmogus turės paskyrą, geriau perimkite įrašą jo profilyje.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Palikti
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (deleting) void remove(deleting.id);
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
