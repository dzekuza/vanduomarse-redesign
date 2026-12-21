"use client";

import type { ReactNode } from "react";
import { TabsList } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/**
 * Composable toolbar for admin screens: stacks on mobile and aligns groups
 * horizontally from `lg` up without boolean-prop proliferation.
 */
export function AdminToolbar({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between", className)}>{children}</div>;
}

/** A wrapping row of controls (date steppers, view switches, filter chips, search). */
export function AdminToolbarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)} {...props} />;
}

/** Wrapping `TabsList` for admin views so multi-tab bars never overflow 375px viewports. */
export function AdminTabsList({ className, ...props }: React.ComponentProps<typeof TabsList>) {
  return <TabsList className={cn("h-auto max-w-full flex-wrap justify-start", className)} {...props} />;
}
