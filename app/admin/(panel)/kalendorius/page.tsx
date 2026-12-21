import type { Metadata } from "next";
import { CalendarView } from "@/components/admin/calendar/calendar-view";
import { requirePermission } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Kalendorius" };

export default async function AdminCalendarPage() {
  // Same access as the booking list; each source table is still gated by its own RLS policy (ADR-0012).
  // A Pirtininkas (pirtis only) gets the same calendar limited to sauna sessions and busy hours (ADR-0186, ADR-0191).
  // An Instruktorius gets it limited to their own group lessons (ADR-0203).
  await requirePermission(["rezervacijos", "uzimtumas", "pirtis", "instruktorius"]);
  return <CalendarView />;
}
