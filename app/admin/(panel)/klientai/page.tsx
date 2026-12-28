import type { Metadata } from "next";
import { KlientaiView } from "@/components/admin/klientai/klientai-view";
import { requirePermission } from "@/lib/admin/guard";
import { currentStaff } from "@/lib/admin/repository";
import { loadWebsiteSubscribers } from "@/lib/omnisend-subscribers";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Klientai" };

export default async function AdminKlientaiPage({ searchParams }: { searchParams: Promise<{ skiltis?: string | string[] }> }) {
  // Apyrankės-only staff lose their Naudotojai tab (ADR-0042) without this.
  await requirePermission(["klientai", "apyrankes"]);
  const { staff, access } = await currentStaff(await createClient());
  const isOwner = Boolean(staff?.active && access?.isOwner);
  // The list comes from Omnisend, so no database rule protects it: read it only for an active owner, and only on its tab.
  const subscribers = isOwner && (await searchParams).skiltis === "omnisend" ? await loadWebsiteSubscribers() : undefined;
  return <KlientaiView isOwner={isOwner} subscribers={subscribers} />;
}
