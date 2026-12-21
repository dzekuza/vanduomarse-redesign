import type { Metadata } from "next";
import { SubscribersView } from "@/components/admin/subscribers/subscribers-view";
import { requirePermission } from "@/lib/admin/guard";
import { currentStaff } from "@/lib/admin/repository";
import { loadWebsiteSubscribers } from "@/lib/omnisend-subscribers";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Prenumeratoriai" };

export default async function AdminSubscribersPage() {
  await requirePermission("owner");
  // The list comes from Omnisend, so no database rule protects it: read it only for an active owner.
  const { staff, access } = await currentStaff(await createClient());
  if (!staff?.active || !access?.isOwner) return null;
  return <SubscribersView subscribers={await loadWebsiteSubscribers()} />;
}
