"use client";

import { LoginForm } from "@/components/reservation/login-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MAX_PHOTOS_PER_MEMBER } from "@/lib/community-wall";
import type { Customer } from "@/lib/customer-types";
import { PhotoForm, type PhotoDraft } from "./photo-form";

interface PhotoComposerProps {
  customer: Customer | null;
  /** The member already has as many photos as allowed. */
  full: boolean;
  onCustomer: () => void;
  onReady: (draft: PhotoDraft) => void;
  onClose: () => void;
}

/** "Įkelti nuotrauką": sign in with a code when needed, then the photo's details. */
export function PhotoComposer({ customer, full, onCustomer, onReady, onClose }: PhotoComposerProps) {
  const description = !customer
    ? "Nuotraukas kelia bendruomenės nariai. Prisijunk vienkartiniu kodu."
    : full
      ? `Sienoje jau turi ${MAX_PHOTOS_PER_MEMBER} nuotraukas. Kad įkeltum naują, paspausk vieną iš savo nuotraukų ir ją pašalink.`
      : "Pasirink nuotrauką ir jos dydį, tada parodysi, kur ją pakabinti.";
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Įkelti nuotrauką</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {!customer ? <LoginForm onCustomer={onCustomer} /> : full ? null : <PhotoForm defaultName={customer.name} onReady={onReady} />}
      </DialogContent>
    </Dialog>
  );
}
