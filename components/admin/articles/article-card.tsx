import { ArrowSquareOutIcon, ImageIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { articleSummary, formatArticleDate, type Article } from "@/lib/articles";

interface ArticleCardProps {
  article: Article;
}

/** One article in the `/admin/straipsniai` grid: cover preview, status, title, summary and actions. */
export function ArticleCard({ article }: ArticleCardProps) {
  return (
    <Card className="h-full gap-0 py-0">
      <div className="relative aspect-video bg-muted">
        {article.coverUrl ? (
          <Image
            src={article.coverUrl}
            alt={article.coverAlt}
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageIcon size={32} aria-hidden />
            <span className="sr-only">Viršelio nėra</span>
          </div>
        )}
        <Badge className="absolute top-3 left-3" variant={article.published ? "default" : "secondary"}>
          {article.published ? "Paskelbtas" : "Juodraštis"}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-muted-foreground">
          {article.publishedAt ? formatArticleDate(article.publishedAt) : "Nepaskelbta"} · /{article.slug}
        </p>
        <h2 className="line-clamp-2 font-medium">{article.title}</h2>
        <p className="line-clamp-3 text-sm text-muted-foreground">{articleSummary(article)}</p>
      </div>
      <div className="flex flex-wrap gap-2 p-4 pt-0">
        <Button className="min-h-11 flex-1" asChild>
          <Link href={`/admin/straipsniai?straipsnis=${article.id}`}>
            <PencilSimpleIcon size={18} /> Redaguoti
          </Link>
        </Button>
        {article.published ? (
          <Button variant="outline" className="min-h-11" asChild>
            <a href={`/straipsniai/${article.slug}`} target="_blank" rel="noreferrer">
              <ArrowSquareOutIcon size={18} /> Atidaryti
            </a>
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
