import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleToc } from "@/components/articles/article-toc";
import { BookingBreadcrumb } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { JsonLd } from "@/components/json-ld";
import { sanitizeArticleHtml } from "@/lib/article-html";
import { withHeadingAnchors } from "@/lib/article-toc";
import { articleParagraphs, articleSummary, formatArticleDate, isHtmlBody } from "@/lib/articles";
import { getPublishedArticle } from "@/lib/data/articles";
import { BRAND, metaDescription, pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

export const revalidate = 300;

/** Short articles do not need a table of contents. */
const MIN_TOC_HEADINGS = 3;

export async function generateMetadata({ params }: PageProps<"/straipsniai/[slug]">): Promise<Metadata> {
  const article = await getPublishedArticle((await params).slug);
  if (!article) return {};
  return pageMetadata({
    title: article.title,
    // Search results cut titles near 60 characters, so a long one goes without the brand suffix.
    absoluteTitle: `${article.title} | ${BRAND}`.length > 60,
    description: metaDescription([articleSummary(article)]),
    path: `/straipsniai/${article.slug}`,
    image: article.coverUrl ? { url: article.coverUrl, alt: article.coverAlt || article.title } : undefined,
  });
}

export default async function ArticlePage({ params }: PageProps<"/straipsniai/[slug]">) {
  const article = await getPublishedArticle((await params).slug);
  if (!article) notFound();
  const rich = isHtmlBody(article.body) ? withHeadingAnchors(sanitizeArticleHtml(article.body)) : null;
  const hasToc = !!rich && rich.headings.length >= MIN_TOC_HEADINGS;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: articleSummary(article),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    image: article.coverUrl ?? undefined,
    mainEntityOfPage: `${SITE_URL}/straipsniai/${article.slug}`,
    publisher: { "@type": "Organization", name: BRAND },
  };
  return (
    <BookingPage>
      <JsonLd data={schema} />
      <article className="theme-reservation px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
        <div className={cn("mx-auto max-w-3xl space-y-8", hasToc && "lg:max-w-272")}>
          <BookingBreadcrumb crumb="Straipsniai" />
          {/* From `lg` the table of contents is a sticky left column; on phones it sits between the cover and the text. */}
          <div className={cn("grid gap-8", hasToc && "lg:grid-cols-[17rem_minmax(0,48rem)] lg:gap-x-12")}>
            <div className={cn("min-w-0 space-y-8", hasToc && "lg:col-start-2")}>
              <header className="space-y-4">
                {article.publishedAt ? <p className="text-micro uppercase">{formatArticleDate(article.publishedAt)}</p> : null}
                <h1 className="text-total font-bold tracking-tighter sm:text-title">{article.title}</h1>
              </header>
              {article.coverUrl ? (
                <div className="relative aspect-video bg-muted">
                  <Image src={article.coverUrl} alt={article.coverAlt} fill priority sizes="(min-width: 768px) 48rem, 100vw" className="object-cover" />
                </div>
              ) : null}
            </div>
            {rich && hasToc ? (
              <ArticleToc
                headings={rich.headings}
                className="lg:sticky lg:top-32 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-9rem)] lg:self-start lg:overflow-y-auto"
              />
            ) : null}
            <div className={cn("min-w-0 space-y-8", hasToc && "lg:col-start-2")}>
              {rich ? (
                <div className="article-body" dangerouslySetInnerHTML={{ __html: rich.html }} />
              ) : (
                <div className="article-body">
                  {articleParagraphs(article.body).map((paragraph, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
                </div>
              )}
              <Link href="/straipsniai" className="inline-block text-sm hover:text-rust">
                ← Visi straipsniai
              </Link>
            </div>
          </div>
        </div>
      </article>
    </BookingPage>
  );
}
