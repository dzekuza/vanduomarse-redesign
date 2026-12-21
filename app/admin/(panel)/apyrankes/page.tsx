import { redirect } from "next/navigation";

/** Merged into the Wake page (`/admin/wake`); kept so old links (and `?tab=` deep links) still work. The rider page `/admin/apyrankes/[id]` stays. */
export default async function AdminApyrankesPage({ searchParams }: PageProps<"/admin/apyrankes">) {
  const tab = (await searchParams).tab;
  // The Naudotojai tab moved to Klientai (ADR-0042).
  if (tab === "nariai") redirect("/admin/klientai");
  redirect(tab === "planai" ? "/admin/wake?skiltis=plaukimas" : "/admin/wake?skiltis=plaukimas");
}
