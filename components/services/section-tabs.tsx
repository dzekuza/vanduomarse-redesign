"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface SectionTab {
  id: string;
  label: string;
}

/**
 * Sticky page tabs of a service page. The active tab moves toward the start of the row when it overflows.
 * `asHeader`: no tabs in the page; once the first section reaches the top, the links slide in as a top menu bar.
 */
export function SectionTabs({ tabs, className, asHeader = false }: { tabs: readonly SectionTab[]; className?: string; asHeader?: boolean }) {
  const [current, setCurrent] = useState<string | null>(null);
  const [reached, setReached] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = tabs.flatMap(({ id }) => document.getElementById(id) ?? []);
    if (sections.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // Match the resting position of a section after an anchor jump.
      const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const scrollMargin = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0;
      const readingLine = scrollPadding + scrollMargin + 2;
      const active = sections.findLast((section) => section.getBoundingClientRect().top <= readingLine);
      setCurrent(active?.id ?? null);
      setReached(Boolean(active));
    };
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [tabs]);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;

    const active = strip.querySelector('[aria-current="location"]');
    const padding = parseFloat(getComputedStyle(strip).paddingLeft);
    const left = active
      ? strip.scrollLeft + active.getBoundingClientRect().left - strip.getBoundingClientRect().left - padding
      : 0;
    strip.scrollTo({
      left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [current]);

  return (
    <nav
      aria-label="Puslapio skiltys"
      className={cn(
        asHeader && "fixed inset-x-0 top-0 z-10 border-b border-line bg-white px-gutter motion-safe:transition-[translate,visibility] motion-safe:duration-200 motion-safe:ease-out-strong",
        asHeader && (reached ? "visible translate-y-0" : "invisible -translate-y-full"),
        className,
      )}
    >
      <div ref={stripRef} className={cn("flex overflow-x-auto", asHeader ? "scrollbar-none h-16 items-center gap-6 md:h-20 md:justify-center md:gap-8" : "scrollbar-ink gap-2 p-1")}>
        {tabs.map(({ id, label }) => (
          <Link
            prefetch={false}
            key={id}
            href={`#${id}`}
            aria-current={current === id ? "location" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap text-xs",
              asHeader
                ? "relative after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current motion-safe:after:transition-transform motion-safe:after:duration-200 motion-safe:after:ease-out-strong hover:after:scale-x-100"
                : "grow border border-line px-3 motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out-strong hover:border-ink hover:bg-foam",
              current === id && (asHeader ? "font-bold after:scale-x-100" : "border-ink bg-foam font-bold"),
            )}
          >
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
