import { ascii } from "@/lib/sms/ascii";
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

/** The long link (e-mail); the token is 64 hex characters, so it cannot be guessed. */
export const reviewUrl = (token: string, origin: string = SITE_URL) => `${origin}/atsiliepimas/${token}`;

/** The shortest canonical host: `vanduomarse.lt` redirects to www and keeps the path, so the SMS link saves four characters. */
export const SHORT_LINK_ORIGIN = "https://vanduomarse.lt";

/** The SMS link: a 9-character code (about 44 bits) that opens the same review page. */
export const shortReviewUrl = (code: string, origin: string = SHORT_LINK_ORIGIN) => `${origin}/a/${code}`;

/** What was visited, for the message: the title, the start date and, when there is one, the start time. */
export interface ReviewVisit {
  title: string | null;
  /** yyyy-mm-dd */
  date: string | null;
  /** HH:MM */
  time: string | null;
  service: ReviewService;
}

/** "12-04 18:00" (or "12-04"). */
export function visitWhen(date: string | null, time: string | null): string {
  const monthDay = date && /^\d{4}-\d{2}-\d{2}/.test(date) ? date.slice(5, 10) : "";
  return [monthDay, time].filter(Boolean).join(" ");
}

const SMS_MAX = 160;

/**
 * ASCII only (one GSM segment, see `lib/sms/ascii.ts`), at most 160 characters:
 * "Vanduo Marse: aciu uz apsilankyma! Pirtis 12-04 18:00. Ivertinkite (30 s): https://vanduomarse.lt/a/k3f9x2abc".
 * A long title is cut so the whole text still fits.
 */
export function reviewSmsText(visit: ReviewVisit, url: string): string {
  const when = visitWhen(visit.date, visit.time);
  const head = "Vanduo Marse: aciu uz apsilankyma!";
  const tail = `Ivertinkite (30 s): ${url}`;
  const fixed = head.length + tail.length + 3 + (when ? when.length + 1 : 0);
  const title = ascii((visit.title ?? REVIEW_SERVICE_LABEL[visit.service]).trim()).slice(0, Math.max(0, SMS_MAX - fixed)).trim();
  const what = [title, when].filter(Boolean).join(" ");
  return `${head} ${what ? `${what}. ` : ""}${tail}`;
}

export function reviewEmailParagraphs(firstName: string, visit: ReviewVisit, reference: string): string[] {
  const when = visitWhen(visit.date, visit.time);
  const what = [visit.title ?? REVIEW_SERVICE_LABEL[visit.service], when].filter(Boolean).join(", ");
  return [
    firstName ? `Sveiki, ${firstName},` : "Sveiki,",
    `dėkojame, kad aplankėte Vanduo Marse (${what}; ${reference}). Kaip jums sekėsi?`,
    "Jūsų nuomonė padeda mums tobulėti: įvertinimas užtrunka apie pusę minutės, prisijungti nereikia.",
  ];
}
