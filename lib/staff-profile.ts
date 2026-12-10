import { z } from "zod";

/** What an owner saves on a staff profile; `master` only for a pirtininkai role. */
export const staffProfileSchema = z.object({
  userId: z.uuid(),
  name: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(600),
  /** Empty = no SMS; left out = keep the stored number. */
  phone: z.string().trim().max(30).optional(),
  master: z
    .object({
      price: z.number().min(0).max(100000),
      minHours: z.number().int().min(1).max(12),
      listed: z.boolean(),
      /** A not-yet-linked pirtininkas record to take over (first save only). */
      linkMasterId: z.string().regex(/^[a-z0-9-]+$/).max(60).optional(),
    })
    .optional(),
});

export type StaffProfileInput = z.input<typeof staffProfileSchema>;
