/** One page of the whole Omnisend contact base as Klientai → Omnisend lists it. ADR-0215 */
import type { OmnisendContact } from "@/lib/subscribers";

export const CONTACTS_PAGE_SIZE = 100;

export interface ContactRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  emailSubscribed: boolean;
  smsSubscribed: boolean;
  /** ISO time the contact was added to Omnisend. */
  addedAt: string;
}

export interface ContactPage {
  contacts: ContactRow[];
  /** Cursor of the next page; null on the last one. */
  next: string | null;
}

export function toContactRow(contact: OmnisendContact): ContactRow {
  const email = contact.identifiers?.find((i) => i.type === "email");
  const phone = contact.identifiers?.find((i) => i.type === "phone");
  return {
    id: contact.id,
    name: [contact.firstName, contact.lastName].filter(Boolean).join(" "),
    email: contact.email ?? email?.id ?? "",
    phone: phone?.id ?? "",
    emailSubscribed: email?.channels?.email?.status === "subscribed",
    smsSubscribed: phone?.channels?.sms?.status === "subscribed",
    addedAt: contact.createdAt,
  };
}
