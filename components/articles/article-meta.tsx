import { formatArticleDate, readingMinutes, type Article } from "@/lib/articles";
import { articleTopic } from "@/lib/article-topic";

/** Topic, date and reading time in one small line. */
export function ArticleMeta({ article }: { article: Article }) {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-micro uppercase">
      <span className="font-bold">{articleTopic(article).label}</span>
      {article.publishedAt ? <time dateTime={article.publishedAt}>{formatArticleDate(article.publishedAt)}</time> : null}
      <span>{readingMinutes(article.body)} min. skaitymo</span>
    </p>
  );
}
