"use client";

import { Controller, useWatch, type Control, type FieldErrors } from "react-hook-form";
import type { EventFormValues } from "./event-schema";
import { formatDay } from "@/lib/admin/format";
import { MAX_REPEATS, REPEAT_OPTIONS, repeatDays, type RepeatMode } from "@/lib/session-repeat";
import { CalendarGrid } from "@/components/ui/calendar-grid";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface RepeatFieldProps {
  control: Control<EventFormValues>;
  errors: FieldErrors<EventFormValues>;
}

/** "Dažnumas" of a new sauna session or group lesson: one copy per day, per week until a date, or on days picked in a calendar. */
export function RepeatField({ control, errors }: RepeatFieldProps) {
  const [date, mode, until, picked] = useWatch({ control, name: ["date", "repeat", "repeatUntil", "repeatDates"] });
  const extra = repeatDays({ start: date, mode: mode as RepeatMode, until, picked });
  const next = date || undefined;

  return (
    <div className="space-y-3 sm:col-span-2">
      <div className="space-y-1.5">
        <Label htmlFor="repeat">Dažnumas</Label>
        <Controller
          control={control}
          name="repeat"
          render={({ field: f }) => (
            <Select value={f.value} onValueChange={f.onChange}>
              <SelectTrigger id="repeat" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPEAT_OPTIONS.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      {mode === "daily" || mode === "weekly" ? (
        <div className="space-y-1.5">
          <Label htmlFor="repeatUntil">Kartoti iki</Label>
          <Controller
            control={control}
            name="repeatUntil"
            render={({ field: f }) => <DatePicker id="repeatUntil" value={f.value} onChange={f.onChange} min={next} openOn={next} invalid={!!errors.repeatUntil} />}
          />
          {errors.repeatUntil ? <p className="text-xs text-destructive">{errors.repeatUntil.message}</p> : null}
        </div>
      ) : null}

      {mode === "dates" ? (
        <div className="space-y-1.5">
          <Label>Kokiomis dienomis kartoti</Label>
          <Controller
            control={control}
            name="repeatDates"
            render={({ field: f }) => (
              <div className="w-fit max-w-full overflow-x-auto border p-2">
                <CalendarGrid
                  value=""
                  openOn={next}
                  min={next}
                  onSelect={(key) => f.onChange(f.value.includes(key) ? f.value.filter((d) => d !== key) : [...f.value, key])}
                  dayDetails={(key) => (f.value.includes(key) ? { label: "pažymėta", indicator: <span className="size-1.5 rounded-full bg-rust" /> } : undefined)}
                />
              </div>
            )}
          />
          {errors.repeatDates ? <p className="text-xs text-destructive">{errors.repeatDates.message}</p> : null}
        </div>
      ) : null}

      {mode !== "none" ? (
        <p className="text-xs text-muted-foreground">
          {extra.length === 0
            ? "Kol kas bus sukurtas tik šis įrašas."
            : extra.length > MAX_REPEATS
              ? `Per daug: vienu kartu galima sukurti ne daugiau kaip ${MAX_REPEATS} papildomų pasikartojimų.`
              : `Bus sukurta dar ${extra.length}: ${extra.slice(0, 4).map(formatDay).join("; ")}${extra.length > 4 ? "…" : ""}`}
        </p>
      ) : null}
    </div>
  );
}
