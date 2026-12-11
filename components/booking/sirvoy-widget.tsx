"use client";

import { useEffect, useRef } from "react";

const SIRVOY_SCRIPT = "https://secured.sirvoy.com/widget/sirvoy.js";

interface SirvoyWidgetProps {
  /** Public id of the booking engine (Sirvoy → Web tools → Booking engines). */
  formId: string;
  lang?: string;
}

/**
 * Sirvoy's booking engine. Its script draws the widget where the script tag sits,
 * so the tag is added here rather than through `next/script`.
 */
export function SirvoyWidget({ formId, lang = "lt" }: SirvoyWidgetProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = document.createElement("div");
    const script = document.createElement("script");
    script.src = SIRVOY_SCRIPT;
    script.async = true;
    script.dataset.formId = formId;
    script.dataset.lang = lang;
    host.append(script);
    container.current?.append(host);
    return () => host.remove();
  }, [formId, lang]);

  return <div ref={container} className="min-h-96 w-full bg-card p-2 md:p-4" />;
}
