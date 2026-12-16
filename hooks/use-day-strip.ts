"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { growDayWindow, INITIAL_DAY_WINDOW } from "@/lib/admin/day-strip";

/**
 * A sideways-scrolled strip of day columns around today. The scroller holds columns marked `data-column`; more days
 * are added as the scroll nears either end. Offsets are days from today; the column of the sticky hour labels is marked `data-labels`.
 */
export function useDayStrip(layout: string | number) {
  const ref = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState(INITIAL_DAY_WINDOW);
  const [shown, setShown] = useState({ first: 0, count: 1 });
  // The leftmost day, kept so earlier days or a resize do not move what is on screen.
  const anchor = useRef(0);

  // Fractional, so the offset stays exact over many columns.
  const columnWidth = () => ref.current?.querySelector("[data-column]")?.getBoundingClientRect().width ?? 0;

  const measure = useCallback(() => {
    const el = ref.current;
    const width = columnWidth();
    if (!el || !width) return;
    const labels = el.querySelector("[data-labels]")?.getBoundingClientRect().width ?? 0;
    const count = Math.max(1, Math.round((el.clientWidth - labels) / width));
    const index = Math.max(0, Math.round(el.scrollLeft / width));
    anchor.current = range.from + index;
    setShown((prev) => (prev.first === anchor.current && prev.count === count ? prev : { first: anchor.current, count }));
    setRange((prev) => growDayWindow(prev, anchor.current - prev.from, count));
  }, [range.from]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const restore = () => {
      el.scrollLeft = (anchor.current - range.from) * columnWidth();
    };
    restore();
    const observer = new ResizeObserver(() => {
      restore();
      measure();
    });
    observer.observe(el);
    return () => observer.disconnect();
    // `layout` changes the column width without resizing the scroller.
  }, [range.from, layout, measure]);

  const scrollByDays = (days: number) => ref.current?.scrollBy({ left: days * columnWidth() });
  const scrollToToday = () => ref.current?.scrollTo({ left: -range.from * columnWidth() });

  return { ref, range, shown, onScroll: measure, scrollByDays, scrollToToday };
}
