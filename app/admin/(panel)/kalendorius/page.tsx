import type { Metadata } from "next";
import { CalendarView } from "@/components/admin/calendar/calendar-view";
import { PirtisCalendar } from "@/components/admin/calendar/pirtis-calendar";
import { requirePermission } from "@/lib/admin/guard";
import { hasSaunaCalendarOnly } from "@/lib/admin/permissions";
import { currentStaff } from "@/lib/admin/repository";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Kalendorius" };

export default async function AdminCalendarPage() {
  // Same access as the booking list; each source table is still gated by its own RLS policy (ADR-0012).
  // A Pirtininkas (pirtis only) gets the sauna slice: sessions and private sauna bookings (ADR-0186).
  await requirePermission(["rezervacijos", "uzimtumas", "pirtis"]);
  const { access } = await currentStaff(await createClient());
  return access && !access.isOwner && hasSaunaCalendarOnly(access) ? <PirtisCalendar /> : <CalendarView />;
}
