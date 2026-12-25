import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import type { ArticleQuestion } from "@/lib/article-faq";

export const ARTICLE_FAQ = { id: "s-klausimai", title: "Dažniausi klausimai" };

/** The article's questions as native `details`: answers stay in the HTML for search and open without any script. */
export function ArticleFaq({ questions }: { questions: ArticleQuestion[] }) {
  return (
    <section aria-labelledby={ARTICLE_FAQ.id} className="border-t border-line pt-8">
      <h2 id={ARTICLE_FAQ.id} className="mb-5 text-heading font-bold">{ARTICLE_FAQ.title}</h2>
      {questions.map(({ question, answerHtml }, i) => (
        <details key={`${i}-${question}`} className="group border-b border-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
            <h3 className="text-item font-bold">{question}</h3>
            <PlusIcon aria-hidden className="size-5 shrink-0 group-open:rotate-45 motion-safe:transition-transform motion-safe:duration-200" />
          </summary>
          <div className="article-body pr-9 pb-6" dangerouslySetInnerHTML={{ __html: answerHtml }} />
        </details>
      ))}
    </section>
  );
}
