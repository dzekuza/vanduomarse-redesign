import type { Metadata } from "next";
import { OwnProfileView } from "@/components/admin/profile/own-profile-view";
import { requirePermission } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Mano profilis" };

export default async function AdminOwnProfilePage() {
  await requirePermission(["pirtis", "instruktorius"]);
  return <OwnProfileView />;
}
