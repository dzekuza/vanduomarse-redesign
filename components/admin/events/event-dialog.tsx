"use client";

import { useInstructor } from "../instruktorius/use-instructor";
import { usePirtininkas } from "../sauna/use-pirtininkas";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useAdmin } from "../admin-store";
import { eventSchema, repeats, type EventFormValues } from "./event-schema";
import { EventSpaceSelect } from "./event-space-select";
import { EventVisibilityField } from "./event-visibility-field";
import { RepeatField } from "./repeat-field";
import { SaunaMultiPicker } from "../sauna/sauna-multi-picker";
import { EVENT_CATEGORIES, type EventCategory } from "@/lib/park-events";
import type { ManagedEvent } from "@/lib/admin/types";
import { eventWindow, spaceTakenBy } from "@/lib/space-booking";
import { dateKey, type Sauna } from "@/lib/sauna";
import { repeatDays, type RepeatMode } from "@/lib/session-repeat";
import { formatDay } from "@/lib/admin/format";
import { minutesUntilClose, placeAttendantSuffix, saunaSessionLabel, saunaSessionShareHref, sessionSaunaIds } from "@/lib/sauna-events";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface EventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing event to edit; omit to create. */
  event?: ManagedEvent;
  /** When creating, copy this event's details (duplicate); the copy is a new event with no tickets sold or held. */
  template?: ManagedEvent;
  /** When creating, start in this category and hide the category picker (e.g. a sauna session from the sauna admin). */
  presetCategory?: EventCategory;
  /** When creating, start on this day (yyyy-mm-dd), e.g. from a calendar cell. */
  presetDate?: string;
  /** When creating, start at this time (hh:mm), e.g. from a calendar hour cell. */
  presetTime?: string;
  /** When creating a sauna session, start with this sauna ticked. */
  presetSaunaId?: string;
  /** When creating, start in this event space (from the Erdvės page). */
  presetSpaceId?: string;
}

/**
 * A sauna session's place is its saunas' names ("Malkinė pirtis + Suomiška sauna"), built on submit from the ticked
 * saunas (ADR-0151); an old "Sauna · attendant" suffix is kept while no master is chosen.
 */
/** Closing hours of the given saunas, for a "Visa diena" session's length. */
const closeHoursOf = (saunas: readonly Sauna[], ids: readonly string[]) => saunas.filter((s) => ids.includes(s.id)).map((s) => s.rates.closeHour);

function toValues(saunas: readonly Sauna[], e?: ManagedEvent, presetCategory?: EventCategory, presetDate?: string, defaultPlace = "Skoniai Marse", presetSpaceId = "", presetTime = "19:00", presetSaunaId?: string): EventFormValues {
  const firstSauna = presetSaunaId ?? (saunas.find((s) => s.active) ?? saunas[0])?.id;
  const sessionSaunas = e?.category === "pirtis" ? sessionSaunaIds(e, saunas) : firstSauna ? [firstSauna] : [];
  return {
    title: e?.title ?? "",
    category: e?.category ?? presetCategory ?? "vakarai",
    date: e?.date ?? presetDate ?? "",
    time: e?.time ?? presetTime,
    durationMinutes: e?.durationMinutes == null ? (!e && presetSpaceId ? "180" : "") : String(e.durationMinutes),
    place: e ? e.place : defaultPlace,
    // While a sale runs the form shows the regular price in "Kaina" and the charged price in "Akcijos kaina".
    price: e?.regularPrice != null ? String(e.regularPrice) : e?.price == null ? "" : String(e.price),
    salePrice: e?.regularPrice != null && e.price != null ? String(e.price) : "",
    capacity: e?.capacity == null ? "" : String(e.capacity),
    blurb: e?.blurb ?? "",
    description: e?.description ?? "",
    // A session that ends exactly at its saunas' closing hour reads back as "Visa diena".
    fullDay: e?.category === "pirtis" && e.durationMinutes != null && e.durationMinutes === minutesUntilClose(e.time, closeHoursOf(saunas, sessionSaunas)),
    visibility: e?.calendarPrivate ? "private" : e?.published ? (e.unlisted && e.category === "pirtis" ? "link" : "public") : "draft",
    programId: e?.programId ?? "",
    saunaMasterId: e?.saunaMasterId ?? "",
    instructorId: e?.instructorId ?? "",
    spaceId: e ? (e.spaceId ?? "") : presetSpaceId,
    // Duplicating or editing keeps the saunas; an old row without them is read from its place name.
    saunaIds: sessionSaunas,
    repeat: "none",
    repeatUntil: "",
    repeatDates: [],
  };
}

