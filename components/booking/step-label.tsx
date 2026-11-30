"use client";

import { cn } from "@/lib/utils";
import { useInStep } from "./stepped";

/**
 * Numbered section title of a booking form. Hidden inside a stepper, whose header already names the step. `compact` for
 * a narrow panel (the sauna session registration), where a long word such as "PATVIRTINIMAS" would overflow at heading size.
 */
export function StepLabel({ step, children, compact = false }: { step: number; children: React.ReactNode; compact?: boolean }) {
  if (useInStep()) return null;
  return (
    <p className={cn("mb-5 flex items-baseline gap-3 font-bold uppercase tracking-tight", compact ? "text-item" : "text-heading")}>
      <span className="font-display text-rust">{String(step).padStart(2, "0")}</span>
      <span>{children}</span>
    </p>
  );
}
