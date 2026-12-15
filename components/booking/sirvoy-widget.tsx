"use client";

import { useEffect, useRef } from "react";

/** The override points local previews at a copy of the engine with our custom CSS. */
const SIRVOY_SCRIPT = process.env.NEXT_PUBLIC_SIRVOY_SCRIPT ?? "https://secured.sirvoy.com/widget/sirvoy.js";

interface SirvoyWidgetProps {
  /** Public id of the booking engine (Sirvoy → Web tools → Booking engines). */
  formId: string;
  lang?: string;
  /** yyyy-mm-dd; with both set the engine opens straight on the free cabins for those nights. */
  checkIn?: string;
  checkOut?: string;
  /** Sirvoy room type id; all room types without it. */
  category?: string;
  guests?: number;
}

/**
 * Sirvoy's booking engine. Its script draws the widget where the script tag sits,
 * so the tag is added here rather than through `next/script`.
 */
export function SirvoyWidget({ formId, lang = "lt", checkIn, checkOut, category, guests }: SirvoyWidgetProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = document.createElement("div");
    const script = document.createElement("script");
    script.src = SIRVOY_SCRIPT;
    script.async = true;
    script.dataset.formId = formId;
    script.dataset.lang = lang;
    if (checkIn && checkOut) {
      script.dataset.checkIn = checkIn;
      script.dataset.checkOut = checkOut;
      script.dataset.target = "results";
      // Sirvoy reads these only together with both dates.
      if (category) script.dataset.category = category;
      if (guests) script.dataset.adults = String(guests);
    }
    host.append(script);
    container.current?.append(host);
    return () => host.remove();
  }, [formId, lang, checkIn, checkOut, category, guests]);

  return <div ref={container} className="min-h-96 w-full" />;
}
