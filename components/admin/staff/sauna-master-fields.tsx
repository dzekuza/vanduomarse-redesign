"use client";

import { Controller, useFormContext } from "react-hook-form";
import { NEW_RECORD, type ProfileValues } from "./profile-schema";
import type { SaunaMaster } from "@/lib/sauna-masters";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

interface SaunaMasterFieldsProps {
  linked: boolean;
  /** Records typed in by hand that no account has taken over yet. */
  unlinked: readonly SaunaMaster[];
  /** The account is switched off, so the pirtininkas cannot be shown. */
  disabled: boolean;
}

/** The pirtininkas part of a staff profile: which record, price, shortest session, visibility. */
export function SaunaMasterFields({ linked, unlinked, disabled }: SaunaMasterFieldsProps) {
  const { register, control, setValue, getValues, formState } = useFormContext<ProfileValues>();
  const err = formState.errors;

  function pick(id: string) {
    const record = unlinked.find((m) => m.id === id);
    if (!record) return;
    setValue("price", String(record.price), { shouldValidate: true });
    setValue("minHours", String(record.minHours), { shouldValidate: true });
    setValue("listed", record.active);
    if (!getValues("bio")) setValue("bio", record.description);
  }

  return (
    <fieldset className="space-y-4 border-t pt-4">
      <legend className="sr-only">Pirtininko nustatymai</legend>
      <p className="text-sm font-medium">Pirtininkas</p>
      {!linked && unlinked.length > 0 ? (
        <div className="space-y-1.5">
          <Label htmlFor="sp-link">Pirtininko įrašas</Label>
          <Controller
            control={control}
            name="linkMasterId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => {
                  field.onChange(v);
                  pick(v);
                }}
              >
                <SelectTrigger id="sp-link" className="min-h-11 w-full" aria-invalid={!!err.linkMasterId}>
                  <SelectValue placeholder="Pasirinkite" />
                </SelectTrigger>
                <SelectContent>
                  {unlinked.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      Perimti: {m.name}
                    </SelectItem>
                  ))}
                  <SelectItem value={NEW_RECORD}>Naujas pirtininkas</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
          <p className="text-xs text-muted-foreground">Perėmus ranka įvestą įrašą, jo seansai ir rezervacijos lieka šiam žmogui. Priskyrimo atšaukti negalima.</p>
          {err.linkMasterId ? <p className="text-xs text-destructive">{err.linkMasterId.message}</p> : null}
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sp-price">Kaina už rezervaciją, €</Label>
          <Input id="sp-price" inputMode="decimal" className="min-h-11" aria-invalid={!!err.price} {...register("price")} />
          {err.price ? <p className="text-xs text-destructive">{err.price.message}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sp-min">Min. trukmė, val.</Label>
          <Input id="sp-min" inputMode="numeric" className="min-h-11" aria-invalid={!!err.minHours} {...register("minHours")} />
          {err.minHours ? <p className="text-xs text-destructive">{err.minHours.message}</p> : null}
        </div>
      </div>
      <Controller
        control={control}
        name="listed"
        render={({ field }) => (
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <Switch checked={field.value && !disabled} disabled={disabled} onCheckedChange={field.onChange} />
            Rodyti rezervacijoje
          </label>
        )}
      />
      {disabled ? <p className="text-xs text-muted-foreground">Darbuotojas išjungtas, todėl pirtininkas nerodomas.</p> : null}
    </fieldset>
  );
}
