"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { normalizeEmail } from "@/lib/meta-capi";
import { newsletterSchema } from "@/lib/newsletter-schema";
import { skipWelcome, welcomeSubscriber } from "@/lib/newsletter-welcome";
import { isSubscribed, subscribeContact } from "@/lib/omnisend-contact";

export type NewsletterResult = { ok: true } | { error: string };

/** Footer signup: validates, then subscribes the e-mail in Omnisend with the consent record (ADR-0156). */
export async function subscribeToNewsletter(input: unknown): Promise<NewsletterResult> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Patikrink el. pašto adresą." };
  // A filled honeypot is a bot: answer as if it worked, send nothing.
  if (parsed.data.website) return { ok: true };

  const email = normalizeEmail(parsed.data.email);
  if (!email) return { error: "Patikrink el. pašto adresą." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
  // Asked before subscribing: afterwards everyone is subscribed.
  const already = await isSubscribed(email);
  const ok = await subscribeContact(email, { ip, userAgent: h.get("user-agent") });
  if (!ok) return { error: "Nepavyko užsiprenumeruoti. Pabandyk dar kartą vėliau." };
  // The thank-you e-mail and the admin notification go out after the form has answered.
  after(async () => {
    if (already) await skipWelcome(email, "footer");
    else await welcomeSubscriber(email, "footer");
  });
  return { ok: true };
}
