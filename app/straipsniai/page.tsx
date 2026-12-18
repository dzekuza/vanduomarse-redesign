import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { JsonLd } from "@/components/json-ld";
import { articleSummary, formatArticleDate } from "@/lib/articles";
import { getPublishedArticles } from "@/lib/data/articles";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/structured-data";

export const revalidate = 300;

/** With no published article the page is only a heading and a note: thin content, so it stays out of search until the first article. */
export async function generateMetadata(): Promise<Metadata> {
  const articles = await getPublishedArticles();
  return {
    ...pageMetadata({
      title: "Straipsniai",
      description: "Vanduo Marse straipsniai: patarimai apie pirtį, vandenlentes, nakvynę ir renginius Kauno rajone.",
      path: "/straipsniai",
    }),
    ...(articles.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ArticlesPage() {
  const articles = await getPublishedArticles();
  return (
    <BookingPage>
      <JsonLd data={breadcrumbSchema({ name: "Straipsniai", path: "/straipsniai" })} />
      <div className="theme-reservation px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
        <div className="space-y-10">
          <BookingHeader crumb="Straipsniai" title={["Marso", "straipsniai"]} intro="Patarimai, istorijos ir naujienos iš Vanduo Marse parko." />
          {articles.length === 0 ? (
            <p className="text-sm text-copy">Straipsnių kol kas nėra. Užsukite netrukus.</p>
          ) : (
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <li key={article.id}>
                  <Link href={`/straipsniai/${article.slug}`} className="group block space-y-4">
                    {article.coverUrl ? (
                      <div className="relative aspect-video bg-muted">
                        <Image src={article.coverUrl} alt={article.coverAlt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
                      </div>
                    ) : null}
                    <div className="space-y-2">
                      {article.publishedAt ? <p className="text-micro uppercase">{formatArticleDate(article.publishedAt)}</p> : null}
                      <h2 className="text-lg font-bold group-hover:text-rust">{article.title}</h2>
                      <p className="text-xs leading-loose text-copy md:text-sm">{articleSummary(article)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </BookingPage>
  );
}
