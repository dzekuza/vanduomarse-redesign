import "server-only";
import { brandedEmailHtml } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/resend";
import { MAIN_CONTACT } from "@/lib/contacts";
import { isReviewService, reviewEmailParagraphs, reviewSmsText, reviewUrl, shortReviewUrl } from "@/lib/review-text";
import { vilniusHour } from "@/lib/sauna";
import { sendSms } from "@/lib/sms/twilio";
import { createAdminClient } from "@/lib/supabase/admin";

/** Requests go out between these Vilnius hours (the first run of the day is "the next morning"; later runs retry failures). */
export const SEND_FROM_HOUR = 10;
export const SEND_UNTIL_HOUR = 20;

export const inSendWindow = (now: Date = new Date()) => {
  const hour = vilniusHour(now);
  return hour >= SEND_FROM_HOUR && hour < SEND_UNTIL_HOUR;
};

/**
 * Asks the customers of yesterday's visits for a review (ADR-0165). The database picks and claims the visits
 * (`claim_review_requests`: confirmed or done only, once per booking, opt-outs and a 30-day gap per contact respected);
 * this sends the SMS to the phone and the e-mail to the confirmed account address, then marks the row sent.
 * A row nobody could be reached for stays unsent and is retried (3 attempts, 45 minutes apart).
 */
export async function sendReviewRequests(): Promise<{ claimed: number; sent: number }> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("claim_review_requests", { p_limit: 50 });
  if (error) throw new Error(`claim_review_requests: ${error.message}`);

  let sent = 0;
  for (const row of data) {
    if (!isReviewService(row.service)) continue;
    const url = reviewUrl(row.token);
    const visit = { service: row.service, title: row.visit_title, date: row.starts_on, time: row.visit_time };
    const firstName = row.customer_name.trim().split(/\s+/)[0] ?? "";
    const paragraphs = reviewEmailParagraphs(firstName, visit, row.reference);
    const subject = "Kaip jums sekėsi Vanduo Marse?";
    const button = { label: "Palikti atsiliepimą", href: url };
    const [sms, email] = await Promise.all([
      row.phone ? sendSms(row.phone, reviewSmsText(visit, shortReviewUrl(row.code))) : Promise.resolve(false),
      row.email
        ? sendEmail({
            to: row.email,
            subject,
            text: [...paragraphs, `${button.label}: ${url}`, `Klausimai? ${MAIN_CONTACT.email}, ${MAIN_CONTACT.phone}`].join("\n\n"),
            html: brandedEmailHtml({ subject, paragraphs, button }),
          })
        : Promise.resolve(false),
    ]);
    const via = [...(sms ? ["sms"] : []), ...(email ? ["email"] : [])];
    if (via.length === 0) continue;
    const { error: markError } = await supabase.rpc("mark_review_sent", { p_id: row.id, p_via: via });
    if (markError) console.error("Review requests: mark sent", markError.message);
    sent += 1;
  }
  return { claimed: data.length, sent };
}
