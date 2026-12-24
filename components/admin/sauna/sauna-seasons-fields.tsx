"use client";

import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useId } from "react";
import { Controller, useFieldArray, useWatch, type Control, type FieldErrors, type UseFormGetValues, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { daysLabel, MAX_SEASONS, seasonRowInfo } from "@/lib/seasons";
import { SaunaPriceGrid } from "./sauna-price-grid";
import type { SaunaValues } from "./sauna-schema";

interface SaunaSeasonsFieldsProps {
  control: Control<SaunaValues>;
  register: UseFormRegister<SaunaValues>;
  setValue: UseFormSetValue<SaunaValues>;
  getValues: UseFormGetValues<SaunaValues>;
  errors: FieldErrors<SaunaValues>;
}

/** Date ranges with their own price tables, like the cabins' seasons; a new one starts from the base prices. */
export function SaunaSeasonsFields({ control, register, setValue, getValues, errors }: SaunaSeasonsFieldsProps) {
  // The page is server-rendered: RHF's random field ids would not match in the browser.
  const baseId = useId();
  const { fields, append, remove } = useFieldArray({ control, name: "rates.seasons" });
  const rows = useWatch({ control, name: "rates.seasons" }) ?? [];
  const listErrors = errors.rates?.seasons;
  const listMessage = listErrors?.root?.message ?? listErrors?.message;

  return (
    <fieldset className="space-y-4">
      <legend className="sr-only">Sezonai</legend>
      {fields.map((field, i) => {
        const rowErrors = listErrors?.[i];
        const info = seasonRowInfo(rows, i);
        const dateMessage = rowErrors?.startsOn?.message ?? rowErrors?.endsOn?.message;
        return (
          <div key={field.id} role="group" aria-label={`${i + 1} sezonas`} className="space-y-3 border-b border-line pb-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor={`${baseId}-${i}-startsOn`} className="text-xs font-normal text-muted-foreground">Nuo</Label>
                <Controller
                  control={control}
                  name={`rates.seasons.${i}.startsOn`}
                  render={({ field: f }) => (
                    <DatePicker
                      id={`${baseId}-${i}-startsOn`}
                      value={f.value}
                      invalid={!!rowErrors?.startsOn}
                      onChange={(v) => {
                        f.onChange(v);
                        // A new start after the end clears the end, so "Iki" is picked again from the right month.
                        const end = getValues(`rates.seasons.${i}.endsOn`);
                        if (v && end && end < v) setValue(`rates.seasons.${i}.endsOn`, "");
                      }}
                    />
                  )}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${baseId}-${i}-endsOn`} className="text-xs font-normal text-muted-foreground">Iki (imtinai)</Label>
                <Controller
                  control={control}
                  name={`rates.seasons.${i}.endsOn`}
                  render={({ field: f }) => (
                    <DatePicker
                      id={`${baseId}-${i}-endsOn`}
                      value={f.value}
                      onChange={f.onChange}
                      min={rows[i]?.startsOn || undefined}
                      openOn={rows[i]?.startsOn}
                      invalid={!!rowErrors?.endsOn}
                    />
                  )}
                />
              </div>
            </div>
            {dateMessage ? <p className="text-xs text-destructive">{dateMessage}</p> : null}
            <SaunaPriceGrid prefix={`rates.seasons.${i}`} register={register} errors={rowErrors} />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {info ? `${daysLabel(info.days)}${info.nested ? " · kito sezono viduje, taikoma ši kaina" : ""}` : "Pasirinkite datas"}
              </p>
              <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)} className="min-h-11 text-destructive">
                <TrashIcon size={16} /> Pašalinti
              </Button>
            </div>
          </div>
        );
      })}
      {listMessage ? <p role="alert" className="text-xs text-destructive">{listMessage}</p> : null}
      <Button
        type="button"
        variant="outline"
        disabled={fields.length >= MAX_SEASONS}
        onClick={() => {
          const { weekdayPrices, weekendPrices } = getValues("rates");
          append({ id: crypto.randomUUID(), startsOn: "", endsOn: "", weekdayPrices: [...weekdayPrices], weekendPrices: [...weekendPrices] });
        }}
        className="min-h-11"
      >
        <PlusIcon size={18} /> Pridėti sezoną
      </Button>
    </fieldset>
  );
}
