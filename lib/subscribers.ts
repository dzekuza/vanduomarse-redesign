import { csvDateTime, toCsv } from "@/lib/admin/export";

/**
 * Website newsletter signups as the admin lists them (ADR-0179). Omnisend is the only record of them; a contact
 * came from the site when it carries a consent from the footer form or from an Omnisend pop-up form.
 */

export type SubscriberSource = "footer" | "popup";

export interface Subscriber {
  id: string;
  email: string;
  name: string;
  sources: SubscriberSource[];
  /** Names of the pop-up forms the person filled. */
  forms: string[];
  /** ISO time of the latest website consent. */
  signedUpAt: string;
  subscribed: boolean;
  /** ISO time of the oldest sign of a subscription: older than `signedUpAt` when the person signed up again. */
  subscribedSince: string;
}

export const SOURCE_LABEL: Record<SubscriberSource, string> = { footer: "Poraštės forma", popup: "Pop-up forma" };

/** The parts of an Omnisend contact the list reads. */
export interface OmnisendContact {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  createdAt: string;
  identifiers?: { type: string; id: string; channels?: { email?: { status?: string; statusChangedAt?: string }; sms?: { status?: string } } }[];
  consents?: { channel: string; source?: string; createdAt: string }[];
}

/** The footer form's consent source starts with "api:vanduomarse.lt" (`lib/omnisend-contact.ts`), a pop-up's with "form:<id>". */
export function toSubscriber(contact: OmnisendContact, formNames: ReadonlyMap<string, string>): Subscriber | null {
  const identifier = contact.identifiers?.find((i) => i.type === "email");
  const email = contact.email ?? identifier?.id;
  if (!email) return null;

  const sources = new Set<SubscriberSource>();
  const forms = new Set<string>();
  let signedUpAt = "";
  for (const consent of contact.consents ?? []) {
    const source = consent.source ?? "";
    if (source.startsWith("api:vanduomarse.lt")) sources.add("footer");
    else if (source.startsWith("form:")) {
      sources.add("popup");
      const name = formNames.get(source.split(":")[1] ?? "");
      if (name) forms.add(name);
    } else continue;
    if (consent.createdAt > signedUpAt) signedUpAt = consent.createdAt;
  }
  if (!sources.size) return null;

  const earlier = [identifier?.channels?.email?.statusChangedAt, ...(contact.consents ?? []).filter((c) => c.channel === "email").map((c) => c.createdAt)];
  const subscribedSince = [signedUpAt || contact.createdAt, ...earlier.filter((t) => t !== undefined)].toSorted()[0];

  return {
    id: contact.id,
    email,
    name: [contact.firstName, contact.lastName].filter(Boolean).join(" "),
    sources: [...sources],
    forms: [...forms],
    signedUpAt: signedUpAt || contact.createdAt,
    subscribed: identifier?.channels?.email?.status === "subscribed",
    subscribedSince,
  };
}

export const subscriberStatus = (s: Subscriber) => (s.subscribed ? "Prenumeruoja" : "Atsisakė");

export const subscriberSourceText = (s: Subscriber) =>
  s.sources.map((source) => (source === "popup" && s.forms.length ? s.forms.join(", ") : SOURCE_LABEL[source])).join(", ");

export function subscribersToCsv(rows: readonly Subscriber[]): string {
  return toCsv([
    ["El. paštas", "Vardas", "Šaltinis", "Užsiprenumeravo", "Būsena"],
    ...rows.map((s) => [s.email, s.name, subscriberSourceText(s), csvDateTime(s.signedUpAt), subscriberStatus(s)]),
  ]);
}
