import { SITE_URL } from "@/lib/site";

/** The services a review request can be about (the `reviews.service` check in the database). */
export const REVIEW_SERVICES = ["pirtis", "nakvyne", "renginys", "keturraciai"] as const;
export type ReviewService = (typeof REVIEW_SERVICES)[number];

export const REVIEW_SERVICE_LABEL: Record<ReviewService, string> = {
  pirtis: "Pirtis",
  nakvyne: "Nakvynė",
  renginys: "Renginys",
  keturraciai: "Keturračiai",
};

export const isReviewService = (value: string): value is ReviewService => (REVIEW_SERVICES as readonly string[]).includes(value);

/** The link in the SMS and e-mail; the token is 64 hex characters, so it cannot be guessed. */
export const reviewUrl = (token: string, origin: string = SITE_URL) => `${origin}/atsiliepimas/${token}`;

/** ASCII only (one GSM segment, see `lib/sms/notify.ts`). */
export const reviewSmsText = (url: string) => `Vanduo Marse: aciu uz apsilankyma! Ivertinkite (30 s): ${url}`;

export function reviewEmailParagraphs(firstName: string, service: ReviewService, reference: string): string[] {
  return [
    firstName ? `Sveiki, ${firstName},` : "Sveiki,",
    `dėkojame, kad aplankėte Vanduo Marse (${REVIEW_SERVICE_LABEL[service].toLowerCase()}, ${reference}). Kaip jums sekėsi?`,
    "Jūsų nuomonė padeda mums tobulėti: įvertinimas užtrunka apie pusę minutės, prisijungti nereikia.",
  ];
}
