import { redirect } from "next/navigation";
import { SUBSCRIBERS_HREF } from "@/lib/admin/permissions";

/** The list is now a tab of Klientai (ADR-0214); old links and notifications land there. */
export default function AdminSubscribersPage() {
  redirect(SUBSCRIBERS_HREF);
}
