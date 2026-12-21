import "server-only";
import { brandedEmailHtml } from "@/lib/email/layout";
import { sendEmail } from "@/lib/email/resend";
import { ascii } from "@/lib/sms/ascii";
import { sendSms } from "@/lib/sms/twilio";
import { SITE_URL } from "@/lib/site";
import { recordStaffNotification } from "@/lib/staff-notifications";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Tells the staff member who created a sauna session about a booking on it: SMS, e-mail and their own bell row
 * (ADR-0183), unless they switched SMS and e-mail off on /admin/profilis (ADR-0192; the bell row stays). Owners are left out (they are already told through /admin/pranesimai), as is anyone no longer active or
 * without the `pirtis` permission. Never throws.
 */

export type SessionNews = "nauja" | "apmoketa" | "atsaukta";

const HEADING: Record<SessionNews, string> = {
  nauja: "Nauja registracija į jūsų seansą",
  apmoketa: "Apmokėta registracija į jūsų seansą",
  atsaukta: "Klientas atšaukė registraciją į jūsų seansą",
};

const KIND = { nauja: "uzklausa", apmoketa: "mokejimas", atsaukta: "atsaukta" } as const;

export async function notifySessionCreator(references: string[], news: SessionNews): Promise<boolean> {
  if (references.length === 0) return false;
  try {
    const admin = createAdminClient();
    const { data: tickets, error } = await admin
      .from("event_tickets")
      .select("reference, customer_name, customer_phone, people, events!inner(title, date, start_time, category, event_creators(staff(user_id, email, phone, active, notify_own_sessions, staff_roles(is_owner, permissions))))")
      .in("reference", references)
      .eq("events.category", "pirtis");
    if (error) {
      console.error("session notify: ticket read failed:", error.message);
      return false;
    }
    const sent = await Promise.all(
      tickets.map(async (t) => {
        const staff = t.events.event_creators?.staff;
        const role = staff?.staff_roles;
        if (!staff?.active || !role || role.is_owner || !role.permissions.includes("pirtis")) return false;
        const session = `${t.events.title}, ${t.events.date} ${t.events.start_time.slice(0, 5)}`;
        const guest = [t.customer_name, t.customer_phone, `${t.people} asm.`].filter(Boolean).join(", ");
        const heading = HEADING[news];
        const results = await Promise.all([
          staff.notify_own_sessions ? sendSms(staff.phone, ascii(`Vanduo Marse: ${heading}. ${session}. ${guest}`)) : Promise.resolve(false),
          staff.notify_own_sessions ? sendEmail({
            to: staff.email,
            subject: `${heading}: ${session}`,
            text: [heading, session, guest, `${SITE_URL}/admin/pirtis`].join("\n\n"),
            html: brandedEmailHtml({ kicker: "Seansas", paragraphs: [`${heading}:`, { strong: session }, guest], button: { label: "Atidaryti admin", href: `${SITE_URL}/admin/pirtis` } }),
          }) : Promise.resolve(false),
          recordStaffNotification({ kind: KIND[news], permissions: ["pirtis"], staffId: staff.user_id, title: heading, body: `${session}\n${guest}`, reference: t.reference, href: "/admin/pirtis" }),
        ]);
        return results.some(Boolean);
      }),
    );
    return sent.some(Boolean);
  } catch {
    console.error("session notify failed");
    return false;
  }
}
