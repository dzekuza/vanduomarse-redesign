import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingBreadcrumb } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { Cta } from "@/components/cta";
import { JsonLd } from "@/components/json-ld";
import { StarsDisplay } from "@/components/review/stars-display";
import { getHiddenServiceSlugs } from "@/lib/data/page-content";
import { getParkEvents, getSaunaMasters } from "@/lib/data/public";
import { getMasterReviews } from "@/lib/data/public-reviews";
import { averageLabel, reviewCountLabel } from "@/lib/review-public";
import { dateLineLabel } from "@/lib/sauna";
import { saunaSessionHref } from "@/lib/sauna-events";
import { saunaMasterHref, saunaMasterSlug } from "@/lib/sauna-masters";
import { parseDay } from "@/lib/admin/format";
import { metaDescription, pageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/structured-data";

export const revalidate = 300;

/** The listed pirtininkas of the address, or nothing: none while the sauna page is switched off. */
async function findMaster(slug: string) {
  const [masters, hidden] = await Promise.all([getSaunaMasters(), getHiddenServiceSlugs()]);
  return hidden.includes("pirtis") ? undefined : masters.find((master) => saunaMasterSlug(master.name) === slug);
}

export async function generateMetadata({ params }: PageProps<"/pirtininkai/[slug]">): Promise<Metadata> {
  const master = await findMaster((await params).slug);
  if (!master) return {};
  return pageMetadata({
    title: `Pirtininkas ${master.name}`,
    description: metaDescription([master.description || `${master.name} veda pirties seansus Vanduo Marse parke prie Kauno.`]),
    path: saunaMasterHref(master.name),
    image: master.photoUrl ? { url: master.photoUrl, alt: master.name } : undefined,
  });
}

/** One pirtininkas: photo, rating, description, their coming sessions and reviews (ADR-0217). */
export default async function SaunaMasterPage({ params }: PageProps<"/pirtininkai/[slug]">) {
  const master = await findMaster((await params).slug);
  if (!master) notFound();
  const [allReviews, events] = await Promise.all([getMasterReviews(), getParkEvents()]);
  const reviews = allReviews[master.id];
  const path = saunaMasterHref(master.name);
  const sessions = events.filter((event) => event.category === "pirtis" && event.hostHref === path);

  return (
    <BookingPage>
      <JsonLd data={breadcrumbSchema({ name: master.name, path, parent: { name: "Pirtys Marse", path: "/pirtis" } })} />
      <div className="theme-reservation px-gutter pt-10 pb-16 md:pt-14 md:pb-24">
        <article className="mx-auto max-w-3xl space-y-10">
          <BookingBreadcrumb crumb={master.name} parent={{ label: "Pirtys Marse", href: "/pirtis" }} />
          <header className="grid items-end gap-6 sm:grid-cols-[14rem_minmax(0,1fr)]">
            {master.photoUrl ? (
              <div className="relative aspect-square w-full max-w-56 bg-muted">
                <Image src={master.photoUrl} alt={master.name} fill priority sizes="14rem" className="object-cover" />
              </div>
            ) : null}
            <div className="min-w-0 space-y-3">
              <p className="text-micro uppercase text-copy">Pirtininkas</p>
              <h1 className="text-total font-bold tracking-tighter wrap-anywhere">{master.name}</h1>
              {reviews ? (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <StarsDisplay rating={reviews.average} />
                  <span><strong>{averageLabel(reviews.average)}</strong> · {reviewCountLabel(reviews.total)}</span>
                </p>
              ) : null}
              <Cta tone="dark" small href="/pirtis">Rezervuoti pirtį</Cta>
            </div>
          </header>
          {master.description ? <p className="text-sm leading-loose whitespace-pre-line">{master.description}</p> : null}
          {sessions.length > 0 ? (
            <section aria-labelledby="sessions" className="space-y-3 border-t border-line pt-6">
              <h2 id="sessions" className="text-item font-bold">Artimiausi seansai</h2>
              <ul className="grid gap-2">
                {sessions.map((session) => (
                  <li key={session.key}>
                    <Link href={saunaSessionHref(session.key, "pirtis")} className="block min-h-11 space-y-1 border border-line p-3 hover:border-ink">
                      <span className="block text-sm font-bold wrap-anywhere">{session.title}</span>
                      <span className="block text-xs text-copy">{dateLineLabel(parseDay(session.date))}, {session.time}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section aria-labelledby="reviews" className="space-y-3 border-t border-line pt-6">
            <h2 id="reviews" className="text-item font-bold">Atsiliepimai</h2>
            {reviews ? (
              <ul className="space-y-3">
                {reviews.reviews.map((review, index) => (
                  <li key={`${review.name}-${review.date}-${index}`} className="space-y-2 border border-line bg-card p-4">
                    <StarsDisplay rating={review.rating} />
                    {review.comment ? <p className="text-sm leading-loose whitespace-pre-line">{review.comment}</p> : null}
                    <p className="text-xs"><span className="font-bold">{review.name}</span> <span className="text-copy">· {review.date}</span></p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-copy">Atsiliepimų apie šio pirtininko seansus dar nėra.</p>
            )}
          </section>
        </article>
      </div>
    </BookingPage>
  );
}
