import type { ReactNode } from "react";

/**
 * The price and the action of a popup, pinned to its bottom while the rest scrolls (owner, 2026-12-29).
 * Put it last inside a scrolling area padded with `p-6`; its negative offsets cancel that padding.
 */
export function DialogStickyFooter({ children }: { children: ReactNode }) {
  return <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 space-y-3 border-t border-line bg-popover p-5 sm:p-6">{children}</div>;
}
