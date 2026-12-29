import type { ComponentProps, ReactNode } from "react";
import { StepperControls } from "./stepper";

/** A popup's footer row: the total on the left, how many people on the right (owner). */
export function PriceWithQuantity({ price, note, ...stepper }: ComponentProps<typeof StepperControls> & { price: ReactNode; /** A short line under both, at full width. */ note?: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">{price}</div>
        <div className="grid shrink-0 justify-items-end gap-1">
          <span className="text-micro uppercase text-copy">{stepper.label}</span>
          <StepperControls {...stepper} />
        </div>
      </div>
      {note ? <p className="text-xs text-copy">{note}</p> : null}
    </div>
  );
}
