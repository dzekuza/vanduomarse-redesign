import { z } from "zod";

/** The footer newsletter signup (`NewsletterSignup`, `subscribeToNewsletter`). `website` is a honeypot: people leave it empty, the action ignores a filled one. */
export const newsletterSchema = z.object({
  email: z.email("Patikrink el. pašto adresą.").max(120, "Patikrink el. pašto adresą."),
  consent: z.literal(true, { error: "Pažymėk sutikimą, kad galėtume siųsti naujienas." }),
  website: z.string().max(200).optional(),
});
export type NewsletterValues = z.input<typeof newsletterSchema>;
