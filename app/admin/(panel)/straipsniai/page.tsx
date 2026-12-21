import type { Metadata } from "next";
import { ArticlesView } from "@/components/admin/articles/articles-view";
import { requirePermission } from "@/lib/admin/guard";
import { toArticle } from "@/lib/articles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Straipsniai" };

export default async function AdminArticlesPage({ searchParams }: PageProps<"/admin/straipsniai">) {
  await requirePermission("owner");
  const { straipsnis } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("articles").select("*").order("created_at", { ascending: false });
  return <ArticlesView articles={(data ?? []).map(toArticle)} editing={typeof straipsnis === "string" ? straipsnis : null} />;
}
