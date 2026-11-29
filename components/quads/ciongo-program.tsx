import { Fragment } from "react";
import type { CiongoProgramStep } from "@/lib/ciongo-packages";

/**
 * A package's "Orientacinė programa": time and step, one per row. A program over several days shows each `day` once as a
 * small heading above its steps.
 */
export function CiongoProgram({ steps }: { steps: readonly CiongoProgramStep[] }) {
  return (
    <ol className="space-y-2">
      {steps.map((step, index) => {
        const newDay = step.day && step.day !== steps[index - 1]?.day;
        return (
          <Fragment key={`${step.day ?? ""}-${step.time}`}>
            {newDay ? <li aria-hidden className={`text-micro uppercase text-copy ${index > 0 ? "pt-2" : ""}`}>{step.day}</li> : null}
            <li className="flex gap-3 text-xs">
              <span className="w-28 shrink-0 font-bold tabular-nums">{step.time}</span>
              <span className="min-w-0">
                <span className="block">{step.day ? <span className="sr-only">{step.day}, </span> : null}{step.title}</span>
                {step.note ? <span className="block text-copy">{step.note}</span> : null}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
