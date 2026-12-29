import type { ReactNode } from "react";
import Link from "next/link";
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import { BookingBreadcrumb, BookingTitle } from "@/components/booking/booking-header";
import { BookingPage } from "@/components/booking/booking-page";
import { ParkMap } from "@/components/contact/park-map";
import { StayTypeCards } from "@/components/booking/stay-type-cards";
import { Cta } from "@/components/cta";
import { PARK_ADDRESS, SERVICE_GALLERY, SERVICES, type ServicePhoto } from "@/components/landing/content";
import { LandingAccordion } from "@/components/landing/landing-accordion";
import { ServiceGallery } from "@/components/landing/service-gallery";
import { CONTACTS, MAIN_CONTACT, MAPS_URL, telHref } from "@/lib/contacts";
import { getHiddenServiceSlugs, getServicePageContent } from "@/lib/data/page-content";
import { getPublicReviews } from "@/lib/data/public-reviews";
import { PAGE_REVIEW_SERVICE } from "@/lib/review-public";
import { guestsLabel, type StayType } from "@/lib/cabin";
import type { QuadPageData, SaunaPageData } from "@/lib/data/public-types";
import type { ParkEventData } from "@/lib/park-events";
import { cn } from "@/lib/utils";
import { CELEBRATION_LINKS } from "./celebration-content";
import { ServiceBookingHelp } from "./service-booking-help";
import { ServiceFactList } from "./service-fact-list";
import { type ServicePageCopy, type ServiceSlug } from "./service-content";
import { ServicePhotoMosaic } from "./service-photo-mosaic";
import { ServicePricing } from "./service-pricing";
import { OwnReviews } from "./own-reviews";
import { SaunaMasters } from "./sauna-masters";
import { ServiceBookingBar } from "./service-booking-bar";
import { RatingBadge } from "./rating-badge";
import { SectionTabs } from "./section-tabs";
import { CalendarSchedule, InquirySchedule } from "./service-schedule";
import { BOOKING_FLASH_CLASS } from "./booking-flash";
import { quadTourUnitsNote } from "@/lib/quads";
import { hoursLabel } from "@/lib/sauna";

const SECTIONS = [
  { id: "aprasymas", label: "Aprašymas" },
  { id: "pirtys", label: "Pirtys" },
  { id: "paketai", label: "Paketai" },
  { id: "informacija", label: "Informacija" },
  { id: "kainos", label: "Kainos" },
  { id: "galerija", label: "Galerija" },
  { id: "pirtininkai", label: "Pirtininkai" },
  { id: "tvarkarastis", label: "Tvarkaraštis" },
  { id: "atsiliepimai", label: "Atsiliepimai" },
  { id: "duk", label: "DUK" },
] as const;

/** `flat`: the white preview, whose slimmer menu bar needs no extra anchor offset. */
function Section({ id, flat, children }: { id: (typeof SECTIONS)[number]["id"]; flat?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("space-y-5 border-t border-line pt-7", !flat && "scroll-mt-44 md:scroll-mt-52")}>
      <h2 id={`${id}-title`} className="text-tile font-bold">{SECTIONS.find((section) => section.id === id)?.label}</h2>
      {children}
    </section>
  );
}

