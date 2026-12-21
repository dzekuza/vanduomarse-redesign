import { z } from "zod";

/** What a staff member saves on their own profile (ADR-0190). `listed` only matters for a linked pirtininkas record. */
export const ownProfileSchema = z.object({
  name: z.string().trim().min(2, "Įveskite vardą.").max(60, "Daugiausia 60 simbolių."),
  bio: z.string().trim().max(600, "Daugiausia 600 simbolių."),
  /** Empty = no SMS about registrations to their sessions. */
  phone: z.string().trim().max(30, "Per ilgas numeris.").refine((v) => v === "" || /^\+?\d{8,15}$/.test(v.replace(/[\s()-]/g, "")), "Įveskite telefono numerį, pvz. +370 612 34567."),
  listed: z.boolean().optional(),
  /** SMS and e-mail about bookings on their own sessions. */
  notify: z.boolean(),
});

export type OwnProfileInput = z.input<typeof ownProfileSchema>;
