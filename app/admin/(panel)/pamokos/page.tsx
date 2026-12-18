import type { Metadata } from "next";
import { PamokosView } from "@/components/admin/pamokos/pamokos-view";
import { requirePermission } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Pamokos" };

export default async function AdminPamokosPage() {
  await requirePermission("apyrankes");
  return <PamokosView />;
}
