import { Cta } from "@/components/cta";
import { cn } from "@/lib/utils";

export interface PlanContinueAction {
  disabled: boolean;
  onClick: () => void;
  label?: string;
}

export const PLAN_PRIMARY_CLASS = "relative w-full justify-center px-12 text-center [&>svg]:absolute [&>svg]:right-4";

/**
 * The one booking button under a summary. How to pay (card now or on site) is chosen in the checkout dialog it opens, not here
 * (ADR-0147).
 */
export function PlanActions({ continueAction, className }: { continueAction: PlanContinueAction; className?: string }) {
  return (
    <div className={cn("grid w-full gap-2", className)}>
      <Cta tone="dark" small className={PLAN_PRIMARY_CLASS} disabled={continueAction.disabled} onClick={continueAction.onClick}>
        {continueAction.label ?? "Rezervuoti"}
      </Cta>
    </div>
  );
}
