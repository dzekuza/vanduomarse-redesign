"use client";

import { useState } from "react";
import { loadMyReferralLink } from "@/app/actions/referral";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPoints } from "@/lib/points";

/** "Pakviesk draugą" on the Taškai tab: the customer's own link and what it earns (ADR-0213). */
export function ReferralCard({ pointsPerEuro }: { pointsPerEuro: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function getLink() {
    setBusy(true);
    setMessage(null);
    const result = await loadMyReferralLink().catch(() => null);
    setBusy(false);
    if (!result || "error" in result) return setMessage({ text: result?.error ?? "Nepavyko sukurti nuorodos. Bandyk dar kartą.", ok: false });
    setUrl(result.url);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage({ text: "Nukopijuota", ok: true });
    } catch {
      setMessage({ text: "Nepavyko nukopijuoti. Pažymėk nuorodą ir nukopijuok pats.", ok: false });
    }
  }

  return (
    <section aria-labelledby="referral-title" className="space-y-3 border border-line p-5 sm:p-6">
      <h3 id="referral-title" className="font-display text-item font-bold uppercase">
        Pakviesk draugą
      </h3>
      <p className="text-sm text-copy">
        Pasidalink savo nuoroda. Kai naujas klientas per ją pirmą kartą apmokės internetu, gausi {formatPoints(pointsPerEuro)} už kiekvieną jo sumokėtą eurą.
      </p>
      {url ? (
        <div className="flex flex-wrap gap-3">
          <Input aria-label="Tavo pakvietimo nuoroda" readOnly value={url} onFocus={(e) => e.target.select()} className="min-h-11 min-w-0 flex-1 basis-60" />
          <Button type="button" size="lg" onClick={() => void copy(url)}>
            Kopijuoti
          </Button>
        </div>
      ) : (
        <Button type="button" size="lg" disabled={busy} onClick={() => void getLink()}>
          Gauti nuorodą
        </Button>
      )}
      {message ? (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-xs text-copy" : "text-xs text-rust-ink"}>
          {message.text}
        </p>
      ) : null}
    </section>
  );
}
