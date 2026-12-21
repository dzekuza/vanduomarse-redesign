"use client";

import Lenis from "lenis";
import { useEffect } from "react";

/**
 * Eased mouse-wheel and trackpad scrolling for the page it is rendered on (it renders nothing).
 * Lenis turns itself off for visitors who prefer reduced motion; anchor links keep working,
 * and dialogs, popovers and other scrollable boxes scroll natively.
 */
export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true });
    return () => lenis.destroy();
  }, []);

  return null;
}
