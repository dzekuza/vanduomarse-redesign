"use client";

import { useEffect, useState, type RefObject } from "react";
import { Cta } from "@/components/cta";

interface StickyBookingBarProps {
  /** The booking card; the bar shows only while it is out of view. */
  target: RefObject<HTMLElement | null>;
  /** First line, e.g. the lowest nightly price. */
  title: string;
  /** Second line, e.g. the picked dates or a prompt to pick them. */
  detail: string;
  onBook: () => void;
}

/** Phone and tablet only: a bar fixed to the bottom of the screen with the price, the dates and the booking button. */
export function StickyBookingBar({ target, title, detail, onBook }: StickyBookingBarProps) {
  const [cardInView, setCardInView] = useState(true);

  useEffect(() => {
    const card = target.current;
    if (!card) return;
    const observer = new IntersectionObserver(([entry]) => setCardInView(entry.isIntersecting));
    observer.observe(card);
    return () => observer.disconnect();
  }, [target]);

  if (cardInView) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-float lg:hidden">
      <div className="min-w-0">
        <p className="text-sm font-bold">{title}</p>
        <p className="truncate text-xs text-copy">{detail}</p>
      </div>
      <Cta tone="coral" small className="shrink-0 gap-3" aria-haspopup="dialog" onClick={onBook}>Rezervuoti</Cta>
    </div>
  );
}
