import type { Article } from "@/lib/articles";
import { ArticleTile } from "./article-tile";

/** "Skaityk toliau": other published articles under the one being read. */
export function RelatedArticles({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="border-t border-line pt-10">
      <h2 id="related-title" className="text-title font-bold">Skaityk toliau</h2>
      <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <li key={article.id}>
            <ArticleTile article={article} heading="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}