/** Wording when the dialog is opened for one kind of event (a sauna session, a quad tour) instead of a generic event. */
const KIND_COPY: Partial<Record<EventCategory, { nom: string; acc: string; created: string; updated: string; fresh?: string }>> = {
  pirtis: { nom: "seansas", acc: "seansą", created: "Seansas sukurtas", updated: "Seansas atnaujintas" },
  akademija: { nom: "grupinė treniruotė", acc: "grupinę treniruotę", created: "Grupinė treniruotė sukurta", updated: "Grupinė treniruotė atnaujinta", fresh: "Nauja" },
};

/** Create or edit an event. Remounted per event (key) so defaults reset. */
export function EventDialog({ open, onOpenChange, event, template, presetCategory, presetDate, presetTime, presetSaunaId, presetSpaceId }: EventDialogProps) {
  // A copy of a past event (e.g. from the sauna session history) starts without a date, so a new one is picked.
  const source = event ?? (template && template.date < dateKey(new Date()) ? { ...template, date: "" } : template);
  const { saveEvent, programs, saunas, saunaMasters, lessonInstructors, spaces, spaceBookings, events } = useAdmin();
  const { restricted: pirtininkas, masterId: ownMasterId } = usePirtininkas();
  const { restricted: instructorOnly, instructorId: ownInstructorId } = useInstructor();
  const sessionDialog = presetCategory === "pirtis";
  // A lesson (pamoka) is an event of category akademija created from /admin/pamokos: it has an instructor and a length, never a space.
  const lessonDialog = presetCategory === "akademija";
  const presetSpace = spaces.find((s) => s.id === presetSpaceId);
  const defaultPlace = sessionDialog ? "" : lessonDialog ? "Vanduo Marse" : presetSpace?.label;
  const { register, control, handleSubmit, setError, setValue, formState } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    // A Pirtininkas always leads their own sessions, so the field is fixed to them.
    defaultValues: { ...toValues(saunas, source, presetCategory, presetDate, defaultPlace, presetSpaceId, presetTime, presetSaunaId), ...(pirtininkas && ownMasterId ? { saunaMasterId: ownMasterId } : {}), ...(instructorOnly && ownInstructorId ? { instructorId: ownInstructorId } : {}) },
  });
  const lockCategory = !!presetCategory;
  const copy = presetCategory ? KIND_COPY[presetCategory] : undefined;
  const category = useWatch({ control, name: "category" });
  const programId = useWatch({ control, name: "programId" });
  const sessionPrograms = programs.filter((p) => p.kind === "session");
  const program = sessionPrograms.find((p) => p.id === programId);
  const saunaMasterId = useWatch({ control, name: "saunaMasterId" });
  // Active masters, plus the session's own one if it has since been switched off, so editing never drops it silently.
  const masterChoices = saunaMasters.filter((m) => m.active || m.id === saunaMasterId);
  const instructorId = useWatch({ control, name: "instructorId" });
  // Active instructors, plus the lesson's own one if they have since been switched off.
  const instructorChoices = lessonInstructors.filter((i) => i.active || i.id === instructorId);
  const spaceId = useWatch({ control, name: "spaceId" });
  // Active spaces, plus the event's own one if it has since been switched off.
  const spaceChoices = spaces.filter((s) => s.active || s.id === spaceId);
  const inSpace = category !== "pirtis" && spaceId !== "";
  const saunaIds = useWatch({ control, name: "saunaIds" });
  // Active saunas, plus the session's own ones if they have since been hidden, so editing never drops one silently.
  const saunaChoices = saunas.filter((s) => s.active || saunaIds.includes(s.id));
  const fullDay = useWatch({ control, name: "fullDay" });
  const time = useWatch({ control, name: "time" });
  const untilClose = minutesUntilClose(time, closeHoursOf(saunas, saunaIds));
  const err = formState.errors;

  const submit = handleSubmit(async (v) => {
    // A lesson never books an event space (the `apyrankes` policy requires none), so an old one is freed on save.
    const space = v.category !== "pirtis" && !lessonDialog && v.spaceId ? v.spaceId : undefined;
    if (space) {
      const taken = spaceTakenBy([space], eventWindow(v.date, v.time, Number(v.durationMinutes)), spaceBookings, events, spaces, event?.id);
      if (taken) return setError("spaceId", { message: `Erdvė šiuo laiku užimta: ${taken}.` });
    }
    const sessionFullDay = v.category === "pirtis" && v.fullDay;
    const fullDayMinutes = minutesUntilClose(v.time, closeHoursOf(saunas, v.saunaIds));
    if (sessionFullDay && fullDayMinutes === null) return setError("durationMinutes", { message: "Visa diena: seansas turi prasidėti prieš pirties uždarymą." });
    const id = event?.id ?? crypto.randomUUID();
    const linkOnly = v.visibility === "link" && v.category === "pirtis";
    // Only a session with places can be booked from its link (the public readers skip one without a limit).
    if (linkOnly && v.capacity === "") return setError("capacity", { message: "Seansui su nuoroda nurodykite vietų skaičių." });
    const build = (id: string, date: string): ManagedEvent => ({
      id,
      title: v.title,
      category: v.category as EventCategory,
      date,
      time: v.time,
      durationMinutes: sessionFullDay ? (fullDayMinutes ?? undefined) : v.category === "pirtis" || v.category === "akademija" || space ? (v.durationMinutes ? Number(v.durationMinutes) : undefined) : source?.durationMinutes,
      // A chosen master replaces the old "Pirtis · name" text suffix, which the public page reads as the host.
      place: v.category === "pirtis"
        ? saunaSessionLabel(
            v.saunaIds.flatMap((id) => saunas.find((s) => s.id === id)?.name ?? []),
            v.saunaMasterId ? "" : placeAttendantSuffix(source?.category === "pirtis" ? source.place : undefined),
          ) || (source?.place ?? "Pirtis")
        : v.place,
      blurb: v.blurb,
      // Sent only when there is (or was) long text, so a save works before the description column exists.
      description: v.category === "pirtis" && (v.description || source?.description) ? v.description : undefined,
      price: program ? program.price : v.salePrice !== "" ? Number(v.salePrice) : v.price === "" ? null : Number(v.price),
      regularPrice: !program && v.salePrice !== "" ? Number(v.price) : undefined,
      capacity: v.capacity === "" ? null : Number(v.capacity),
      sold: event?.sold ?? 0,
      held: event?.held ?? 0,
      published: v.visibility === "public" || linkOnly,
      unlisted: linkOnly || source?.unlisted ? linkOnly : undefined,
      calendarPrivate: v.visibility === "private" || source?.calendarPrivate ? v.visibility === "private" : undefined,
      programId: v.category === "pirtis" && program ? program.id : undefined,
      saunaMasterId: v.category === "pirtis" && v.saunaMasterId ? v.saunaMasterId : undefined,
      instructorId: v.category === "akademija" && v.instructorId ? v.instructorId : undefined,
      saunaIds: v.category === "pirtis" ? v.saunaIds : [],
      spaceId: space,
    });
    // "Dažnumas": a new sauna session or group lesson is also created on each repeat day, one save per day.
    const extraDays = !event && repeats(v.category) ? repeatDays({ start: v.date, mode: v.repeat as RepeatMode, until: v.repeatUntil, picked: v.repeatDates }) : [];
    const unit = v.category === "akademija" ? "treniruočių" : "seansų";
    const result = await saveEvent(build(id, v.date));
    if ("error" in result) {
      setError("root", { message: result.error.message });
      return;
    }
    if (extraDays.length > 0) {
      const failed: string[] = [];
      for (const day of extraDays) {
        const copy = await saveEvent(build(crypto.randomUUID(), day));
        if ("error" in copy) failed.push(`${formatDay(day)} (${copy.error.message})`);
      }
      if (failed.length > 0) toast.error(`Sukurta ${extraDays.length + 1 - failed.length} iš ${extraDays.length + 1} ${unit}. Nepavyko: ${failed.join("; ")}`);
      else toast.success(`Sukurta ${extraDays.length + 1} ${unit}`);
      onOpenChange(false);
      return;
    }
    const message = copy ? (event ? copy.updated : copy.created) : event ? "Renginys atnaujintas" : "Renginys sukurtas";
    if (linkOnly) {
      const url = `${window.location.origin}${saunaSessionShareHref(id)}`;
      toast.success(message, {
        description: "Seansas matomas tik su nuoroda.",
        action: { label: "Kopijuoti nuorodą", onClick: () => void navigator.clipboard.writeText(url).then(() => toast.success("Nuoroda nukopijuota")) },
      });
    } else toast.success(message);
    onOpenChange(false);
  });

  const field = (id: keyof EventFormValues, label: string, input: React.ReactNode, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {input}
      {hint ? <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p> : null}
      {err[id] ? <p className="text-xs text-destructive">{err[id]?.message}</p> : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{event ? `Redaguoti ${copy?.acc ?? "renginį"}` : `${copy?.fresh ?? "Naujas"} ${copy?.nom ?? "renginys"}`}</DialogTitle>
          <DialogDescription>Kainą ar vietų skaičių palikite tuščią, jei įėjimas nemokamas ar vietų neribojame.</DialogDescription>
        </DialogHeader>
        <form id="event-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">{field("title", "Pavadinimas", <Input id="title" aria-invalid={!!err.title} {...register("title")} />)}</div>
          {lockCategory
            ? null
            : field(
                "category",
                "Kategorija",
                <Controller
                  control={control}
                  name="category"
                  render={({ field: f }) => (
                    <Select value={f.value} onValueChange={f.onChange}>
                      <SelectTrigger id="category" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EVENT_CATEGORIES.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />,
              )}
          {category === "pirtis" && sessionPrograms.length
            ? field(
                "programId",
                "Pirties programa",
                <Controller
                  control={control}
                  name="programId"
                  render={({ field: f }) => (
                    <Select value={f.value || "none"} onValueChange={(v) => f.onChange(v === "none" ? "" : v)}>
                      <SelectTrigger id="programId" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Be programos</SelectItem>
                        {sessionPrograms.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />,
              )
            : null}
          {category === "pirtis" && !pirtininkas
            ? field(
                "saunaMasterId",
                "Pirtininkas",
                <Controller
                  control={control}
                  name="saunaMasterId"
                  render={({ field: f }) => (
                    <Select value={f.value || "none"} onValueChange={(v) => f.onChange(v === "none" ? "" : v)}>
                      <SelectTrigger id="saunaMasterId" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Be pirtininko</SelectItem>
                        {masterChoices.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.active ? m.name : `${m.name} (išjungtas)`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />,
                masterChoices.length ? undefined : "Pirtininkų dar nėra: savininkas turi priskirti darbuotojui pirtininkų rolę ir užpildyti jo profilį (Darbuotojai).",
              )
            : null}
          {category === "akademija" && !instructorOnly
            ? field(
                "instructorId",
                "Instruktorius",
                <Controller
                  control={control}
                  name="instructorId"
                  render={({ field: f }) => (
                    <Select value={f.value || "none"} onValueChange={(v) => f.onChange(v === "none" ? "" : v)}>
                      <SelectTrigger id="instructorId" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Be instruktoriaus</SelectItem>
                        {instructorChoices.map((i) => (
                          <SelectItem key={i.id} value={i.id}>
                            {i.active ? i.name : `${i.name} (išjungtas)`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />,
                instructorChoices.length ? undefined : "Instruktorių dar nėra: pridėkite juos skirtuke „Instruktoriai“.",
              )
            : null}
          {category !== "pirtis" && !lessonDialog && spaceChoices.length
            ? field(
                "spaceId",
                "Erdvė",
                <Controller
                  control={control}
                  name="spaceId"
                  render={({ field: f }) => (
                    <EventSpaceSelect
                      id="spaceId"
                      value={f.value}
                      spaces={spaceChoices}
                      invalid={!!err.spaceId}
                      onChange={(next, space) => {
                        f.onChange(next);
                        if (space) setValue("place", space.label, { shouldValidate: true });
                      }}
                    />
                  )}
                />,
                "Pasirinkta erdvė renginio metu užimama: jos nebus galima išnuomoti.",
              )
            : null}
          {category === "pirtis" ? (
            <div className="sm:col-span-2">
              {field(
                "saunaIds",
                "Pirtys",
                <Controller
                  control={control}
                  name="saunaIds"
                  render={({ field: f }) => (
                    <SaunaMultiPicker
                      id="saunaIds"
                      saunas={saunaChoices}
                      value={f.value}
                      onChange={f.onChange}
                      invalid={!!err.saunaIds}
                      describedBy="saunaIds-hint"
                    />
                  )}
                />,
                "Seansas vyksta visose pažymėtose pirtyse: jų metu privačiai jos neišnuomojamos. Vietų skaičius bendras.",
              )}
            </div>
          ) : (
            field("place", "Vieta", <Input id="place" aria-invalid={!!err.place} {...register("place")} />)
          )}
          {field("date", "Data", <Controller control={control} name="date" render={({ field: f }) => <DatePicker id="date" value={f.value} onChange={f.onChange} invalid={!!err.date} />} />)}
          {field("time", "Laikas", <Input id="time" type="time" aria-invalid={!!err.time} {...register("time")} />)}
          {repeats(category) && !event ? <RepeatField control={control} errors={err} /> : null}
          {category === "pirtis" ? (
            <div className="space-y-2">
              {field(
                "durationMinutes",
                "Trukmė (min.)",
                fullDay ? (
                  // The length follows the start and the saunas' closing hour; it is computed again on submit.
                  <Input key="until-close" id="durationMinutes" readOnly value={untilClose ? String(untilClose) : ""} aria-describedby="durationMinutes-hint" aria-invalid={!!err.durationMinutes} />
                ) : (
                  <Input
                    key="minutes"
                    id="durationMinutes"
                    inputMode="numeric"
                    placeholder={String(program?.durationMinutes ?? 60)}
                    aria-describedby="durationMinutes-hint"
                    aria-invalid={!!err.durationMinutes}
                    {...register("durationMinutes")}
                  />
                ),
                fullDay
                  ? untilClose ? `Iki pirties uždarymo: ${untilClose} min.` : "Pradžia turi būti prieš pirties uždarymą."
                  : program ? `Palikus tuščią, taikoma programos trukmė (${program.durationMinutes} min.).` : "Palikus tuščią, taikoma 60 min. trukmė.",
              )}
              <Controller control={control} name="fullDay" render={({ field: f }) => (
                <Label htmlFor="fullDay" className="flex min-h-11 cursor-pointer items-center gap-3 font-normal">
                  <Checkbox id="fullDay" checked={f.value} onCheckedChange={(checked) => f.onChange(checked === true)} />
                  Visa diena (iki pirties uždarymo)
                </Label>
              )} />
            </div>
          ) : inSpace || category === "akademija" ? field(
            "durationMinutes",
            "Trukmė (min.)",
            <Input id="durationMinutes" inputMode="numeric" placeholder={category === "akademija" ? "60" : "180"} aria-describedby="durationMinutes-hint" aria-invalid={!!err.durationMinutes} {...register("durationMinutes")} />,
            category === "akademija" ? "Treniruotės trukmė minutėmis. Nebūtina." : "Tiek laiko erdvė bus užimta.",
          ) : null}
          {field("price", "Kaina, €", <Input id="price" inputMode="decimal" placeholder={program ? `Pagal programą: ${program.price} €` : "Nemokamai"} disabled={!!program} aria-invalid={!!err.price} {...register("price")} />)}
          {program
            ? null
            : field(
                "salePrice",
                "Akcijos kaina, €",
                <Input id="salePrice" inputMode="decimal" placeholder="Be akcijos" aria-describedby="salePrice-hint" aria-invalid={!!err.salePrice} {...register("salePrice")} />,
                "Svetainėje rodoma vietoje kainos, sena kaina perbraukta.",
              )}
          {field("capacity", "Vietų skaičius", <Input id="capacity" inputMode="numeric" placeholder="Neribota" aria-invalid={!!err.capacity} {...register("capacity")} />)}
          <div className="sm:col-span-2">{field("blurb", category === "pirtis" ? "Trumpas aprašymas" : "Aprašymas", <Textarea id="blurb" rows={3} aria-invalid={!!err.blurb} {...register("blurb")} />)}</div>
          {category === "pirtis" ? (
            <div className="sm:col-span-2">
              {field(
                "description",
                "Platus aprašymas",
                <Textarea id="description" rows={6} aria-describedby="description-hint" aria-invalid={!!err.description} {...register("description")} />,
                "Rodomas seanso lange po trumpu aprašymu. Nebūtinas.",
              )}
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <Controller control={control} name="visibility" render={({ field: f }) => (
              <EventVisibilityField
                value={f.value}
                onChange={f.onChange}
                sauna={category === "pirtis"}
                sharedEventId={event?.unlisted && event.published ? event.id : undefined}
              />
            )} />
          </div>
          {err.root?.message ? <p role="alert" className="text-xs text-destructive sm:col-span-2">{err.root.message}</p> : null}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Atšaukti
          </Button>
          <Button type="submit" form="event-form" disabled={formState.isSubmitting}>
            {event ? "Išsaugoti" : "Sukurti"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
