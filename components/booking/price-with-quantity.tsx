import type { ComponentProps, ReactNode } from "react";
import { StepperControls } from "./stepper";

/** A popup's footer row: the total on the left, how many people on the right (owner). */
export function PriceWithQuantity({ price, ...stepper }: ComponentProps<typeof StepperControls> & { price: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">{price}</div>
      <div className="grid shrink-0 justify-items-end gap-1">
        <span className="text-micro uppercase text-copy">{stepper.label}</span>
        <StepperControls {...stepper} />
      </div>
    </div>
  );
}
