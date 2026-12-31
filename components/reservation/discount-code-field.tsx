"use client";

import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useFormContext } from "react-hook-form";
import { checkCheckoutCoupon } from "@/app/actions/coupons";
import { checkDiscountCode } from "@/app/actions/discount-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COUPON_CODE_LENGTH, COUPON_SERVICE_LABEL, formatCode, formatEuro, normalizeCode, type CheckedCoupon } from "@/lib/coupons";
import { discountServicesLabel, discountValueLabel, type CheckedDiscount } from "@/lib/discount-codes";
import type { AccountValues } from "./account-step";

interface DiscountCodeFieldProps {
  discount: CheckedDiscount | null;
  /** Euros the code takes off the plan; 0 when it covers none of the picked activities. */
  amount: number;
  /** An applied gift coupon; a checkout takes one code, a discount or a coupon. */
  coupon: CheckedCoupon | null;
  /** Euros the coupon pays of the plan; 0 when it covers none of the picked activities. */
  couponAmount: number;
  onCoupon: (coupon: CheckedCoupon | null) => void;
  /** Online payment is on: without it a coupon cannot be spent here. */
  payments: boolean;
  disabled: boolean;
  onChange: (discount: CheckedDiscount | null) => void;
  /** True while a check runs: the dialog holds back the final submit until it answers. */
  onPending: (pending: boolean) => void;
}

/**
 * "Nuolaidos kodas" in the checkout: a live check through `checkDiscountCode`, errors through
 * `setError`. The database validates and prices the code again on every request.
 * Sits inside the reservation form, so Enter applies the code instead of submitting.
 */
export function DiscountCodeField({ discount, amount, coupon, couponAmount, onCoupon, payments, disabled, onChange, onPending }: DiscountCodeFieldProps) {
  const id = useId();
  const { register, getValues, setValue, setError, clearErrors, formState } = useFormContext<AccountValues>();
  const [pending, startTransition] = useTransition();
  /** The field stays behind a question until asked for (owner); a code already typed keeps it open. */
  const [open, setOpen] = useState(() => Boolean(getValues("discountCode")));
  /** Only the latest check may apply its answer. */
  const latest = useRef(0);
  const error = formState.errors.discountCode?.message;

  useEffect(() => onPending(pending), [pending, onPending]);

  function apply() {
    const code = getValues("discountCode").trim();
    if (!code) return setError("discountCode", { message: "Įvesk kodą." });
    clearErrors("discountCode");
    const attempt = ++latest.current;
    startTransition(async () => {
      const result = await checkDiscountCode(code);
      if (attempt !== latest.current) return;
      if ("error" in result) {
        // Not a discount code: a 12-character one may be a gift coupon.
        if (result.error.code !== "not_found" || normalizeCode(code).length !== COUPON_CODE_LENGTH) {
          setError("discountCode", { message: result.error.message });
          return;
        }
        const gift = await checkCheckoutCoupon(code);
        if (attempt !== latest.current) return;
        if ("error" in gift) return setError("discountCode", { message: gift.error.code === "not_found" ? "Toks galiojantis kodas nerastas." : gift.error.message });
        if (!payments) return setError("discountCode", { message: "Dovanų kuponas čia priimamas tik mokant internetu. Skambink mums." });
        setValue("discountCode", "");
        onCoupon(gift.data);
        return;
      }
      setValue("discountCode", result.data.code);
      onChange(result.data);
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    apply();
  }

  if (coupon) {
    return (
      <div className="space-y-1 border border-line p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p>
            Dovanų kuponas <span className="font-bold">{formatCode(coupon.code)}</span>
          </p>
          <button type="button" disabled={disabled} onClick={() => onCoupon(null)} className="inline-flex min-h-11 items-center text-xs font-bold underline underline-offset-4 disabled:opacity-50">
            Pašalinti
          </button>
        </div>
        <p className="text-copy">
          {couponAmount > 0 ? `Apmoka ${formatEuro(couponAmount)}, kupone liks ${formatEuro(Math.round((coupon.balance - couponAmount) * 100) / 100)}.` : `Šis kuponas skirtas: ${COUPON_SERVICE_LABEL[coupon.service]}. Jo čia panaudoti negalima.`}
        </p>
      </div>
    );
  }

  if (discount) {
    return (
      <div className="space-y-1 border border-line p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p>
            Nuolaidos kodas <span className="font-bold">{discount.code}</span>: {discountValueLabel(discount)}
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setValue("discountCode", "");
              onChange(null);
            }}
            className="inline-flex min-h-11 items-center text-xs font-bold underline underline-offset-4 disabled:opacity-50"
          >
            Pašalinti
          </button>
        </div>
        <p className="text-copy">
          {amount > 0 ? `Taikoma: ${discountServicesLabel(discount.services)}.` : `Kodas taikomas tik: ${discountServicesLabel(discount.services)}. Tavo rezervacijoje tokių veiklų nėra.`}
        </p>
      </div>
    );
  }

  if (!open && !error) {
    return (
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center text-left text-xs font-bold underline underline-offset-4 hover:text-rust disabled:opacity-50">
        Turi nuolaidos kodą ar dovanų kuponą?
      </button>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={`${id}-discount`}>Nuolaidos arba dovanų kupono kodas</Label>
      <div className="flex gap-2">
        <Input
          id={`${id}-discount`}
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-discount-error` : undefined}
          className="min-h-11 uppercase"
          disabled={disabled}
          readOnly={pending}
          onKeyDown={onKeyDown}
          {...register("discountCode")}
        />
        <Button type="button" variant="outline" className="border-ink bg-transparent" disabled={disabled || pending} onClick={apply}>
          {pending ? "Tikrinama..." : "Pritaikyti"}
        </Button>
      </div>
      {error ? (
        <p id={`${id}-discount-error`} role="alert" className="text-xs text-rust-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
