import type { ComponentProps, ReactNode } from "react";
import { StepperControls } from "./stepper";

/** A popup's footer row: how many people on the left, the total on the right, as every price on the site (owner). */
export function PriceWithQuantity({ price, note, free, ...stepper }: ComponentProps<typeof StepperControls> & { price: ReactNode; /** A short line under the price. */ note?: ReactNode; /** Free places; the line under the stepper counts down as places are picked (owner); omitted when there is no limit. */ free?: number }) {
  return (
    // The note sits right under the price; on a phone it takes the full width to stay on one line.
    <div className="grid grid-cols-[auto_1fr] items-end gap-x-3 gap-y-1">
      <div className="grid justify-items-start gap-1 sm:row-span-2">
        <span className="text-micro uppercase text-copy">{stepper.label}</span>
        <StepperControls {...stepper} />
        {free === undefined ? null : <span className="text-xs font-bold text-availability-open tabular-nums">Laisvos vietos: {Math.max(0, free - stepper.value)}</span>}
      </div>
      <div className="min-w-0">{price}</div>
      {note ? <p className="col-span-2 text-right text-xs text-copy sm:col-span-1 sm:col-start-2">{note}</p> : null}
    </div>
  );
}
