import type { Metadata } from "next";
import { ArticleCta } from "@/components/articles/article-cta";
import { ArticleTile } from "@/components/articles/article-tile";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { JsonLd } from "@/components/json-ld";
import { GENERAL_TOPIC } from "@/lib/article-topic";
import { getPublishedArticles } from "@/lib/data/articles";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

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
  const [newest, ...older] = await getPublishedArticles();
  return (
    <BookingPage>
      <JsonLd data={breadcrumbSchema({ name: "Straipsniai", path: "/straipsniai" })} />
      <div className="theme-reservation px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
        <div className="space-y-12 md:space-y-16">
          <BookingHeader
            crumb="Straipsniai"
            title={["Marso", "straipsniai"]}
            intro="Kaip pasiruošti pirmam plaukimui, kaip lankytis pirtyje ir ko paklausti prieš renkantis vietą šventei."
            introClassName="max-w-2xl"
          />
          {newest ? <ArticleTile article={newest} featured /> : <p className="text-sm text-copy">Straipsnių kol kas nėra. Užsuk netrukus.</p>}
          {older.length > 0 ? (
            <ul className={cn("grid gap-x-8 gap-y-12 border-t border-line pt-12 sm:grid-cols-2", older.length > 2 && "lg:grid-cols-3")}>
              {older.map((article) => (
                <li key={article.id}>
                  <ArticleTile article={article} />
                </li>
              ))}
            </ul>
          ) : null}
          <ArticleCta topic={GENERAL_TOPIC} />
        </div>
      </div>
    </BookingPage>
  );
}
