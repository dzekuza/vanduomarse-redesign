import Link from "next/link";
import { bookingHelpFor, MAIN_CONTACT, serviceOfReference, telHref } from "@/lib/contacts";
import { formatEuro } from "@/lib/coupons";
import { TrackPurchase } from "@/components/analytics/track-purchase";
import { trackingForRequests } from "@/lib/analytics-kind";
import { PayAgain, PaymentPoller } from "./payment-actions";
import { PaymentRequests, type PaymentRequestView } from "./payment-requests";

export interface PaymentView {
  id: string;
  status: string;
  /** The card charge: 0 when a gift coupon covered everything. */
  amount: number;
  refs: string[];
  needsReview: boolean;
  /** What the payment is for: service, date, time, nights, guests. */
  requests: PaymentRequestView[];
}

const LINK = "inline-flex min-h-11 items-center border-b border-current text-sm font-bold";

const COPY: Record<string, { title: string; text: string }> = {
  apmoketa: { title: "Apmokėta. Gavom.", text: "Mokėjimą gavome, rezervacija patvirtinta. Patvirtinimą su detalėmis atsiųsime SMS žinute arba el. paštu." },
  laukia: { title: "Tikriname mokėjimą", text: "Laukiame Stripe patvirtinimo. Puslapis atsinaujins pats." },
  pasibaige: { title: "Mokėjimo laikas baigėsi", text: "Rezervacija atšaukta, vietos atlaisvintos. Gali rezervuoti iš naujo." },
  nepavyko: { title: "Mokėjimas nepavyko", text: "Rezervacija atšaukta, vietos atlaisvintos. Gali rezervuoti iš naujo." },
  grazinta: { title: "Mokėjimas grąžintas", text: "Pinigus grąžinome į tavo kortelę; bankui to atvaizdavimas gali užtrukti kelias dienas." },
};

/** What happened to a reservation payment: paid, still being checked, cancelled at Stripe, expired or refunded. */
export function PaymentStatus({ payment, cancelled }: { payment: PaymentView | null; cancelled: boolean }) {
  if (!payment) {
    return (
      <PaymentCard title="Mokėjimas nerastas" text={`Nuoroda neteisinga arba pasenusi. Reikia pagalbos? Skambink ${MAIN_CONTACT.phone}.`}>
        <Link href="/rezervacija" className={LINK}>
          Į rezervaciją
        </Link>
      </PaymentCard>
    );
  }

  const tracked = trackingForRequests(payment.requests);
  // The same contact as the booking summary showed (ADR-0147): the sauna's for a sauna booking, and so on.
  const help = bookingHelpFor(serviceOfReference(payment.refs[0] ?? ""));
  const open = payment.status === "laukia";
  const byCoupon = payment.amount === 0;
  const copy = cancelled && payment.status === "pasibaige"
    ? { title: "Mokėjimas nebaigtas", text: "Mokėjimas nebuvo atliktas, todėl vietų nelaikome. Gali rezervuoti iš naujo." }
    : open && cancelled
    ? { title: "Mokėjimas nebaigtas", text: "Mokėjimas nebuvo atliktas. Nepavyko iškart atlaisvinti vietų: jos bus atlaisvintos netrukus. Gali pabandyti dar kartą." }
    : payment.status === "apmoketa" && payment.needsReview
    // Held for review: paid, but not confirmed until staff look at it.
    ? { title: "Apmokėta. Gavom.", text: "Mokėjimą gavome. Rezervaciją patvirtinsime, kai darbuotojai peržiūrės mokėjimą, ir pranešime SMS žinute arba el. paštu." }
    : byCoupon && payment.status === "apmoketa"
    ? { ...COPY.apmoketa, title: "Apmokėta dovanų kuponu.", text: "Rezervacija patvirtinta. Patvirtinimą su detalėmis atsiųsime SMS žinute arba el. paštu." }
    : byCoupon && payment.status === "grazinta"
    ? { ...COPY.grazinta, text: "Pinigus grąžinome į dovanų kuponą." }
    : (COPY[payment.status] ?? COPY.laukia);

  return (
    <PaymentCard title={copy.title} text={copy.text} refs={payment.refs} amount={byCoupon ? undefined : payment.amount} details={<PaymentRequests requests={payment.requests} />}>
      {payment.status === "apmoketa" ? <TrackPurchase kind={tracked.kind} itemName={tracked.itemName} transactionId={payment.id} value={payment.amount} /> : null}
      {open && !cancelled ? <PaymentPoller /> : null}
      {open && cancelled ? <PayAgain paymentId={payment.id} /> : null}
      {payment.needsReview ? (
        <p className="text-sm text-copy">Jei kils klausimų, skambink {help.phone}.</p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {payment.status === "apmoketa" ? (
          <a href={telHref(help.phone)} className={LINK}>
            Skambinti: {help.phone}
          </a>
        ) : (
          <span />
        )}
        <span className="flex flex-wrap items-center gap-x-4">
          {payment.status === "apmoketa" ? (
            <Link href="/paskyra" className="inline-flex min-h-11 items-center text-sm font-normal underline underline-offset-4 hover:text-rust">
              Mano rezervacijos
            </Link>
          ) : null}
          <Link href="/rezervacija" className="inline-flex min-h-11 items-center text-sm font-normal text-ink/70 underline underline-offset-4 hover:text-rust">
            {payment.status === "apmoketa" ? "Rezervuoti dar kartą" : "Atgal į rezervaciją"}
          </Link>
        </span>
      </div>
    </PaymentCard>
  );
}

export function PaymentCard({ title, text, refs, amount, details, children }: { title: string; text: string; refs?: string[]; amount?: number; /** Shown between the references and the text. */ details?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="max-w-xl border border-line bg-foam/15">
      <div className="border-b border-dashed border-ink px-6 py-4">
        <p className="font-display text-figure font-bold uppercase">{title}</p>
        {amount !== undefined ? <p className="mt-1 text-sm text-copy">{formatEuro(amount)}</p> : null}
      </div>
      {refs && refs.length > 0 ? (
        <ul className="divide-y divide-line px-6">
          {refs.map((ref) => (
            <li key={ref} className="py-3 font-display text-figure font-bold text-rust-ink">
              {ref}
            </li>
          ))}
        </ul>
      ) : null}
      {details}
      <div className="space-y-4 border-t border-dashed border-ink px-6 py-4">
        <p className="text-sm text-copy">{text}</p>
        {children}
      </div>
    </div>
  );
}
