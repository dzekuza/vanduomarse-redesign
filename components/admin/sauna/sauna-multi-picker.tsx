"use client";

import type { Sauna } from "@/lib/sauna";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

interface SaunaMultiPickerProps {
  id: string;
  /** Saunas to choose from, in display order (active ones, plus any already chosen). */
  saunas: readonly Sauna[];
  value: readonly string[];
  /** The new choice, always in the saunas' display order. */
  onChange: (next: string[]) => void;
  invalid?: boolean;
  describedBy?: string;
  /** A short line under each sauna's name ("Iki 10 žm.", "Šiuo laiku užimta"). */
  detail?: (sauna: Sauna) => string;
  /** Saunas that cannot be ticked now (shown dimmed); an already ticked one can still be unticked. */
  unavailable?: (sauna: Sauna) => boolean;
  /** One sauna at a time (a private booking): ticking another one replaces the choice, and there is no "Visos pirtys". */
  single?: boolean;
}

/**
 * Several saunas at once, with a "Visos pirtys" shortcut (ADR-0151): a sauna session held in more than one sauna, or a
 * staff reservation of several saunas for the same time.
 */
export function SaunaMultiPicker({
  id,
  saunas,
  value,
  onChange,
  invalid,
  describedBy,
  detail,
  unavailable,
  single = false,
}: SaunaMultiPickerProps) {
  const chosen = new Set(value);
  const set = (next: Set<string>) =>
    onChange(saunas.filter((s) => next.has(s.id)).map((s) => s.id));
  const toggle = (saunaId: string, on: boolean) => {
    if (single) {
      onChange(on ? [saunaId] : []);
      return;
    }
    const next = new Set(chosen);
    if (on) next.add(saunaId);
    else next.delete(saunaId);
    set(next);
  };
  const open = saunas.filter((s) => chosen.has(s.id) || !unavailable?.(s));
  const all = open.length > 0 && open.every((s) => chosen.has(s.id));

  return (
    <fieldset
      id={id}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className="space-y-2"
    >
      <legend className="sr-only">Pirtys</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {saunas.map((s) => {
          const checked = chosen.has(s.id);
          const off = !checked && !!unavailable?.(s);
          return (
            <label
              key={s.id}
              className={cn(
                "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border px-3 py-2 transition-colors hover:border-primary",
                checked && "border-primary bg-muted",
                off && "pointer-events-none opacity-50",
                invalid && !checked && "border-destructive",
              )}
            >
              <Checkbox
                className="mt-0.5"
                checked={checked}
                disabled={off}
                onCheckedChange={(c) => toggle(s.id, c === true)}
              />
              <span className="min-w-0">
                <span className="block text-sm font-bold">
                  {s.name}
                  {s.active ? null : (
                    <span className="font-normal text-muted-foreground">
                      {s.comingSoon ? " (netrukus)" : " (paslėpta)"}
                    </span>
                  )}
                </span>
                {detail ? (
                  <span className="block text-xs text-muted-foreground">
                    {detail(s)}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      {saunas.length > 1 && !single ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          aria-pressed={all}
          disabled={all}
          onClick={() => set(new Set(open.map((s) => s.id)))}
        >
          Visos pirtys
        </Button>
      ) : null}
    </fieldset>
  );
}
