"use server";

import { z } from "zod";
import { fail, staffClient, type ActionResult } from "@/lib/admin/action-helpers";
import type { ContactPage } from "@/lib/omnisend-contact-list";
import { loadContactPage, loadWebsiteSubscribers } from "@/lib/omnisend-subscribers";
import type { Subscriber } from "@/lib/subscribers";

/**
 * Klientai → Omnisend (ADR-0215). Omnisend holds this personal data, so no database rule protects it: owners only.
 * Server actions rather than page params, so a searched e-mail never lands in a URL.
 */

const UNAVAILABLE = "Nepavyko gauti sąrašo iš Omnisend.";
const pageSchema = z.object({ after: z.string().max(500).optional(), email: z.email().optional() });

export async function listOmnisendContacts(input: { after?: string; email?: string }): Promise<ActionResult<ContactPage>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const parsed = pageSchema.safeParse(input);
  if (!parsed.success) return fail("Įveskite visą el. pašto adresą.", "invalid");
  const page = await loadContactPage(parsed.data);
  // Plain `{ data }`, not `done()`: a read must not revalidate the admin pages.
  return page ? { data: page } : fail(UNAVAILABLE, "db");
}

export async function listWebsiteSubscribers(): Promise<ActionResult<Subscriber[]>> {
  const ctx = await staffClient("owner");
  if (!ctx.ok) return ctx.error;
  const subscribers = await loadWebsiteSubscribers();
  return subscribers ? { data: subscribers } : fail(UNAVAILABLE, "db");
}
