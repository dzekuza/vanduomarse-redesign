import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCta } from "@/components/articles/article-cta";
import { ARTICLE_FAQ, ArticleFaq } from "@/components/articles/article-faq";
import { ArticleMeta } from "@/components/articles/article-meta";
import { ArticleToc } from "@/components/articles/article-toc";
import { RelatedArticles } from "@/components/articles/related-articles";
import { BookingBreadcrumb } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { Cta } from "@/components/cta";
import { JsonLd } from "@/components/json-ld";
import { SERVICE_GALLERY } from "@/components/landing/content";
import { ServicePhotoMosaic } from "@/components/services/service-photo-mosaic";
import { splitArticleFaq } from "@/lib/article-faq";
import { sanitizeArticleHtml } from "@/lib/article-html";
import { withHeadingAnchors } from "@/lib/article-toc";
import { articleTopic } from "@/lib/article-topic";
import { articleParagraphs, articleSummary, isHtmlBody } from "@/lib/articles";
import { getPublishedArticle, getPublishedArticles } from "@/lib/data/articles";
import { getHiddenServiceSlugs } from "@/lib/data/page-content";
import { BRAND, metaDescription, pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { breadcrumbSchema, faqSchema } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

export const revalidate = 300;

/** Short articles do not need a table of contents. */
const MIN_TOC_HEADINGS = 3;

/** "Skaityk toliau" shows one row. */
const RELATED_COUNT = 3;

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
  const { slug } = await params;
  const [article, all, hiddenPages] = await Promise.all([getPublishedArticle(slug), getPublishedArticles(), getHiddenServiceSlugs()]);
  if (!article) notFound();
  const topic = articleTopic(article, hiddenPages);
  const faq = isHtmlBody(article.body) ? splitArticleFaq(sanitizeArticleHtml(article.body)) : null;
  const rich = faq ? withHeadingAnchors(faq.html) : null;
  const questions = faq?.questions ?? [];
  const headings = [...(rich?.headings ?? []), ...(questions.length > 0 ? [ARTICLE_FAQ] : [])];
  const hasToc = headings.length >= MIN_TOC_HEADINGS;
  const photos = SERVICE_GALLERY[topic.service];
  // An article with its own photos does not need the park's.
  const showGallery = ![rich?.html ?? "", ...questions.map(({ answerHtml }) => answerHtml)].some((html) => html.includes("<img"));
  const related = all.filter(({ id }) => id !== article.id).slice(0, RELATED_COUNT);
  const path = `/straipsniai/${article.slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: articleSummary(article),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    image: new URL(article.coverUrl || photos[0].src, SITE_URL).href,
    inLanguage: "lt",
    mainEntityOfPage: `${SITE_URL}${path}`,
    author: { "@type": "Organization", name: BRAND, url: SITE_URL },
    publisher: { "@type": "Organization", name: BRAND },
  };
  return (
    <BookingPage>
      <JsonLd data={schema} />
      <JsonLd data={breadcrumbSchema({ name: article.title, path, parent: { name: "Straipsniai", path: "/straipsniai" } })} />
      {questions.length > 0 ? <JsonLd data={faqSchema(questions.map(({ question, answerText }) => ({ q: question, a: answerText })))} /> : null}
      <div className="theme-reservation space-y-16 px-gutter pt-10 pb-16 md:space-y-24 md:pt-14 md:pb-24">
        <article className={cn("mx-auto max-w-3xl space-y-8", hasToc && "lg:max-w-272")}>
          <BookingBreadcrumb crumb={topic.label} parent={{ label: "Straipsniai", href: "/straipsniai" }} />
          {/* From `lg` the table of contents is a sticky left column; on phones it sits between the cover and the text. */}
          <div className={cn("grid gap-8", hasToc && "lg:grid-cols-[17rem_minmax(0,48rem)] lg:gap-x-12")}>
            <div className={cn("min-w-0 space-y-8", hasToc && "lg:col-start-2")}>
              <header className="space-y-5">
                <ArticleMeta article={article} />
                <h1 className="text-total font-bold tracking-tighter sm:text-title">{article.title}</h1>
                {article.excerpt ? <p className="text-item leading-relaxed md:text-figure md:leading-relaxed">{article.excerpt}</p> : null}
              </header>
              <div className="relative aspect-3/2 bg-muted">
                <Image
                  src={article.coverUrl || photos[0].src}
                  alt={article.coverUrl ? article.coverAlt : photos[0].alt}
                  fill
                  priority
                  sizes="(min-width: 768px) 48rem, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
            {hasToc ? (
              <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-32 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-9rem)] lg:self-start">
                <ArticleToc headings={headings} className="min-h-0 lg:overflow-y-auto" />
                {/* Phones get the same action in the panel under the text. */}
                <Cta tone="coral" small href={topic.cta.href} className="shrink-0 max-lg:hidden">{topic.cta.label}</Cta>
              </div>
            ) : null}
            <div className={cn("min-w-0 space-y-12", hasToc && "lg:col-start-2")}>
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
              {showGallery ? <ServicePhotoMosaic photos={photos} label={`${topic.label}: nuotraukos`} /> : null}
              {questions.length > 0 ? <ArticleFaq questions={questions} /> : null}
              <ArticleCta topic={topic} />
              <Link href="/straipsniai" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                ← Visi straipsniai
              </Link>
            </div>
          </div>
        </article>
        <RelatedArticles articles={related} />
      </div>
    </BookingPage>
  );
}
