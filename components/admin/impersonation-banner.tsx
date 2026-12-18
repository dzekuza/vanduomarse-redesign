"use client";

import { EyeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { stopImpersonation } from "@/app/admin/impersonation-actions";
import { Button } from "@/components/ui/button";

/** Shown on every admin page while an owner is looking at the dashboard as someone else. */
export function ImpersonationBanner({ name }: { name: string }) {
  const [busy, setBusy] = useState(false);

  async function back() {
    setBusy(true);
    const result = await stopImpersonation();
    if ("error" in result) {
      toast.error(result.error.message);
      // A full load on purpose: the admin store is seeded once per page load, and the account just changed.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/admin/prisijungti");
      return;
    }
    // A full load on purpose: the admin store is seeded once per page load, and the account just changed.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/darbuotojai");
  }

  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 bg-rust px-4 py-2 text-sm text-foam">
      <p className="flex min-w-0 items-center gap-2">
        <EyeIcon size={18} aria-hidden className="shrink-0" />
        <span className="wrap-anywhere">
          Peržiūrite kaip <strong>{name}</strong>. Visi veiksmai atliekami jo vardu.
        </span>
      </p>
      <Button variant="secondary" size="sm" className="min-h-11" disabled={busy} onClick={back}>
        Grįžti į savo paskyrą
      </Button>
    </div>
  );
}
