"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatEuro } from "@/lib/coupons";

interface CancelRefundDialogProps {
  open: boolean;
  reference: string;
  /** Euros a refund would return (`refundableAmount`). */
  refundable: number;
  /** Euros a refund puts back on the gift coupon that paid them (`refundableToCoupon`). */
  toCoupon: number;
  busy: boolean;
  onChoose: (refund: boolean) => void;
  onClose: () => void;
}

/** Asked when staff cancel a request that was paid online: refund its share through Stripe, or cancel and leave the money. */
export function CancelRefundDialog({ open, reference, refundable, toCoupon, busy, onChoose, onClose }: CancelRefundDialogProps) {
  const back = [
    ...(refundable > 0 ? [`${formatEuro(refundable)} klientui į kortelę per Stripe (pinigai pasirodo per kelias darbo dienas)`] : []),
    ...(toCoupon > 0 ? [`${formatEuro(toCoupon)} į dovanų kuponą`] : []),
  ].join(" ir ");
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent className="sm:max-w-md" onClick={(event) => event.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Atšaukti {reference}?</DialogTitle>
          <DialogDescription>
            Užklausa apmokėta internetu. Galite atšaukti ir iškart grąžinti {back}. Grąžinama tik šios užklausos suma, o kitos to paties mokėjimo užklausos nesikeičia.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button className="min-h-11" disabled={busy} onClick={() => onChoose(true)}>
            {busy ? "Vykdoma..." : `Atšaukti ir grąžinti ${formatEuro(refundable + toCoupon)}`}
          </Button>
          <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => onChoose(false)}>
            Atšaukti be grąžinimo
          </Button>
          <Button variant="ghost" className="min-h-11" disabled={busy} onClick={onClose}>
            Palikti kaip yra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
