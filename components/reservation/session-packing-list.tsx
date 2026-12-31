import { CoatHangerIcon, FootprintsIcon, OrangeIcon, SockIcon, TowelIcon } from "@phosphor-icons/react";

const ITEMS = [
  { icon: TowelIcon, label: "Rankšluostis" },
  { icon: FootprintsIcon, label: "Šlepetės" },
  { icon: CoatHangerIcon, label: "Chalatas" },
  { icon: SockIcon, label: "Šiltos kojinės" },
  { icon: OrangeIcon, label: "Lengvi užkandžiai" },
] as const;

/** What to bring, under "Apie seansą" of every session popup, short enough to screenshot (owner, 2026-12-31). */
export function SessionPackingList() {
  return (
    <section className="space-y-3 border border-line p-3">
      <h3 className="text-micro font-bold uppercase">Rekomenduojame pasiimti</h3>
      <ul className="space-y-2">
        {ITEMS.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-3 text-xs">
            <Icon size={20} aria-hidden className="shrink-0" />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
