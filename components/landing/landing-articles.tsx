import { ArrowLink } from "@/components/arrow-link";
import { ArticleTile } from "@/components/articles/article-tile";
import { Reveal } from "@/components/reveal";
import { SectionKicker } from "@/components/section-kicker";
import type { Article } from "@/lib/articles";

/** `#straipsniai`: the latest published articles, last section of the home page. Left out while there are none. */
export function LandingArticles({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <section id="straipsniai" aria-labelledby="articles-title" className="px-gutter py-14 md:py-25">
      <Reveal>
        <SectionKicker left="07 / STRAIPSNIAI" />
        <h2 id="articles-title" className="mt-8 text-title font-bold md:mt-11">
          NAUJAUSI
          <br />
          <span className="text-rust">STRAIPSNIAI.</span>
        </h2>
      </Reveal>
      <ul className="mt-9 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article, i) => (
          <li key={article.id}>
            <Reveal className={i === 1 ? "delay-150" : i === 2 ? "delay-300" : undefined}>
              <ArticleTile article={article} heading="h3" />
            </Reveal>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <ArrowLink href="/straipsniai">Visi straipsniai</ArrowLink>
      </div>
    </section>
  );
}
