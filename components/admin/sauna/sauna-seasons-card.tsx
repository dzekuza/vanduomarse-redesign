"use client";

import { Controller, useWatch, type Control, type FieldErrors, type UseFormGetValues, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { SAUNA_DEFAULT_DAYS, saunaLastDay, todayKey } from "@/lib/sauna";
import { SaunaSeasonsFields } from "./sauna-seasons-fields";
import type { SaunaValues } from "./sauna-schema";

interface SaunaSeasonsCardProps {
  control: Control<SaunaValues>;
  register: UseFormRegister<SaunaValues>;
  setValue: UseFormSetValue<SaunaValues>;
  getValues: UseFormGetValues<SaunaValues>;
  errors: FieldErrors<SaunaValues>;
}

/** The last day the website would sell with the values in the form. */
function LastDay({ control }: { control: Control<SaunaValues> }) {
  const lastBookableOn = useWatch({ control, name: "lastBookableOn" });
  const seasons = useWatch({ control, name: "rates.seasons" }) ?? [];
  const ends = seasons.filter((s) => s.endsOn).map((s) => ({ ...s, weekdayPrices: {}, weekendPrices: {} }));
  return <strong className="font-medium text-foreground">{saunaLastDay({ rates: { seasons: ends }, lastBookableOn }, todayKey())}</strong>;
}

/** Seasons with their own prices, and how far ahead the website sells this sauna. */
export function SaunaSeasonsCard({ control, register, setValue, getValues, errors }: SaunaSeasonsCardProps) {
  const untilError = errors.lastBookableOn?.message;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sezonai</CardTitle>
        <CardDescription>
          Laikotarpiai su savo kainomis; kitomis dienomis galioja bazinės kainos. Naujas sezonas pradedamas nuo bazinių kainų: jei jos tokios pačios, nieko nekeiskite.
          Trumpesnis sezonas gali būti ilgesniojo viduje, tada jo dienoms taikoma jo kaina.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <SaunaSeasonsFields control={control} register={register} setValue={setValue} getValues={getValues} errors={errors} />
        <div className="space-y-1.5">
          <Label htmlFor="sauna-until">Rezervuoti galima iki (imtinai)</Label>
          <Controller
            control={control}
            name="lastBookableOn"
            render={({ field }) => (
              <DatePicker id="sauna-until" value={field.value} onChange={field.onChange} min={todayKey()} placeholder="Automatiškai" describedBy="sauna-until-hint" invalid={!!untilError} />
            )}
          />
          {untilError ? <p className="text-xs text-destructive">{untilError}</p> : null}
          <p id="sauna-until-hint" className="text-xs text-muted-foreground">
            Paskutinė diena, kurią galima rezervuoti svetainėje: <LastDay control={control} />. Nenurodžius datos, rezervuoti galima {SAUNA_DEFAULT_DAYS} dienų į priekį arba iki
            paskutinio sezono pabaigos, bet ne toliau kaip beveik metus. Darbuotojai rezervuoti gali visada.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
