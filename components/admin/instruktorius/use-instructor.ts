"use client";

import { useAdmin } from "../admin-store";
import { isInstructorOnly } from "@/lib/admin/permissions";
import type { ManagedEvent } from "@/lib/admin/types";

/**
 * An Instruktorius (bracelet scanning without lesson management) runs their own group lessons only: the lessons led by
 * the instructor record linked to their account. Everyone else is unrestricted and `mine` passes all (ADR-0202).
 */
export function useInstructor() {
  const { me, lessonInstructors } = useAdmin();
  const restricted = isInstructorOnly(me);
  const instructorId = lessonInstructors.find((i) => i.userId === me.userId)?.id ?? null;
  const mine = (event: ManagedEvent) => !restricted || (instructorId !== null && event.instructorId === instructorId);
  return { restricted, instructorId, mine };
}
