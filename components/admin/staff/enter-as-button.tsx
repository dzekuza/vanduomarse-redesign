"use client";

import { EyeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { startImpersonation } from "@/app/admin/impersonation-actions";
import { Button } from "@/components/ui/button";

/** Owner only: signs the browser in as this person (impersonation) until "Grįžti į savo paskyrą". */
export function EnterAsButton({ userId, name }: { userId: string; name: string }) {
  const [busy, setBusy] = useState(false);

  async function enter() {
    setBusy(true);
    const result = await startImpersonation(userId);
    if ("error" in result) {
      toast.error(result.error.message);
      setBusy(false);
      return;
    }
    // A full load on purpose: the admin store is seeded once per page load, and the account just changed.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin");
  }

  return (
    <Button variant="outline" className="min-h-11" disabled={busy} onClick={enter} aria-label={`Atidaryti kaip: ${name}`}>
      <EyeIcon size={18} /> Atidaryti kaip
    </Button>
  );
}
