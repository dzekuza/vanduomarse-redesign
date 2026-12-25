import type { ServiceId } from "@/components/landing/content";
import type { Article } from "@/lib/articles";

/** What an article is about: decides its label, the photos shown with it and the booking call to action. */
export interface ArticleTopic {
  /** Short label above the title. */
  label: string;
  /** Which `SERVICE_GALLERY` photos belong to it. */
  service: ServiceId;
  /** Service page behind the action, so a page switched off in /admin/puslapiai is never linked. */
  page: string | null;
  cta: { title: string; body: string; href: string; label: string };
}

const TOPICS: readonly { match: RegExp; topic: ArticleTopic }[] = [
  {
    match: /mergvakar|bernvakar/,
    topic: {
      label: "Mergvakariai ir bernvakariai",
      service: "ciongo",
      page: "keturraciu-nuoma",
      cta: { title: "Suplanuok vakarą su savais", body: "Keturračiai, pirtis, vakarienė ir nakvynė vienoje vietoje. Pasirink paketą, o laiką ir detales suderinsime.", href: "/keturraciu-nuoma#paketai", label: "Žiūrėti paketus" },
    },
  },
  {
    match: /vestuv/,
    topic: {
      label: "Vestuvės",
      service: "party",
      page: "vestuves",
      cta: { title: "Pasitikrink savo datą", body: "Skaičiuoklėje pasirink erdvę ir svečių skaičių, pamatyk preliminarią kainą ir atsiųsk užklausą.", href: "/vestuves#rezervuoti", label: "Skaičiuoti vestuvių kainą" },
    },
  },
  {
    match: /pirt(is|i|y|ies|ys|ininkas|ininku)(-|$)|saun/,
    topic: {
      label: "Pirtis",
      service: "sauna",
      page: "pirtis",
      cta: { title: "Laikas sušilti", body: "Malkinė ar panoraminė pirtis, su pirtininku arba be jo. Kalendoriuje iškart matysi laisvus laikus ir kainą.", href: "/pirtis#rezervuoti", label: "Rezervuoti pirtį" },
    },
  },
  {
    match: /vandenlen|wake/,
    topic: {
      label: "Vandenlentės",
      service: "wake",
      page: "vandenlentes",
      cta: { title: "Susitinkam ant vandens", body: "Trasa veikia šiltuoju sezonu. Kainas, WAKE abonementą ir Marso Akademijos kontaktus rasi vandenlenčių puslapyje.", href: "/vandenlentes", label: "Į vandenlenčių puslapį" },
    },
  },
  {
    match: /keturrat|keturrac|ciongo/,
    topic: {
      label: "Keturračiai",
      service: "ciongo",
      page: "keturraciu-nuoma",
      cta: { title: "Išsuk iš asfalto", body: "Turas su gidu prasideda parke ir veda miško trasa. Pasirink datą ir keturračių skaičių.", href: "/keturraciu-nuoma#rezervuoti", label: "Rezervuoti keturračius" },
    },
  },
  {
    match: /nakvyn|nameli|kemper/,
    topic: {
      label: "Nakvynė",
      service: "cabins",
      page: "nakvyne",
      cta: { title: "Pasilik iki ryto", body: "Nameliai prie vandens dviem arba keturiems. Pasirink datas ir pamatysi, kas laisva.", href: "/nakvyne#rezervuoti", label: "Tikrinti laisvas datas" },
    },
  },
  {
    match: /svent|gimtadien|renginy|imon|krikstyn/,
    topic: {
      label: "Šventės",
      service: "party",
      page: "sventes",
      cta: { title: "Susidėliok šventę", body: "Pasirink erdvę, svečių skaičių ir pramogas, pamatyk preliminarią kainą ir atsiųsk užklausą.", href: "/sventes#rezervuoti", label: "Skaičiuoti šventės kainą" },
    },
  },
];

export const GENERAL_TOPIC: ArticleTopic = {
  label: "Vanduo Marse",
  service: "cabins",
  page: null,
  cta: { title: "Pasimatom Marse", body: "Pirtis, nakvynė prie vandens ir keturračiai apie 20 minučių nuo Kauno centro. Pasirink veiklą ir laisvą datą.", href: "/rezervacija", label: "Rezervuoti" },
};

/** Topic read from the slug (Latin letters only), first match wins; articles about nothing in particular get the general one. */
export function articleTopic({ slug }: Pick<Article, "slug">, hiddenPages: readonly string[] = []): ArticleTopic {
  const topic = TOPICS.find(({ match }) => match.test(slug))?.topic ?? GENERAL_TOPIC;
  return topic.page && hiddenPages.includes(topic.page) ? { ...topic, cta: GENERAL_TOPIC.cta } : topic;
}
