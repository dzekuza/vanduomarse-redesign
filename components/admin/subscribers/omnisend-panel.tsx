"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ContactsPanel } from "./contacts-panel";
import { OmnisendStatus } from "./omnisend-status";
import { SubscribersPanel } from "./subscribers-view";
import { useOmnisend } from "./use-omnisend";
import { listWebsiteSubscribers } from "@/app/admin/omnisend-actions";
import { Button } from "@/components/ui/button";

const VIEWS = [
  { id: "visi", label: "Visi kontaktai" },
  { id: "svetaine", label: "Iš svetainės formų" },
] as const;
type View = (typeof VIEWS)[number]["id"];

function WebsiteSubscribers() {
  const { data, error } = useOmnisend("svetaine", listWebsiteSubscribers);
  if (data) return <SubscribersPanel subscribers={data} />;
  return <OmnisendStatus error={error} />;
}

/** Klientai → Omnisend (owner): the whole contact base, or only those who signed up on the site (`?rodyti=svetaine`). ADR-0215 */
export function OmnisendPanel() {
  const requested = useSearchParams().get("rodyti");
  const [view, setView] = useState<View>(requested === "svetaine" ? "svetaine" : "visi");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Button key={v.id} type="button" variant={view === v.id ? "default" : "outline"} aria-pressed={view === v.id} className="min-h-11" onClick={() => setView(v.id)}>
            {v.label}
          </Button>
        ))}
      </div>
      {view === "visi" ? <ContactsPanel /> : <WebsiteSubscribers />}
    </div>
  );
}