export async function ServicePage({ slug, booking, schedule, sauna, quads, stayTypes, photos, wake, packages, rooms, white = false }: {
  slug: ServiceSlug;
  /** The steam rooms shown under "Pirtys" (/pirtis); the section and its tab are left out without them. */
  rooms?: ReactNode;
  /** Packages shown under "Paketai" (CIONGO on the quads page); the section and its tab are left out without them. */
  packages?: ReactNode;
  booking?: ReactNode | ((header: ReactNode) => ReactNode);
  /** The availability section; `false` leaves the section and its tab out (pages that only take requests). */
  schedule?: ReactNode | false;
  sauna?: SaunaPageData;
  quads?: QuadPageData;
  /** Active stay types, for the Nakvynė price list. */
  stayTypes?: StayType[];
  photos?: ServicePhoto[];
  wake?: ParkEventData[];
  /** A white page and header instead of blush and ink (the Sirvoy calendar preview). */
  white?: boolean;
}) {
  const { copy, photos: customPhotos }: { copy: ServicePageCopy; photos: ServicePhoto[] | undefined } = await getServicePageContent(slug);
  const reviewService = PAGE_REVIEW_SERVICE[slug];
  const ownReviews = reviewService ? await getPublicReviews(reviewService) : null;
  // Pages switched off in /admin/puslapiai get no links from here.
  const hiddenPages = copy.service === "party" ? await getHiddenServiceSlugs() : [];
  // Listed pirtininkai (active, with a profile) get their own section on the sauna page.
  const masters = slug === "pirtis" ? (sauna?.masters ?? []).filter((m) => m.active) : [];
  const hasMasters = masters.length > 0;
  const facts = [
    // With the "Pirtys" section (rooms) each sauna is described there; Informacija keeps the shared facts only.
    ...(rooms ? [] : sauna?.saunas ?? []).map(({ id, name, description, rates }) => ({
      id, label: name, value: [description, `Iki ${rates.maxParty} žmonių.`].filter(Boolean).join(" "),
    })),
    ...(quads?.tourRoutes ?? []).map((route) => ({
      id: route.id,
      label: quads && quads.tourRoutes.length > 1 ? `${route.name} turas` : "Turas",
      value: `${route.durationLabel || hoursLabel(route.hours)} · ${route.kilometres} km. Specialiai parengta trasa miške už parko teritorijos, važiuojama su gidu. ${quadTourUnitsNote(route)}`,
    })),
    ...(stayTypes ?? []).map(({ id, label, maxGuests, note }) => ({
      id, label, value: [guestsLabel(maxGuests), note].filter(Boolean).join(" · "),
    })),
    ...copy.facts.map((fact) => ({ ...fact, id: fact.label })),
  ];
  const gallery = customPhotos ?? photos ?? SERVICE_GALLERY[copy.service];
  const contact = CONTACTS.find(({ name }) => name === SERVICES[copy.service].contact) ?? MAIN_CONTACT;
  const isCelebration = copy.service === "party";
  const bookingTitle = slug === "vandenlentes" ? "Pirkti" : isCelebration && booking ? "Šventės skaičiuoklė"
    : booking ? "Rezervuoti" : isCelebration ? "Gauk šventės pasiūlymą"
    : slug === "restoranas" ? "Rezervuok staliuką" : "Sužinok plaukimo laikus";
  const bookingHeader = (
    <div className="mb-5 space-y-2">
      <p className="text-micro uppercase text-copy">{copy.label}</p>
      <h2 id="service-booking-title" tabIndex={-1} data-booking-focus className="text-tile font-bold outline-none">{bookingTitle}</h2>
      {copy.bookingIntro ? <p className="text-xs leading-relaxed text-copy">{copy.bookingIntro}</p> : null}
    </div>
  );
  const customBookingLayout = typeof booking === "function";

  return (
    <BookingPage headerTone={white ? "light" : "ink"}>
      <div className={cn("theme-reservation space-y-5 px-gutter pt-5 pb-16 lg:pb-24", white && "bg-white")}>
        <BookingBreadcrumb crumb={copy.label} />
        <div className="grid items-start gap-y-8 lg:grid-cols-12 lg:gap-x-8 xl:gap-x-12">
          {white ? <div className="min-w-0 lg:col-span-12 lg:row-start-1"><ServicePhotoMosaic photos={gallery} label={`${copy.label}: nuotraukos`} variant="bento" /></div> : null}
          <header className={cn("min-w-0 space-y-5 lg:col-span-8 lg:col-start-1 lg:row-start-1", white && "lg:row-start-2")}>
            {white ? null : <ServiceGallery photos={gallery} variant="hero" label={`${copy.label}: nuotraukos`} />}
            {white && reviewService ? <RatingBadge data={ownReviews} /> : null}
            <BookingTitle title={[copy.title]} className={white ? "text-heading sm:text-tile" : undefined} />
            <p className="text-sm leading-loose text-copy">{copy.summary}</p>
            {white ? <ServiceFactList facts={facts} stayTypes={stayTypes} /> : null}
            {/* On the preview the description reads as part of the intro, not as its own section. */}
            {white ? (
              <div id="aprasymas" className="space-y-2">
                <h2 className="text-item font-bold">Aprašymas</h2>
                <p className="text-sm leading-loose text-copy">{copy.description}</p>
              </div>
            ) : null}
            {white ? (
              <div className="space-y-2">
                <a href={MAPS_URL} className="inline-flex min-h-11 items-center gap-2 text-xs underline underline-offset-4 hover:text-rust">
                  <MapPinIcon size={20} aria-hidden className="shrink-0" />
                  {PARK_ADDRESS.compact}, Kauno r.
                </a>
                <ParkMap />
              </div>
            ) : null}
          </header>
          <aside id="rezervuoti" aria-labelledby="service-booking-title" className={cn(
            "min-w-0 -scroll-mt-4 md:scroll-mt-0 border border-line bg-foam lg:sticky lg:top-32 lg:scroll-mt-32 lg:col-span-4 lg:col-start-9 lg:row-span-3 lg:row-start-1 lg:max-h-[calc(100dvh-9rem)]",
            BOOKING_FLASH_CLASS,
            white && "bg-white shadow-lg lg:top-24 lg:row-start-2",
            customBookingLayout ? "lg:flex lg:flex-col" : "p-4 sm:p-6 lg:overflow-y-auto",
          )}>
            {customBookingLayout ? booking(bookingHeader) : <>{bookingHeader}{booking}</>}
            {slug === "keturraciu-nuoma" ? <ServiceBookingHelp contact={contact} /> : !booking && (
              <div className="space-y-3 border-t border-line pt-4">
                {isCelebration ? <Cta tone="dark" small className="w-full" href="/sventes#rezervuoti">Skaičiuoti šventės kainą</Cta> : (
                  <Cta tone="dark" small className="w-full" href={telHref(contact.phone)}>{contact.phone}</Cta>
                )}
                <a href={`mailto:${contact.email}`} className="flex min-h-11 w-fit max-w-full items-center break-all text-xs underline underline-offset-4 hover:text-rust">{contact.email}</a>
              </div>
            )}
          </aside>
          {/* After the booking card, so phones reach booking first (owner); `lg` places both by row and column. */}
          <SectionTabs tabs={SECTIONS.filter(({ id }) => (id !== "paketai" || packages) && (id !== "pirtys" || rooms) && (id !== "tvarkarastis" || schedule !== false) && (id !== "pirtininkai" || hasMasters) && (id !== "atsiliepimai" || ownReviews || (white && reviewService)) && ((id !== "galerija" && id !== "informacija") || !white))} asHeader={white} className={white ? undefined : "sticky top-21.5 z-10 -mx-gutter min-w-0 bg-dust px-gutter py-1 md:top-26.5 lg:col-span-8 lg:col-start-1 lg:row-start-2 lg:mx-0 lg:px-0"} />
          <div className="min-w-0 space-y-10 lg:col-span-8 lg:col-start-1 lg:row-start-3">
            {white ? null : <Section id="aprasymas">
              <p className="text-sm leading-loose text-copy">{copy.description}</p>
              {isCelebration ? <div className="flex flex-wrap gap-2">
                {Object.entries(CELEBRATION_LINKS).filter(([key]) => key !== slug && !hiddenPages.includes(key)).map(([key, label]) => (
                  <Link prefetch={false} key={key} href={`/${key}`} className="inline-flex min-h-11 items-center border border-line px-3 text-xs font-bold hover:border-ink">{label}</Link>
                ))}
                {/* A celebration with quads and the sauna is a CIONGO package: point there instead of pricing it twice. */}
                {hiddenPages.includes("keturraciu-nuoma") ? null : (
                  <Link prefetch={false} href="/keturraciu-nuoma#paketai" className="inline-flex min-h-11 items-center border border-line px-3 text-xs font-bold hover:border-ink">Su keturračiais: CIONGO paketai</Link>
                )}
              </div> : null}
            </Section>}
            {rooms ? <Section flat={white} id="pirtys">{rooms}</Section> : null}
            {packages ? <Section flat={white} id="paketai">{packages}</Section> : null}
            {white ? null : <Section id="informacija">
              <dl className="grid gap-2 lg:grid-cols-3">
                {facts.map(({ id, label, value }) => (
                  <div key={id} className="space-y-2 border border-line bg-card p-4">
                    <dt className="text-xs font-bold">{label}</dt>
                    <dd className="text-xs leading-relaxed text-copy">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap gap-x-5">
                <a href={MAPS_URL} className="inline-flex min-h-11 items-center text-xs underline underline-offset-4 hover:text-rust">{PARK_ADDRESS.compact}, Kauno r.</a>
                {slug === "pirtis" ? <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center text-xs underline underline-offset-4 hover:text-rust">Susisiekti dėl pirties</a> : null}
              </div>
            </Section>}
            <Section flat={white} id="kainos">{white && stayTypes ? <StayTypeCards stayTypes={stayTypes} /> : <ServicePricing slug={slug} sauna={sauna} quads={quads} stayTypes={stayTypes} />}</Section>
            {white ? null : <Section flat={white} id="galerija"><ServicePhotoMosaic photos={gallery} label={`${copy.label}: galerija`} /></Section>}
            {hasMasters ? <Section flat={white} id="pirtininkai"><SaunaMasters masters={masters} /></Section> : null}
            {schedule === false ? null : <Section flat={white} id="tvarkarastis">{schedule ?? (booking ? <CalendarSchedule wake={wake} note={copy.availabilityNote} ctaLabel={slug === "vandenlentes" ? "Pirkti plaukimą" : undefined} /> : <InquirySchedule wake={wake} note={copy.availabilityNote} />)}</Section>}
            {/* Only real reviews from our own visitors (owner); no reviews yet, no section and no tab. */}
            {ownReviews ? <Section flat={white} id="atsiliepimai"><OwnReviews data={ownReviews} /></Section> : null}
            {/* The preview keeps the section in place before the first review, without any made-up content. */}
            {!ownReviews && white && reviewService ? (
              <Section flat id="atsiliepimai">
                <p className="border border-line p-4 text-sm leading-loose text-copy sm:p-5">Atsiliepimų apie nakvynę dar nėra. Čia matysi svečių įvertinimus po jų viešnagės.</p>
              </Section>
            ) : null}
            <Section flat={white} id="duk">
              {white ? (
                <dl className="grid gap-x-8 gap-y-6 md:grid-cols-2">
                  {copy.questions.map((question) => (
                    <div key={question.title} className="space-y-1">
                      <dt className="text-sm font-bold leading-snug">{question.title}</dt>
                      <dd className="text-xs leading-relaxed text-copy">{question.body}</dd>
                    </div>
                  ))}
                </dl>
              ) : <LandingAccordion rows={copy.questions.map((question, index) => ({ ...question, id: `${slug}-${index}` }))} variant="faq" mode="multiple" />}
            </Section>
          </div>
        </div>
      </div>
      {slug === "pirtis" ? <ServiceBookingBar /> : null}
    </BookingPage>
  );
}
