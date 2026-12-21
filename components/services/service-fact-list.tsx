import { BedIcon, HouseLineIcon, InfoIcon, VanIcon } from "@phosphor-icons/react/dist/ssr";
import type { StayType } from "@/lib/cabin";

interface Fact {
  id: string;
  label: string;
  value: string;
}

/** The facts as inline rows with an icon each: the compact "Informacija" of the calendar preview. */
export function ServiceFactList({ facts, stayTypes = [] }: { facts: Fact[]; stayTypes?: StayType[] }) {
  const iconFor = ({ id, label }: Fact) => {
    const kind = stayTypes.find((type) => type.id === id)?.kind;
    if (kind) return kind === "kemperis" ? VanIcon : HouseLineIcon;
    return label === "Lovos" ? BedIcon : InfoIcon;
  };

  return (
    <ul className="flex flex-wrap gap-x-8 gap-y-3">
      {facts.map((fact) => {
        const Icon = iconFor(fact);
        return (
          <li key={fact.id} className="flex items-start gap-2 text-xs leading-relaxed">
            <Icon size={20} aria-hidden className="shrink-0" />
            <span><span className="font-bold">{fact.label}</span> <span className="text-copy">· {fact.value}</span></span>
          </li>
        );
      })}
    </ul>
  );
}
