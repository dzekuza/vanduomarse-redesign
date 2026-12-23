import type { Metadata } from "next";
import { CommunityView } from "@/components/admin/community/community-view";
import { requirePermission } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Bendruomenė" };

export default async function AdminCommunityPage() {
  await requirePermission("klientai");
  return <CommunityView />;
}
