"use client";

import { useAdmin } from "../admin-store";
import { hasSaunaCalendarOnly } from "@/lib/admin/permissions";
import type { ManagedEvent } from "@/lib/admin/types";

/**
 * A Pirtininkas (the sauna page without booking access) runs their own sessions only: no sauna settings, no other
 * pirtininkai, only the sessions their pirtininkas record leads. Everyone else is unrestricted and `mine` passes all.
 */
export function usePirtininkas() {
  const { me, saunaMasterLinks } = useAdmin();
  const restricted = !me.isOwner && hasSaunaCalendarOnly(me);
  const masterId = Object.keys(saunaMasterLinks).find((id) => saunaMasterLinks[id] === me.userId) ?? null;
  const mine = (event: ManagedEvent) => !restricted || (masterId !== null && event.saunaMasterId === masterId);
  return { restricted, masterId, mine };
}
