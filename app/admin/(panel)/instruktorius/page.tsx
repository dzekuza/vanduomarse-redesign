import { redirect } from "next/navigation";

/** Merged into the Wake page (`/admin/wake`); kept so old links still work. */
export default function AdminInstruktoriusPage() {
  redirect("/admin/wake?skiltis=skenavimas");
}
