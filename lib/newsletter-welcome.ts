import "server-only";
import { createHash } from "node:crypto";
import { SUBSCRIBERS_HREF } from "@/lib/admin/permissions";
import { brandedEmailHtml } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/resend";
import { recordStaffNotification } from "@/lib/staff-notifications";
import { SOURCE_LABEL, type SubscriberSource } from "@/lib/subscribers";
import { createAdminClient } from "@/lib/supabase/admin";

/** The footer form is public, so someone could submit other people's addresses: past this many a hour no e-mail goes out. */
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

/**
 * Greets a new subscriber once: a thank-you e-mail to them and an owner-only bell notification (ADR-0177).
 * False when the address was greeted before or the database is unavailable. Never throws.
 */
export async function welcomeSubscriber(email: string, source: SubscriberSource): Promise<boolean> {
  const address = email.trim().toLowerCase();
  try {
    const admin = createAdminClient();
    const emailHash = createHash("sha256").update(address).digest("hex");
    // The primary key is the claim: of two callers only one inserts.
    const { error } = await admin.from("newsletter_welcomes").insert({ email_hash: emailHash, source });
    if (error) {
      if (error.code !== "23505") console.error("newsletter_welcomes insert failed:", error.message);
      return false;
    }
    const { count } = await admin
      .from("newsletter_welcomes")
      .select("email_hash", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - HOUR_MS).toISOString());

    await Promise.allSettled([
      (count ?? 0) <= EMAILS_PER_HOUR ? sendThankYou(address) : Promise.resolve(false),
      recordStaffNotification({
        kind: "prenumerata",
        permissions: ["owner"],
        title: "Naujas prenumeratorius",
        body: `${address}\n${SOURCE_LABEL[source]}`,
        href: SUBSCRIBERS_HREF,
      }),
    ]);
    return true;
  } catch {
    console.error("Newsletter welcome failed (no service key?)");
    return false;
  }
}
