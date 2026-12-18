import type { NotificationRecipient, StaffMember } from "@/lib/admin/types";
import { topicLabel } from "@/lib/notification-topics";

const tail = (phone: string) => phone.replace(/\D/g, "").slice(-8);

/** The notification recipient that belongs to a staff member: same e-mail, else same phone number. */
export function findStaffRecipient(member: StaffMember, recipients: NotificationRecipient[]): NotificationRecipient | undefined {
  const email = member.email.toLowerCase();
  const byEmail = recipients.find((r) => r.email?.toLowerCase() === email);
  if (byEmail) return byEmail;
  if (!member.phone || tail(member.phone).length < 8) return undefined;
  return recipients.find((r) => r.phone && tail(r.phone) === tail(member.phone as string));
}

/** One line for the staff list: what this person is told about. */
export function recipientSummary(recipient: NotificationRecipient | undefined): string {
  if (!recipient) return "Pranešimų negauna";
  if (!recipient.active) return "Pranešimai išjungti";
  if (recipient.topics.includes("visi")) return "Pranešimai: visi";
  return `Pranešimai: ${recipient.topics.map((t) => topicLabel(t).toLowerCase()).join(", ")}`;
}
