import "server-only";
import { SUBSCRIBERS_HREF } from "@/lib/admin/permissions";
import { brandedEmailHtml } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/resend";
import { hashSubscriberEmail } from "@/lib/phone-verification";
import { recordStaffNotification } from "@/lib/staff-notifications";
import { SOURCE_LABEL, type SubscriberSource } from "@/lib/subscribers";
import { createAdminClient } from "@/lib/supabase/admin";

/** The footer form is public, so someone could submit other people's addresses: past this many an hour the rest wait. */
const EMAILS_PER_HOUR = 60;
const HOUR_MS = 60 * 60 * 1000;

const SUBJECT = "Ačiū, kad prenumeruoji Marso naujienas!";
const PARAGRAPHS = [
  "Labas!",
  "Ačiū, kad užsiprenumeravai „Vanduo Marse“ naujienas.",
  "Nuolaidas, renginius ir naujus pirties seansus sužinosi pirmas.",
  "Jei užsiprenumeravai ne tu arba nebenori gauti naujienų, atsakyk į šį laišką ir mes tave išbrauksime.",
];

const sendThankYou = (to: string) =>
  sendEmail({
    to,
    subject: SUBJECT,
    text: PARAGRAPHS.join("\n\n"),
    html: brandedEmailHtml({ subject: SUBJECT, kicker: "Naujienlaiškis", paragraphs: PARAGRAPHS }),
  });

const clean = (email: string) => email.trim().toLowerCase();

/** Claims the address, so it is greeted once: of two callers only one inserts. False when it was claimed before. */
async function claim(address: string, source: SubscriberSource): Promise<boolean> {
  const { error } = await createAdminClient().from("newsletter_welcomes").insert({ email_hash: hashSubscriberEmail(address), source });
  if (error && error.code !== "23505") console.error("newsletter_welcomes insert failed:", error.message);
  return !error;
}

/** Marks an address that was subscribed already, so neither the form nor the cron greets it. Never throws. */
export async function skipWelcome(email: string, source: SubscriberSource): Promise<void> {
  try {
    await claim(clean(email), source);
  } catch {
    console.error("Newsletter welcome skip failed (no service key?)");
  }
}

/**
 * Greets a new subscriber once: a thank-you e-mail to them and an owner-only bell notification (ADR-0180).
 * Past the hourly limit nothing is claimed, so a later cron run tries again. True when this call greeted the address
 * and the e-mail was accepted. Never throws.
 */
export async function welcomeSubscriber(email: string, source: SubscriberSource): Promise<boolean> {
  const address = clean(email);
  try {
    const { count, error } = await createAdminClient()
      .from("newsletter_welcomes")
      .select("email_hash", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - HOUR_MS).toISOString());
    // No count means the limit cannot be checked: send nothing.
    if (error || count === null || count >= EMAILS_PER_HOUR) return false;
    if (!(await claim(address, source))) return false;

    const [sent] = await Promise.all([
      sendThankYou(address),
      recordStaffNotification({
        kind: "prenumerata",
        permissions: ["owner"],
        title: "Naujas prenumeratorius",
        body: `${address}\n${SOURCE_LABEL[source]}`,
        href: SUBSCRIBERS_HREF,
      }),
    ]);
    // Not retried: a timed-out send may still arrive, and a second one is worse.
    if (!sent) console.error("Newsletter thank-you e-mail was not sent");
    return sent;
  } catch (error) {
    console.error("Newsletter welcome failed:", error instanceof Error ? error.message : error);
    return false;
  }
}
