"use client";

import { useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Customer } from "@/lib/customer-types";

/**
 * The contacts of the account a `PhoneGate` let through, read-only: the request is filed for the account
 * (`viaAccount`), whose confirmed phone and email the server reads from the session (ADR-0160). A contact the
 * account has not confirmed is left empty, since the database only accepts the account's own contacts.
 * "Keisti" signs out, so the gate asks again. Must sit inside a FormProvider.
 */
export function AccountContactFields({ idPrefix, customer, onSignOut }: { idPrefix: string; customer: Customer; onSignOut: () => void }) {
  const { setValue, getValues } = useFormContext<Record<string, unknown>>();

  useEffect(() => {
    if (customer.name && !getValues("customerName")) setValue("customerName", customer.name);
    setValue("customerPhone", customer.phone ?? "");
    setValue("customerEmail", customer.email ?? "");
    setValue("viaAccount", true);
    setValue("verificationToken", undefined);
  }, [customer, setValue, getValues]);

  const rows = [
    customer.phone ? { key: "phone", label: "Telefonas (patvirtintas)", value: customer.phone } : null,
    customer.email ? { key: "email", label: "El. paštas (patvirtintas)", value: customer.email } : null,
  ].filter((row) => row !== null);

  return (
    <>
      {rows.map((row, i) => (
        <div key={row.key} className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-${row.key}`}>{row.label}</Label>
          <div className="flex gap-2">
            <Input id={`${idPrefix}-${row.key}`} readOnly value={row.value} />
            {i === 0 ? (
              <Button type="button" variant="outline" className="shrink-0 border-ink bg-transparent" onClick={onSignOut}>
                Keisti
              </Button>
            ) : null}
          </div>
        </div>
      ))}
    </>
  );
}
