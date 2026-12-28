import "server-only";
import { OMNISEND_API, omnisendConfigured, omnisendHeaders } from "@/lib/omnisend";
import { CONTACTS_PAGE_SIZE, toContactRow, type ContactPage } from "@/lib/omnisend-contact-list";
import { toSubscriber, type OmnisendContact, type Subscriber } from "@/lib/subscribers";

/** The tags a website signup carries: the footer form sets its own, Omnisend adds "source: form" for its pop-ups. */
const WEBSITE_TAGS = ["source: website footer", "source: form"];
const MAX_PAGES = 40;

interface ContactsPage {
  contacts?: OmnisendContact[];
  paging?: { hasMore?: boolean; cursors?: { after?: string | null } };
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${OMNISEND_API}${path}`, { headers: omnisendHeaders(), cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Omnisend HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

async function contactsWithTag(tag: string): Promise<OmnisendContact[]> {
  const all: OmnisendContact[] = [];
  let after: string | null | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const query = new URLSearchParams({ tag, limit: "250", ...(after ? { after } : {}) });
    const body = await get<ContactsPage>(`/contacts?${query}`);
    all.push(...(body.contacts ?? []));
    after = body.paging?.hasMore ? body.paging.cursors?.after : null;
    if (!after) return all;
  }
  // A cut-off list would pass for the whole one.
  throw new Error(`Omnisend has more than ${MAX_PAGES} pages tagged "${tag}"`);
}

/** Every website signup, newest first. Null when Omnisend is not configured or did not answer. Personal data: owner-only pages. */
export async function loadWebsiteSubscribers(): Promise<Subscriber[] | null> {
  if (!omnisendConfigured()) return null;
  try {
    const [forms, ...lists] = await Promise.all([
      // Form names only label the rows, so the list still loads without them.
      get<{ forms?: { id: string; name: string }[] }>("/forms").catch(() => ({ forms: [] })),
      ...WEBSITE_TAGS.map(contactsWithTag),
    ]);
    const names = new Map((forms.forms ?? []).map((f) => [f.id, f.name]));
    const byId = new Map(lists.flat().map((c) => [c.id, c]));
    return [...byId.values()]
      .flatMap((c) => toSubscriber(c, names) ?? [])
      .toSorted((a, b) => b.signedUpAt.localeCompare(a.signedUpAt));
  } catch (e) {
    console.error("Omnisend subscriber list failed:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** One page of every contact, newest first, or the one with exactly this e-mail. Null as above. Owner-only. */
export async function loadContactPage({ after, email }: { after?: string; email?: string }): Promise<ContactPage | null> {
  if (!omnisendConfigured()) return null;
  try {
    const query = new URLSearchParams({ limit: String(CONTACTS_PAGE_SIZE), ...(email ? { email } : {}), ...(after ? { after } : {}) });
    const body = await get<ContactsPage>(`/contacts?${query}`);
    return { contacts: (body.contacts ?? []).map(toContactRow), next: body.paging?.hasMore ? (body.paging.cursors?.after ?? null) : null };
  } catch (e) {
    console.error("Omnisend contact page failed:", e instanceof Error ? e.message : e);
    return null;
  }
}
