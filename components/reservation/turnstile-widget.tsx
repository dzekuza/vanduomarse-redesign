"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: Record<string, unknown>) => string;
      remove: (widgetId: string) => void;
    };
  }
}

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Public key; without it the widget is not shown and the forms send no token. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const FAILED = "Nepavyko įkelti apsaugos nuo robotų. Perkrauk puslapį arba paskambink mums.";

/**
 * Cloudflare Turnstile (ADR-0170). Invisible unless Cloudflare wants the visitor to tick the box.
 * Reports a one-time token, or null when it expires or fails. Remount it (a new `key`) after each
 * use to get a fresh token.
 */
export function TurnstileWidget({ siteKey, onToken }: { siteKey: string; onToken: (token: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const report = useRef(onToken);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    report.current = onToken;
  });

  useEffect(() => {
    if (!ready || !box.current || !window.turnstile) return;
    const widgetId = window.turnstile.render(box.current, {
      sitekey: siteKey,
      appearance: "interaction-only",
      size: "flexible",
      theme: "light",
      language: "lt",
      "response-field": false,
      callback: (token: string) => {
        setFailed(false);
        report.current(token);
      },
      "expired-callback": () => report.current(null),
      "error-callback": () => {
        setFailed(true);
        report.current(null);
      },
    });
    return () => window.turnstile?.remove(widgetId);
  }, [ready, siteKey]);

  return (
    <div>
      <Script src={SCRIPT_URL} strategy="afterInteractive" onReady={() => setReady(true)} onError={() => setFailed(true)} />
      <div ref={box} />
      {failed ? (
        <p role="alert" className="text-xs text-rust-ink">
          {FAILED}
        </p>
      ) : null}
    </div>
  );
}
