"use client";

import { ArrowSquareOutIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AdminPage } from "../admin-page";
import { ArticleEditor } from "./article-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatArticleDate, type Article } from "@/lib/articles";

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
        <ul className="space-y-3">
          {articles.map((article) => (
            <li key={article.id}>
              <Card>
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{article.title}</p>
                    <p className="text-sm text-muted-foreground">
                      /straipsniai/{article.slug}
                      {article.publishedAt ? ` · ${formatArticleDate(article.publishedAt)}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={article.published ? "default" : "secondary"}>{article.published ? "Paskelbtas" : "Juodraštis"}</Badge>
                    {article.published ? (
                      <Button variant="outline" className="min-h-11" asChild>
                        <a href={`/straipsniai/${article.slug}`} target="_blank" rel="noreferrer">
                          <ArrowSquareOutIcon size={18} /> Atidaryti
                        </a>
                      </Button>
                    ) : null}
                    <Button variant="outline" className="min-h-11" onClick={() => setEditing(article.id)}>
                      Redaguoti
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}
