import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/seo";
import { localBusinessSchema, faqSchema } from "@/lib/structured-data";
import { MainHeader } from "@/components/main-header";
import { SiteFooter } from "@/components/site-footer";
import { LandingActivities } from "@/components/landing/landing-activities";
import { LandingAllIn } from "@/components/landing/landing-all-in";
import { FAQ_ITEMS } from "@/components/landing/content";
import { LandingFaq } from "@/components/landing/landing-faq";

import { LandingHero } from "@/components/landing/landing-hero";
import { LandingMoments } from "@/components/landing/landing-moments";
import { LandingNight } from "@/components/landing/landing-night";
import { LandingPlace } from "@/components/landing/landing-place";
import { LandingProvider } from "@/components/landing/landing-provider";
import { LandingTicker } from "@/components/landing/landing-ticker";
import { LandingArticles } from "@/components/landing/landing-articles";
import { getPublishedArticles } from "@/lib/data/articles";

export const metadata: Metadata = pageMetadata({
  title: "Vanduo Marse | Pirtis, keturračiai, vandenlentės prie Kauno",
  absoluteTitle: true,
  description:
    "Wake parkas, pirtis, keturračiai, nameliai prie vandens ir šventės Žemaitkiemyje, Kauno rajone. Susiplanuok dieną Vanduo Marse.",
  path: "/",
});

/** The home page is cached and refreshes every 5 minutes. */
export const revalidate = 300;

export default async function Home() {
  const articles = (await getPublishedArticles()).slice(0, 3);
  return (
    <LandingProvider>
      <JsonLd data={localBusinessSchema()} />
      <JsonLd data={faqSchema(FAQ_ITEMS)} />
      <a href="#pramogos-ir-poilsis" className="sr-only focus:not-sr-only focus:fixed focus:top-2.5 focus:left-5 focus:z-50 focus:bg-dust focus:p-3">
        Pereiti prie veiklų
      </a>
      <MainHeader placement="overlay" />
      <main>
        <div className="lg:flex lg:h-svh lg:flex-col">
          <LandingHero />
          <LandingTicker />
        </div>
        <LandingActivities />
        <LandingNight />
        <LandingAllIn />
        <LandingMoments />
        <LandingFaq />
        <LandingPlace />
        <LandingArticles articles={articles} />
      </main>
      <SiteFooter />
    </LandingProvider>
  );
}
