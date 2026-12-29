/**
 * Sauna masters (pirtininkai): named people a customer can add to a private sauna
 * booking or program. Rows of `public.sauna_masters`. A row linked to a staff account
 * (ADR-0174) takes its name, description and photo from that profile (/admin/darbuotojai);
 * price, shortest session and visibility are also editable in /admin/pirtis.
 * The price is per booking, incl. 21% PVM, and is added on top of the session.
 */
export interface SaunaMaster {
  id: string;
  name: string;
  description: string;
  /** Object path in the `staff-photos` bucket; set from the linked staff profile. */
  photoPath?: string;
  /** Public URL of `photoPath`, added by the readers. */
  photoUrl?: string;
  /** EUR per booking. */
  price: number;
  /** Shortest hourly session he works; programs are not limited by it. */
  minHours: number;
  active: boolean;
  sortOrder: number;
}

/** "Jonas · +250 €" for a picker option. */
export function masterOptionLabel(m: Pick<SaunaMaster, "name" | "price">): string {
  return `${m.name} · +${String(m.price).replace(".", ",")} €`;
}

/** "Rūta Ambrazevičienė" → "ruta-ambrazeviciene": the name is the address of the pirtininkas' own page. */
export const saunaMasterSlug = (name: string) =>
  name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const saunaMasterHref = (name: string) => `/pirtininkai/${saunaMasterSlug(name)}`;
