"use client";

import { useFormContext } from "react-hook-form";
import type { AccountValues } from "./account-step";

/** Submission details and live server errors beside the final account controls. */
export function ReservationSubmitDetails({ payments, error: showError = true }: {
  payments: boolean;
  /** Off where the error is shown elsewhere, e.g. in a popup's pinned footer. */
  error?: boolean;
}) {
  const { formState } = useFormContext<AccountValues>();
  const error = showError ? formState.errors.root : undefined;
  const note = payments
    ? "Apmokėjimas saugus, per Stripe. Kortelės duomenų mes nematome. Vietą laikome 30 min., kol mokate. Apmokėjus rezervacija patvirtinama iš karto."
    : null;

  if (!note && !error) return null;

  return (
    <div className="space-y-3 text-sm text-copy">
      {note ? <p>{note}</p> : null}
      {error ? <p role="alert" className="text-rust-ink">{error.message}</p> : null}
    </div>
  );
}
