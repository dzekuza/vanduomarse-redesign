import Link from "next/link";
import { bookingHelpFor, telHref } from "@/lib/contacts";
import { formatEuro } from "@/lib/coupons";
import type { PlanLine } from "@/lib/reservation";
import type { Outcome } from "./submit-reservation";

interface ReservationDoneProps {
  /** Inside a narrow booking panel: tighter padding and rows that wrap instead of squeezing the text. */
  compact?: boolean;
  lines: PlanLine[];
  outcome: Outcome;
  payOnSite: boolean;
  busy: boolean;
  onRetry: () => void;
  onReset: () => void;
}

/** After submit: a reference per request, or what was sent and what still needs another try. */
export function ReservationDone({ compact, lines, outcome, payOnSite, busy, onRetry, onReset }: ReservationDoneProps) {
  const { sent, error } = outcome;
  const pending = lines.some((l) => !sent[l.id]);
  const pad = compact ? "px-4" : "px-6";
  // The same contact as the booking summary showed (one booking per visit, ADR-0147).
  const help = bookingHelpFor(lines[0]?.id ?? "kita");
  return (
    <div className="border border-line bg-foam/15 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-97 motion-safe:duration-300 motion-safe:ease-out-strong">
      <div className={`border-b border-dashed border-ink ${pad} py-4`}>
        <p className="font-display text-figure font-bold uppercase">{pending ? "Dar ne viskas išsiųsta" : payOnSite ? "Patvirtinta. Iki pasimatymo!" : "Gavom. Susisieksim."}</p>
      </div>
      <ul className={`divide-y divide-line ${pad}`}>
        {lines.map((l) => (
          <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 py-4">
            <span className="min-w-0 flex-1 basis-40">
              <span className="block font-normal">{l.title}</span>
              <span className="block text-sm text-copy">{l.detail}</span>
              <span className="block text-sm text-copy">{l.schedule}</span>
              {error?.activity === l.id ? <span role="alert" className="mt-1 block text-sm text-rust-ink">{error.message}</span> : null}
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-display text-figure font-bold text-rust-ink">{sent[l.id]?.reference ?? "-"}</span>
              <span className="block text-sm">{formatEuro(sent[l.id]?.total ?? l.price)}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className={`border-t border-dashed border-ink ${pad} py-4 text-sm text-copy`}>
        {pending
          ? `Kas jau išsiųsta, pas mus: pakartojus antrą kartą nesiunčiama. Reikia pagalbos? Skambink ${help.phone}.`
          : payOnSite
            ? "Rezervacija patvirtinta, vietos užtikrintos. Atsiskaitysi vietoje grynais."
            : "Rezervacijos užklausą gavome. Patvirtinsime telefonu arba el. paštu; kol kas vieta dar negarantuota ir mokėti nereikia."}
      </p>
      <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-ink ${pad} py-3`}>
        {pending ? (
          <button type="button" onClick={onRetry} disabled={busy} className="inline-flex min-h-11 items-center border-b border-current text-sm font-bold disabled:opacity-50">
            {busy ? "Siunčiama..." : "Bandyti dar kartą"}
          </button>
        ) : (
          <a href={telHref(help.phone)} className="inline-flex min-h-11 items-center border-b border-current text-sm font-bold">
            Skambinti: {help.phone}
          </a>
        )}
        <span className="flex flex-wrap items-center gap-x-4">
          {pending ? null : (
            <Link prefetch={false} href="/paskyra" className="inline-flex min-h-11 items-center text-sm font-normal underline underline-offset-4 hover:text-rust">
              Mano rezervacijos
            </Link>
          )}
          <button type="button" onClick={onReset} className="inline-flex min-h-11 items-center text-sm font-normal text-ink/70 underline underline-offset-4 hover:text-rust">
            Rezervuoti iš naujo
          </button>
        </span>
      </div>
    </div>
  );
}
