import { RESERVATION_TYPES, RESERVATION_TYPE_LABEL, serviceHref } from "@/lib/reservation-links";

export interface NavLink {
  href: string;
  label: string;
  /** Shown as a dropdown under the desktop link and as small links under the big one in the menu panel. */
  children?: readonly { href: string; label: string }[];
}

/** Primary navigation of the public site: the desktop header and the big links of the menu panel. */
export const NAV_LINKS: readonly NavLink[] = [
  {
    href: "/#pramogos-ir-poilsis",
    label: "Pramogos ir poilsis",
    // Sessions and private hire share /pirtis, so they are one entry. CIONGO quads go last (owner).
    children: RESERVATION_TYPES.filter((type) => type !== "private" && type !== "keturraciai").map((type) => ({
      href: serviceHref(type),
      label: type === "session" ? "Pirtis" : RESERVATION_TYPE_LABEL[type],
    })).concat([
      { href: "/sventes", label: "Šventės" },
      { href: "/restoranas", label: "Skoniai" },
      { href: serviceHref("keturraciai"), label: RESERVATION_TYPE_LABEL.keturraciai },
    ]),
  },
  { href: "/renginiai", label: "Renginiai" },
  { href: "/skaiciuokle", label: "Šventės skaičiuoklė" },
  { href: "/kuponai", label: "Dovanų kuponai" },
  { href: "/straipsniai", label: "Straipsniai" },
];

/** Customer account: an icon button beside the "Rezervuok" CTA instead of a text link. */
export const ACCOUNT_LINK = { href: "/paskyra", label: "Mano rezervacijos" } as const;

/** Sections of the home page, listed under the big links of the menu panel. */
export const SECTION_LINKS = [
  { href: "/", label: "Pradžia" },
  { href: "/#pramogos-ir-poilsis", label: "Pramogos ir poilsis" },
  { href: "/#sventes", label: "Šventės ir renginiai" },
  { href: "/#vieta", label: "Kaip atvykti" },
  { href: "/#klausimai", label: "Klausimai" },
] as const;
