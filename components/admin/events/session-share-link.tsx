"use client";

import { CopyIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { saunaSessionShareHref } from "@/lib/sauna-events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** The address of a link-only sauna session (ADR-0152), with a button that copies it. */
export function SessionShareLink({ eventId }: { eventId: string }) {
  const url = `${window.location.origin}${saunaSessionShareHref(eventId)}`;
  const inputId = `share-${eventId}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Nuoroda nukopijuota");
    } catch {
      toast.error("Nepavyko nukopijuoti. Pažymėkite nuorodą ir nukopijuokite ranka.");
    }
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={inputId}>Nuoroda draugams</Label>
      <div className="flex gap-2">
        <Input id={inputId} readOnly value={url} className="min-h-11" onFocus={(e) => e.currentTarget.select()} />
        <Button type="button" variant="outline" className="min-h-11 shrink-0" onClick={copy}>
          <CopyIcon size={18} /> Kopijuoti
        </Button>
      </div>
    </div>
  );
}
