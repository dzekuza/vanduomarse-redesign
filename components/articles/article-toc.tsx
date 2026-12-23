import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr";
import type { ArticleHeading } from "@/lib/article-toc";

/** Short articles do not need a table of contents. */
const MIN_HEADINGS = 3;

/** "Turinys": links to the article's sections. A native `details`, so it folds without any script. */
export function ArticleToc({ headings }: { headings: ArticleHeading[] }) {
  if (headings.length < MIN_HEADINGS) return null;
  return (
    <nav aria-label="Straipsnio turinys">
      <details open className="group border border-line bg-foam">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-bold [&::-webkit-details-marker]:hidden">
          Turinys
          <CaretDownIcon aria-hidden className="size-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform motion-safe:duration-200" />
        </summary>
        <ol className="px-5 pb-4 text-sm">
          {headings.map(({ id, title }) => (
            <li key={id} className="border-t border-line">
              <a href={`#${id}`} className="block py-3 leading-snug hover:text-rust">
                {title}
              </a>
            </li>
          ))}
        </ol>
      </details>
    </nav>
  );
}
