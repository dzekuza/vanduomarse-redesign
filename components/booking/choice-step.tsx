import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ChoiceStepItem {
  key: string;
  /** The option itself (a `FilterChip` or card with `aria-pressed`), optionally wrapped with its info button. */
  node: ReactNode;
}

interface ChoiceStepProps {
  /** Heading content (icon + label), rendered as the fieldset's legend. */
  legend: ReactNode;
  items: readonly ChoiceStepItem[];
  /** Grid classes for the options (columns, gap). */
  gridClassName: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  /** At the end of the options row (an info button); the options wrap beside it. */
  aside?: ReactNode;
  /** On the heading's line, at the right (a "Keisti" button). */
  action?: ReactNode;
  /** Under the options (a price note, a hint). */
  children?: ReactNode;
}

/**
 * A booking step that picks one option out of several: the heading, then every option with the chosen one highlighted (the
 * option itself shows it with `aria-pressed`). The same markup on every booking panel. Options stay in view after a pick
 * (the owner dropped the fold-and-"Keisti" pattern, ADR-0148); the next step appears once this one is answered.
 */
export function ChoiceStep({ legend, items, gridClassName, id, className, disabled, aside, action, children }: ChoiceStepProps) {
  const options = (
    <div className={gridClassName}>
      {items.map(({ key, node }) => <div key={key} className="relative isolate min-w-0">{node}</div>)}
    </div>
  );
  return (
    <div id={id} className={cn("relative scroll-mt-32", className)}>
      <fieldset disabled={disabled} className="@container min-w-0 disabled:opacity-50">
        <legend className="mb-3 flex items-center gap-2 text-sm font-bold">{legend}</legend>
        {aside ? <div className="flex items-start justify-between gap-2">{options}{aside}</div> : options}
        {children}
      </fieldset>
      {/* Outside the legend, so the group keeps its name; pulled up to centre its 44 px target on the heading line. */}
      {action ? <div className="absolute -top-3 right-0">{action}</div> : null}
    </div>
  );
}
