"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { saunaSessionShareHref } from "@/lib/sauna-events";

/**
 * Sends a session to a friend (owner, 2026-12-30): a phone opens its share sheet, a computer copies the link.
 * Sits beside the popup's close button.
 */
export function SessionShareButton({ eventId, title }: { eventId: string; title: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function send() {
    const url = `${window.location.origin}${saunaSessionShareHref(eventId)}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof Error && error.name === "AbortError") return;
      setStatus("failed");
    }
    window.setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <>
      <button type="button" onClick={() => void send()} aria-label="Kopijuoti seanso nuorodą" title="Kopijuoti seanso nuorodą"
        className="absolute top-3 right-16 z-10 grid size-11 place-items-center border border-line text-ink transition-colors duration-150 ease-out-strong hover:border-rust hover:text-rust">
        {status === "copied" ? <CheckIcon size={18} aria-hidden /> : <CopyIcon size={18} aria-hidden />}
      </button>
      <span role="status" className="sr-only">{status === "copied" ? "Nuoroda nukopijuota" : status === "failed" ? "Nuorodos nukopijuoti nepavyko" : ""}</span>
    </>
  );
}
