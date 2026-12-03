"use client";

import { OptionToggle } from "@/components/calculator/option-toggle";
import { formatEuro } from "@/lib/coupons";

interface PetOptionProps {
  fee: number;
  checked: boolean;
  onChange: (next: boolean) => void;
}

/** "Coming with a pet" on a stay booking; the fee is the stay type's, charged once per booking. */
export function PetOption({ fee, checked, onChange }: PetOptionProps) {
  return <OptionToggle label="Atvyksiu su augintiniu" hint={`+${formatEuro(fee)} už rezervaciją`} checked={checked} onChange={onChange} />;
}
