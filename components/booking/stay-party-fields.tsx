"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { StayType } from "@/lib/cabin";
import { SIRVOY_MAX_GUESTS } from "@/lib/sirvoy";
import { cn } from "@/lib/utils";

/** The select value for "every cabin type". */
export const ALL_TYPES = "all";

/** "1 svečias", "2 svečiai", "10 svečių". */
export const partyLabel = (guests: number) => `${guests} ${guests === 1 ? "svečias" : guests % 10 === 0 ? "svečių" : "svečiai"}`;

const TRIGGER = "w-full rounded-none border-0 px-3 data-[size=default]:h-14";

interface StayPartyFieldsProps {
  types: StayType[];
  typeId: string;
  onTypeChange: (typeId: string) => void;
  guests: number;
  onGuestsChange: (guests: number) => void;
}

/** Cabin type and party size, asked before Sirvoy opens so it can start on the matching free cabins. */
export function StayPartyFields({ types, typeId, onTypeChange, guests, onGuestsChange }: StayPartyFieldsProps) {
  const fields = [
    {
      label: "Namelis",
      value: typeId,
      onChange: onTypeChange,
      options: [{ value: ALL_TYPES, label: "Visi" }, ...types.map((type) => ({ value: type.id, label: type.label.replace("Namelis ", "") }))],
    },
    {
      label: "Svečiai",
      value: String(guests),
      onChange: (value: string) => onGuestsChange(Number(value)),
      options: Array.from({ length: SIRVOY_MAX_GUESTS }, (_, i) => ({ value: String(i + 1), label: partyLabel(i + 1) })),
    },
  ];

  return (
    <div data-slot="party-fields" className="grid grid-cols-2 border border-ink">
      {fields.map((field, index) => (
        <Select key={field.label} value={field.value} onValueChange={field.onChange}>
          <SelectTrigger aria-label={field.label} className={cn(TRIGGER, index === 1 && "border-l border-ink")}>
            <span className="flex min-w-0 flex-col items-start">
              <span className="text-micro font-bold uppercase">{field.label}</span>
              <span className="w-full truncate text-left text-xs">
                <SelectValue />
              </span>
            </span>
          </SelectTrigger>
          <SelectContent position="popper" className="border-0 bg-white p-2 shadow-float ring-0">
            {field.options.map((option) => (
              <SelectItem key={option.value} value={option.value} className="min-h-11">{option.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
    </div>
  );
}
