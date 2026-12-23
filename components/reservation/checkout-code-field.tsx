"use client";

import { useEffect, useId, useRef, useTransition, type KeyboardEvent, type ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { checkCheckoutCode } from "@/app/actions/checkout-code";
import { checkDiscountCode } from "@/app/actions/discount-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COUPON_SERVICE_LABEL, formatCode, formatEuro, type CheckedCoupon } from "@/lib/coupons";
import { discountServicesLabel, discountValueLabel, type CheckedDiscount } from "@/lib/discount-codes";
import type { AccountValues } from "./account-step";

interface CheckoutCodeFieldProps {
  discount: CheckedDiscount | null;
  /** Euros the discount code takes off the plan; 0 when it covers none of the picked activities. */
  discountAmount: number;
  coupon: CheckedCoupon | null;
  /** Euros the gift coupon pays; 0 when it covers none of the picked activities. */
  couponAmount: number;
  /** Gift coupons pay an online payment, so without one only discount codes are taken. */
  couponsAccepted: boolean;
  disabled: boolean;
  onDiscount: (discount: CheckedDiscount | null) => void;
  onCoupon: (coupon: CheckedCoupon | null) => void;
  /** True while a check runs: the dialog holds back the final submit until it answers. */
  onPending: (pending: boolean) => void;
}

/** One applied code with what it does and "Pašalinti". */
function AppliedCode({ children, note, disabled, onRemove }: { children: ReactNode; note: string; disabled: boolean; onRemove: () => void }) {
  return (
    <div className="space-y-1 border border-line p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p>{children}</p>
        <button type="button" disabled={disabled} onClick={onRemove} className="inline-flex min-h-11 items-center text-xs font-bold underline underline-offset-4 disabled:opacity-50">
          Pašalinti
        </button>
      </div>
      <p className="text-copy">{note}</p>
    </div>
  );
}

/**
 * The checkout's one code field (ADR-0206): takes a discount code or a gift coupon code and works out which it is. One of each
 * can be applied; the field stays until both are. The database checks and prices both again on submit.
 * Sits inside the reservation form, so Enter applies the code instead of submitting.
 */
export function CheckoutCodeField({ discount, discountAmount, coupon, couponAmount, couponsAccepted, disabled, onDiscount, onCoupon, onPending }: CheckoutCodeFieldProps) {
  const id = useId();
  const { register, getValues, setValue, setError, clearErrors, formState } = useFormContext<AccountValues>();
  const [pending, startTransition] = useTransition();
  /** Only the latest check may apply its answer. */
  const latest = useRef(0);
  const error = formState.errors.code?.message;
  const couponWanted = couponsAccepted && !coupon;
  const label = !couponWanted ? "Nuolaidos kodas" : discount ? "Dovanų kupono kodas" : "Nuolaidos arba dovanų kupono kodas";

  useEffect(() => onPending(pending), [pending, onPending]);

  async function check(code: string) {
    if (couponsAccepted) return checkCheckoutCode(code);
    const result = await checkDiscountCode(code);
    return "error" in result ? result : { data: { kind: "discount" as const, discount: result.data } };
  }

  function apply() {
    const code = getValues("code").trim();
    if (!code) return setError("code", { message: "Įvesk kodą." });
    clearErrors("code");
    const attempt = ++latest.current;
    startTransition(async () => {
      const result = await check(code);
      if (attempt !== latest.current) return;
      if ("error" in result) return setError("code", { message: result.error.message });
      const found = result.data;
      if (found.kind === "discount" ? discount : coupon) {
        return setError("code", { message: found.kind === "discount" ? "Galima pritaikyti tik vieną nuolaidos kodą." : "Galima pritaikyti tik vieną dovanų kuponą." });
      }
      setValue("code", "");
      if (found.kind === "discount") onDiscount(found.discount);
      else onCoupon(found.coupon);
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    apply();
  }

  return (
    <div className="space-y-3">
      {discount ? (
        <AppliedCode
          disabled={disabled}
          onRemove={() => onDiscount(null)}
          note={
            discountAmount > 0
              ? `Taikoma: ${discountServicesLabel(discount.services)}.`
              : `Kodas taikomas tik: ${discountServicesLabel(discount.services)}. Tavo rezervacijoje tokių veiklų nėra.`
          }
        >
          Nuolaidos kodas <span className="font-bold">{discount.code}</span>: {discountValueLabel(discount)}
        </AppliedCode>
      ) : null}
      {coupon ? (
        <AppliedCode
          disabled={disabled}
          onRemove={() => onCoupon(null)}
          note={
            couponAmount > 0
              ? `Kupone liks ${formatEuro(Math.round((coupon.balance - couponAmount) * 100) / 100)}.`
              : `Kuponas tinka tik: ${COUPON_SERVICE_LABEL[coupon.service]}. Šiai rezervacijai jo panaudoti negalima.`
          }
        >
          Dovanų kuponas <span className="font-bold">{formatCode(coupon.code)}</span>
          {couponAmount > 0 ? `: −${formatEuro(couponAmount)}` : null}
        </AppliedCode>
      ) : null}
      {/* Always open (owner): no link to reveal it first. */}
      {!discount || couponWanted ? (
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-code`}>{label}</Label>
          <div className="flex gap-2">
            <Input
              id={`${id}-code`}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-code-error` : undefined}
              className="min-h-11 uppercase"
              autoFocus
              disabled={disabled}
              readOnly={pending}
              onKeyDown={onKeyDown}
              {...register("code")}
            />
            <Button type="button" variant="outline" className="min-h-11 border-ink bg-transparent" disabled={disabled || pending} onClick={apply}>
              {pending ? "Tikrinama..." : "Pritaikyti"}
            </Button>
          </div>
          {error ? (
            <p id={`${id}-code-error`} role="alert" className="text-xs text-rust-ink">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
