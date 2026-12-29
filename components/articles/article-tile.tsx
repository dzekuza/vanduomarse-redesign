import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { SERVICE_GALLERY } from "@/components/landing/content";
import { articleTopic } from "@/lib/article-topic";
import { articleSummary, type Article } from "@/lib/articles";
import { cn } from "@/lib/utils";
import { ArticleMeta } from "./article-meta";

interface ArticleTileProps {
  article: Article;
  /** Heading level that fits the page around it. */
  heading?: "h2" | "h3";
  /** The newest article on the list page: photo beside the text from `lg`. */
  featured?: boolean;
}

/** One article as a linked photo, title and summary. Without a cover it shows a park photo of the same topic. */
export function ArticleTile({ article, heading: Heading = "h2", featured = false }: ArticleTileProps) {
  const fallback = SERVICE_GALLERY[articleTopic(article).service][0];
  const photo = article.coverUrl ? { src: article.coverUrl, alt: article.coverAlt } : fallback;
  return (
    <Link href={`/straipsniai/${article.slug}`} className={cn("group block space-y-4 transition-[scale] duration-150 ease-out-strong motion-safe:active:scale-99", featured && "lg:grid lg:grid-cols-2 lg:items-center lg:gap-12 lg:space-y-0")}>
      <div className="relative aspect-3/2 overflow-hidden bg-muted">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          priority={featured}
          sizes={featured ? "(min-width: 1024px) 46vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"}
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out-strong motion-safe:group-hover:scale-105"
        />
        {/* The same hover as the home page's activity cards (owner): the corner turns coral and its arrow rotates. */}
        <span aria-hidden className="absolute right-4 bottom-4 grid size-12 place-items-center bg-dust text-ink transition-[background-color,rotate] duration-200 ease-out-strong group-hover:bg-rust motion-safe:group-hover:rotate-45">
          <ArrowUpRightIcon size={28} weight="light" />
        </span>
      </div>
      <div className={cn("space-y-2", featured && "lg:space-y-5")}>
        <ArticleMeta article={article} />
        <Heading className={cn("font-bold", featured ? "text-tile" : "text-figure")}>{article.title}</Heading>
        <p className={cn("text-xs leading-loose text-copy md:text-sm md:leading-loose", !featured && "line-clamp-3")}>{articleSummary(article)}</p>
        {featured ? <span className="inline-block border-b border-current py-2 text-xs font-bold">Skaityti straipsnį</span> : null}
      </div>
    </Link>
  );
}
