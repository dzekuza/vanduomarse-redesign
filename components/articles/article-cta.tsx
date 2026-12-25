import Image from "next/image";
import { Cta } from "@/components/cta";
import { SERVICE_GALLERY } from "@/components/landing/content";
import type { ArticleTopic } from "@/lib/article-topic";

/** Ink panel with a park photo that sends the reader to book what the article is about. */
export function ArticleCta({ topic }: { topic: ArticleTopic }) {
  const { title, body, href, label } = topic.cta;
  const photo = SERVICE_GALLERY[topic.service][0];
  return (
    <aside aria-labelledby="article-cta-title" className="grid bg-ink text-dust lg:grid-cols-2">
      <div className="relative aspect-video lg:aspect-auto lg:min-h-72">
        <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col items-start justify-center gap-5 p-6 md:p-8">
        <h2 id="article-cta-title" className="text-tile font-bold">{title}</h2>
        <p className="text-xs leading-loose md:text-sm md:leading-loose">{body}</p>
        <Cta tone="coral" small href={href}>{label}</Cta>
      </div>
    </aside>
  );
}
