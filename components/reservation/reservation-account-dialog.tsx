"use client";

import { useRef, type FormEvent } from "react";
import { ArrowButton } from "@/components/booking/arrow-button";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Customer } from "@/lib/customer-types";
import type { CheckedDiscount } from "@/lib/discount-codes";
import { MIN_CHARGE_EUR, MIN_CHARGE_MESSAGE } from "@/lib/payments";
import { formatEuro } from "@/lib/coupons";
import { formatPoints, spendPreview, type SpendablePoints } from "@/lib/points";
import type { PlanLine } from "@/lib/reservation";
import { AccountStep } from "./account-step";
import { DialogPhotoClose } from "./dialog-photo-close";
import { UsePointsField } from "./use-points-field";
import { DiscountCodeField } from "./discount-code-field";
import { PlanSummary } from "./plan-summary";
import { ReservationSubmitDetails } from "./reservation-submit-details";

interface ReservationAccountDialogProps {
  open: boolean;
  onClose: () => void;
  onReturnToPlan?: () => void;
  customer: Customer | null;
  onCustomer: (customer: Customer | null) => void;
  lines: PlanLine[];
  total: number;
  discount: CheckedDiscount | null;
  /** Euros the applied code takes off `total`. */
  discountAmount: number;
  onDiscount: (discount: CheckedDiscount | null) => void;
  /** Points the signed-in customer can spend, when there are any. */
  points: SpendablePoints | null;
  usePoints: boolean;
  onUsePoints: (use: boolean) => void;
  /** A code check is running; the final submit waits for it. */
  checkingCode: boolean;
  onCheckingCode: (checking: boolean) => void;
  payments: boolean;
  payOnSite: boolean;
  /** Card now or cash on site, chosen here in the checkout (ADR-0147), not by a second button on the summary. */
  onPayOnSite: (cash: boolean) => void;
  ready: boolean;
  busy: boolean;
  redirecting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/** Contact verification and final reservation stay in one popup above the selected plan. */
export function ReservationAccountDialog({ open, onClose, onReturnToPlan, customer, onCustomer, lines, total, discount, discountAmount, onDiscount, points, usePoints, onUsePoints, checkingCode, onCheckingCode, payments, payOnSite, onPayOnSite, ready, busy, redirecting, onSubmit }: ReservationAccountDialogProps) {
  const returnFocus = useRef<HTMLElement | null>(null);
  const contactForm = useRef<HTMLFormElement>(null);
  const afterCode = Math.round((total - discountAmount) * 100) / 100;
  const spend = payments && !payOnSite ? spendPreview(points, afterCode) : { points: 0, euros: 0 };
  const payTotal = usePoints ? Math.round((afterCode - spend.euros) * 100) / 100 : afterCode;
  const belowMinimum = payments && !payOnSite && payTotal > 0 && payTotal < MIN_CHARGE_EUR;

  function dismiss() {
    if (!busy) onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) dismiss(); }}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-9/10 flex-col gap-0 overflow-hidden rounded-none border-line bg-popover p-0 text-ink sm:max-w-xl"
        onOpenAutoFocus={(event) => {
          returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          event.preventDefault();
          contactForm.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = returnFocus.current;
          if (target?.isConnected && target !== document.body && target.getClientRects().length > 0) target.focus({ preventScroll: true });
          else onReturnToPlan?.();
        }}
        onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
        onInteractOutside={(event) => { if (busy) event.preventDefault(); }}
      >
        <DialogPhotoClose disabled={busy} />
        <header className="shrink-0 space-y-3 p-6 pr-18">
          <DialogTitle className="font-display text-heading font-bold uppercase">Užbaik rezervaciją</DialogTitle>
          <DialogDescription className="text-copy">Patvirtink telefono numerį arba el. paštą vienkartiniu kodu.</DialogDescription>
        </header>
        <form ref={contactForm} onSubmit={onSubmit} noValidate className="min-h-0 space-y-6 overflow-y-auto p-6 pt-0">
          <section aria-label="Kontaktai" className="space-y-3">
            <p className="text-micro uppercase text-copy">01 / Kontaktai</p>
            <AccountStep customer={customer} onCustomer={onCustomer} needPhone={payOnSite} />
          </section>
          <div className="space-y-3">
            <section aria-label="Rezervacijos suvestinė" className="space-y-3">
              <p className="text-micro uppercase text-copy">02 / Rezervacijos suvestinė</p>
              <DiscountCodeField discount={discount} amount={discountAmount} disabled={busy} onChange={onDiscount} onPending={onCheckingCode} />
              {spend.points > 0 ? (
                <UsePointsField checked={usePoints} disabled={busy} points={spend.points} euros={spend.euros} balance={formatPoints(points?.balance ?? 0)} onChange={onUsePoints} />
              ) : null}
              <PlanSummary lines={lines} total={total} discount={discount ? { code: discount.code, amount: discountAmount } : undefined} compact />
            </section>
            {payments ? (
              <fieldset disabled={busy} className="space-y-3">
                <legend className="mb-3 text-micro uppercase text-copy">03 / Mokėjimas</legend>
                <div className="grid grid-cols-2 gap-2">
                  <FilterChip active={!payOnSite} onClick={() => onPayOnSite(false)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                    <span className="font-bold">Kortele dabar</span>
                    <span className={payOnSite ? "text-copy" : "text-dust/80"}>Saugiai per Stripe</span>
                  </FilterChip>
                  <FilterChip active={payOnSite} onClick={() => onPayOnSite(true)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                    <span className="font-bold">Vietoje grynais</span>
                    <span className={payOnSite ? "text-dust/80" : "text-copy"}>Reikia patvirtinto telefono</span>
                  </FilterChip>
                </div>
              </fieldset>
            ) : null}
            <ReservationSubmitDetails payments={payments} payOnSite={payOnSite} />
            {belowMinimum ? (
              <p role="alert" className="text-xs text-rust-ink">
                {MIN_CHARGE_MESSAGE}
              </p>
            ) : null}
            <ArrowButton fullWidth type="submit" disabled={!ready || busy || checkingCode || belowMinimum}>
              {redirecting ? "Nukreipiame į mokėjimą..." : busy ? "Siunčiama..." : payments && !payOnSite && payTotal > 0 ? `Mokėti ${formatEuro(payTotal)}` : "Rezervuoti"}
            </ArrowButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
