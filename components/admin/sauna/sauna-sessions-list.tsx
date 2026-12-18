"use client";

import { useAdmin } from "../admin-store";
import { CategoryEventsList } from "../events/category-events-list";
import { usePirtininkas } from "./use-pirtininkas";
import type { ManagedEvent } from "@/lib/admin/types";

/** Upcoming public sauna sessions (pirties seansai). The card header creates them; the parent owns the dialog. */
export function SaunaSessionsList({ onEdit, onDuplicate }: { onEdit: (event: ManagedEvent) => void; onDuplicate: (event: ManagedEvent) => void }) {
  const { programs, saunaMasters } = useAdmin();
  const { restricted, mine } = usePirtininkas();
  return (
    <CategoryEventsList
      match={(e) => e.category === "pirtis" && mine(e)}
      emptyText={restricted ? "Jūsų būsimų seansų nėra." : "Būsimų seansų nėra."}
      extra={(e) =>
        [programs.find((p) => p.id === e.programId)?.name ?? "Be programos", saunaMasters.find((m) => m.id === e.saunaMasterId)?.name ?? "Be pirtininko"].join(" · ")
      }
      onEdit={onEdit}
      onDuplicate={onDuplicate}
    />
  );
}
