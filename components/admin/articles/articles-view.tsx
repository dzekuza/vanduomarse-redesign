"use client";

import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AdminPage } from "../admin-page";
import { ArticleCard } from "./article-card";
import { ArticleEditor } from "./article-editor";
import { Button } from "@/components/ui/button";
import type { Article } from "@/lib/articles";

/** `/admin/straipsniai`: owners write, publish and remove articles shown at /straipsniai. */
export function ArticlesView({ articles }: { articles: Article[] }) {
  /** An article id, "new" for a blank form, or null for the list. */
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const current = editing && editing !== "new" ? articles.find((a) => a.id === editing) : undefined;

  if (editing && (editing === "new" || current)) {
    return (
      <AdminPage title={current ? "Redaguoti straipsnį" : "Naujas straipsnis"} description="Tekstą formatuokite įrankių juosta: antraštės, sąrašai, nuorodos, nuotraukos, vaizdo įrašai.">
        <ArticleEditor key={editing} article={current} onClose={() => setEditing(null)} />
      </AdminPage>
    );
  }

  return (
    <AdminPage
      title="Straipsniai"
      description="Rašykite straipsnius, kurie rodomi svetainės skiltyje „Straipsniai“. Juodraščių lankytojai nemato."
      actions={
        <Button className="min-h-11" onClick={() => setEditing("new")}>
          <PlusIcon size={18} /> Naujas straipsnis
        </Button>
      }
    >
      {articles.length === 0 ? (
        <p className="text-sm text-muted-foreground">Straipsnių dar nėra.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {articles.map((article) => (
            <li key={article.id}>
              <ArticleCard article={article} onEdit={() => setEditing(article.id)} />
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}
