import type { Metadata } from "next";
import { WakeView } from "@/components/admin/wake/wake-view";
import { requirePermission } from "@/lib/admin/guard";
import { hasPermission } from "@/lib/admin/permissions";
import { currentStaff } from "@/lib/admin/repository";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Wake" };

export default async function AdminWakePage() {
  await requirePermission(["apyrankes", "instruktorius"]);
  const { access } = await currentStaff(await createClient());
  return <WakeView canManage={access ? hasPermission(access, "apyrankes") : false} canScan={access ? hasPermission(access, "instruktorius") : false} />;
}
