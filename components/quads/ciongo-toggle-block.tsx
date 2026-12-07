import type { ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface CiongoToggleBlockProps {
  /** Id of the switch, so the title labels it. */
  id: string;
  icon: ReactNode;
  title: string;
  on: boolean;
  /** Left out for a part that cannot be switched off. */
  onChange?: (on: boolean) => void;
  /** What shows while the block is on; the colours there are inverted (dust on ink). */
  children: ReactNode;
  /** One line while the block is off. */
  offNote: ReactNode;
}

/** A part of the CIONGO package the visitor switches on or off (owner): dark with its choices while on, outlined while off. */
export function CiongoToggleBlock({ id, icon, title, on, onChange, children, offNote }: CiongoToggleBlockProps) {
  return (
    <div className={cn("border px-3 py-2", on ? "border-ink bg-ink text-dust" : "border-line")}>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <label htmlFor={onChange ? id : undefined} className="flex items-center gap-2 text-sm font-bold">{icon} {title}</label>
        {onChange ? <Switch size="lg" id={id} checked={on} onCheckedChange={onChange} className="data-checked:bg-rust" /> : null}
      </div>
      {on ? <div className="space-y-3 border-t border-dust/20 pt-3 pb-1">{children}</div> : <p className="pb-1 text-xs leading-relaxed text-copy">{offNote}</p>}
    </div>
  );
}
