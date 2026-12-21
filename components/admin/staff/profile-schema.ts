import { z } from "zod";

export const NEW_RECORD = "naujas";

/** Form values are strings (inputs). The pirtininkas fields are checked only for a pirtininkai role. */
export const profileSchema = (isMaster: boolean) =>
  z
    .object({
      name: z.string().trim().min(2, "Įveskite vardą.").max(60, "Daugiausia 60 simbolių."),
      bio: z.string().trim().max(600, "Daugiausia 600 simbolių."),
      phone: z.string().trim().max(30, "Per ilgas numeris.").refine((v) => v === "" || /^\+?\d{8,15}$/.test(v.replace(/[\s()-]/g, "")), "Įveskite telefono numerį, pvz. +370 612 34567."),
      linkMasterId: z.string(),
      price: z.string().trim(),
      minHours: z.string().trim(),
      listed: z.boolean(),
    })
    .superRefine((v, ctx) => {
      if (!isMaster) return;
      if (!v.linkMasterId) ctx.addIssue({ code: "custom", path: ["linkMasterId"], message: "Pasirinkite įrašą." });
      if (Number(v.price.replace(",", ".")) > 100000) ctx.addIssue({ code: "custom", path: ["price"], message: "Daugiausia 100000 €." });
      else if (!/^\d+([.,]\d{1,2})?$/.test(v.price)) ctx.addIssue({ code: "custom", path: ["price"], message: "Įveskite kainą, pvz. 250." });
      const hours = Number(v.minHours);
      if (!/^\d+$/.test(v.minHours) || hours < 1 || hours > 12) ctx.addIssue({ code: "custom", path: ["minHours"], message: "Nuo 1 iki 12 val." });
    });

export type ProfileValues = z.infer<ReturnType<typeof profileSchema>>;
