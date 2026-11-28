"use client";

import { BedIcon, FireIcon, ForkKnifeIcon, PackageIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { BookingPrice } from "@/components/booking/booking-price";
import { QuoteRequestForm } from "@/components/booking/quote-request-form";
import { CompactStepper } from "@/components/booking/stepper";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { bookingDayAvailability } from "@/components/reservation/booking-day-availability";
import { DateField } from "@/components/reservation/date-field";
import { useLiveData } from "@/components/services/live-activity";
import { Switch } from "@/components/ui/switch";
import {
  CIONGO_DEFAULT_PEOPLE,
  CIONGO_MAX_RUNS,
  CIONGO_OVERNIGHT_PER_PERSON,
  CIONGO_RIDERS_PER_QUAD,
  CIONGO_SAUNA_HOURS,
  CIONGO_SAUNA_IDS,
  CIONGO_SAUNA_KEY,
  CIONGO_SAUNA_LABEL,
  ciongoDefaultRuns,
  ciongoEstimate,
  ciongoFromPrice,
  ciongoOptionalItems,
  ciongoPackage,
  ciongoPackagesByPrice,
  ciongoPeopleRange,
  ciongoQuadRange,
  ciongoSaunaPrice,
  type CiongoPriceSources,
  type CiongoSaunaChoice,
} from "@/lib/ciongo-packages";
import { formatMoney } from "@/lib/event-pricing";
import { QUAD_TOUR_LEAD_DAYS, quadTourFirstDay, quadTourLastDay, quadTourMaxUnits } from "@/lib/quads";
import { RESERVATION_DAYS } from "@/lib/reservation";
import { dateKey, longDateLabel, nextDays } from "@/lib/sauna";
import { CiongoPackageDialog } from "./ciongo-package-dialog";
import { useCiongoPackage } from "./ciongo-package-state";
import { quadTourStarts } from "./quad-tour-plan";

const SAUNA_CHOICES: CiongoSaunaChoice[] = ["suomiska", "malkine"];

/** The CIONGO packages' price sources from the live page data: the active tour route and the two saunas. */
export function useCiongoSources(): CiongoPriceSources {
  const data = useLiveData();
  return useMemo(() => {
    const rates = (choice: CiongoSaunaChoice) => data.sauna.saunas.find(({ id, active }) => id === CIONGO_SAUNA_IDS[choice] && active)?.rates;
    const suomiska = rates("suomiska");
    const malkine = rates("malkine");
    return {
      route: data.quads.tourRoutes.find(({ active }) => active) ?? null,
      saunas: { ...(suomiska ? { suomiska } : {}), ...(malkine ? { malkine } : {}) },
      masterPrice: data.sauna.masters.filter(({ active }) => active).reduce<number | null>((low, { price }) => low === null ? price : Math.min(low, price), null),
    };
  }, [data]);
}

/**
 * The booking panel of the quads page (the only way to book there since 2026-11-27; tours alone stay on /rezervacija): a CIONGO package, the sauna (Finnish or wood-fired with a sauna master), the group size,
 * optional cabins and a date, priced live and sent to the team as an inquiry (ADR-0142). Nothing is held until staff confirm.
 */
export function CiongoPackageBooking() {
  const data = useLiveData();
  const sources = useCiongoSources();
  const { packageId, setPackageId } = useCiongoPackage();
  const pkg = ciongoPackage(packageId);
  const route = sources.route;
  const peopleRange = ciongoPeopleRange(route, pkg);
  // Each package starts at the group its price is quoted for; a count the visitor sets holds for that package.
  const [peopleChoice, setPeopleChoice] = useState<{ packageId: string; value: number } | null>(null);
  const people = Math.min(peopleRange.max, Math.max(peopleRange.min,
    pkg && peopleChoice?.packageId === pkg.id ? peopleChoice.value : pkg?.basePeople ?? CIONGO_DEFAULT_PEOPLE));
  const setPeople = (value: number) => { if (pkg) setPeopleChoice({ packageId: pkg.id, value }); };
  // Null until the visitor sets the quads: then one each, as far as the tour cap allows.
  const [quadChoice, setQuadChoice] = useState<number | null>(null);
  const quadRange = ciongoQuadRange(people, route, pkg);
  const quads = Math.min(quadRange.max, Math.max(quadRange.min, quadChoice ?? quadRange.max));
  // Big events (`maxGuests`): runs follow the guest count until the visitor sets them; one run otherwise.
  const [runsChoice, setRunsChoice] = useState<number | null>(null);
  const runs = pkg?.maxGuests ? Math.min(CIONGO_MAX_RUNS, Math.max(1, runsChoice ?? ciongoDefaultRuns(people, route))) : 1;
  // Each package starts on its own sauna (Mergvakaris: wood-fired with a sauna master); a pick holds for that package.
  const [saunaChoice, setSaunaChoice] = useState<{ packageId: string; value: CiongoSaunaChoice } | null>(null);
  const sauna = pkg && saunaChoice?.packageId === pkg.id ? saunaChoice.value : pkg?.sauna ?? "suomiska";
  const setSauna = (value: CiongoSaunaChoice) => { if (pkg) setSaunaChoice({ packageId: pkg.id, value }); };
  const [overnight, setOvernight] = useState(false);
  // Optional items ("Individualus paketas"): what the visitor added, by `ciongoItemKey`.
  const [extras, setExtras] = useState<string[]>([]);
  const optionalItems = pkg ? ciongoOptionalItems(pkg) : [];
  const chosenExtras = extras.filter((key) => optionalItems.some((item) => item.key === key));
  const saunaOptional = optionalItems.some(({ key }) => key === CIONGO_SAUNA_KEY);
  const hasSauna = Boolean(pkg?.items.some(({ kind }) => kind === "sauna")) && (!saunaOptional || chosenExtras.includes(CIONGO_SAUNA_KEY));
  const toggleExtra = (key: string, on: boolean) => setExtras((current) => on ? [...new Set([...current, key])] : current.filter((k) => k !== key));
  const [date, setDate] = useState<Date | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  // Requests start two days out (CIONGO brings the quads to the park) and run to QUAD_TOUR_BOOK_UNTIL.
  const days = useMemo(() => {
    const first = quadTourFirstDay(data.quads.today);
    const last = quadTourLastDay(dateKey(nextDays(first, RESERVATION_DAYS).at(-1) ?? new Date()));
    return nextDays(first, Math.round((Date.parse(last) - Date.parse(first)) / 86_400_000) + 1);
  }, [data.quads.today]);
  const day = date ? dateKey(date) : null;
  const saunaOffered = SAUNA_CHOICES.filter((choice) => sources.saunas[choice]);
  const chosenSauna = saunaOffered.includes(sauna) ? sauna : saunaOffered[0] ?? "suomiska";
  const estimate = pkg ? ciongoEstimate(pkg, { people, quads, runs, sauna: chosenSauna, overnight, day, extras: chosenExtras }, sources) : null;
  const saunaMaxParty = hasSauna ? sources.saunas[chosenSauna]?.maxParty ?? null : null;
  const loaded = useMemo(() => new Set(days.map(dateKey)), [days]);

  // Laisva / Pilna like the other booking forms: enough quads free for the whole group (and its guides) at some start.
  // Days past the loaded availability window get no mark; the team confirms those.
  function dayDetails(candidate: Date) {
    const key = dateKey(candidate);
    if (!route || !loaded.has(key)) return undefined;
    const available = quadTourStarts(data.quads, key, route).some(({ free }) => quadTourMaxUnits(route, free) >= quads);
    return bookingDayAvailability(available, false);
  }
  const withCabins = pkg?.overnight === "included" || (pkg?.overnight === "optional" && overnight);

  return (
    <div className="space-y-5">
      <fieldset className="@container min-w-0">
        <legend className="mb-3 flex items-center gap-2 text-sm font-bold"><PackageIcon size={18} aria-hidden /> Tipas</legend>
        <div className="grid grid-cols-1 gap-2 @xs:grid-cols-2">
          {ciongoPackagesByPrice(sources).map((option) => {
            const active = option.id === pkg?.id;
            const from = ciongoFromPrice(option, sources).min;
            return (
              <div key={option.id} className="relative isolate min-w-0">
                <FilterChip active={active} onClick={() => setPackageId(option.id)} className={`h-full w-full ${BOOKING_CHOICE_CLASS} pr-11`}>
                  <span className="font-bold">{option.title}</span>
                  <span className={`text-xs leading-snug ${active ? "text-dust/80" : "text-copy"}`}>{option.tileSummary}</span>
                  <span className={`text-xs font-bold ${active ? "text-dust" : ""}`}>nuo {formatMoney({ min: from, max: from })} / {option.basePeople} žm.</span>
                </FilterChip>
                <CiongoPackageDialog pkg={option} sources={sources} onChoose={() => setPackageId(option.id)} className={`absolute top-0 right-0 ${active ? "text-dust" : "text-ink"}`} />
              </div>
            );
          })}
        </div>
      </fieldset>

      {pkg && estimate ? (
        <>
          <fieldset className="@container min-w-0">
            <legend className="mb-3 flex items-center gap-2 text-sm font-bold"><FireIcon size={18} aria-hidden /> Pirtis · {CIONGO_SAUNA_HOURS} val.</legend>
            <div className="grid grid-cols-1 gap-2 @xs:grid-cols-2">
              {saunaOffered.map((choice) => {
                const active = hasSauna && choice === chosenSauna;
                const price = ciongoSaunaPrice(choice, people, sources, day, pkg.weekend);
                return (
                  <FilterChip key={choice} active={active} onClick={() => { setSauna(choice); if (saunaOptional) toggleExtra(CIONGO_SAUNA_KEY, true); }} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                    <span className="font-bold">{choice === "suomiska" ? "Panoraminė elektrinė pirtis" : "Lietuviška malkinė pirtis su pirtininku"}</span>
                    <span className={`text-xs ${active ? "text-dust/80" : "text-copy"}`}>{price ? formatMoney(price) : ""}{day ? "" : pkg.weekend ? " · savaitgalį" : " · I–IV / V–VII"}</span>
                  </FilterChip>
                );
              })}
              {saunaOptional ? (
                <FilterChip active={!hasSauna} onClick={() => toggleExtra(CIONGO_SAUNA_KEY, false)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                  <span className="font-bold">Be pirties</span>
                  <span className={`text-xs ${hasSauna ? "text-copy" : "text-dust/80"}`}>Tik keturračiai ir kiti pasirinkimai</span>
                </FilterChip>
              ) : null}
            </div>
          </fieldset>

          {optionalItems.filter(({ key }) => key !== CIONGO_SAUNA_KEY).map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <label htmlFor={`ciongo-extra-${item.key}`} className="flex items-center gap-2 text-sm font-bold"><ForkKnifeIcon size={18} aria-hidden /> {item.title}</label>
                <Switch id={`ciongo-extra-${item.key}`} checked={chosenExtras.includes(item.key)} onCheckedChange={(on) => toggleExtra(item.key, on)} />
              </div>
              <p className="text-xs text-copy">{item.note} {item.priceLabel}.</p>
            </div>
          ))}

          <div className="space-y-2">
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <CompactStepper label="Žmonių" value={people} min={peopleRange.min} max={peopleRange.max} onChange={setPeople} editable />
              <CompactStepper label="Keturračių" value={quads} min={quadRange.min} max={quadRange.max} onChange={setQuadChoice} editable />
              {pkg.maxGuests ? <CompactStepper label="Reisų" value={runs} min={1} max={CIONGO_MAX_RUNS} onChange={setRunsChoice} /> : null}
            </div>
            <p className="text-xs text-copy">
              Keturratyje važiuoja 1 arba {CIONGO_RIDERS_PER_QUAD} žmonės, kaina – už keturratį. Nuo {peopleRange.min} iki {peopleRange.max} žmonių.
              {pkg.maxGuests ? ` Vienu metu keturračiais važiuoja iki ${(route?.maxUnits ?? quads) * CIONGO_RIDERS_PER_QUAD} žmonių (po du keturratyje); didesnei grupei suplanuosime iki ${CIONGO_MAX_RUNS} reisų – kiekvienas reisas skaičiuojamas atskirai, laiką suderinsime kartu.` : ""}
              {route?.groupFrom ? ` Nuo ${route.groupFrom} keturračių – grupės kaina.` : ""}
              {saunaMaxParty && people > saunaMaxParty ? ` Pirtyje telpa iki ${saunaMaxParty} žmonių – didesnei grupei laiką pirtyje suderinsime.` : ""}
            </p>
          </div>

          {pkg.overnight === "optional" ? (
            <div className="space-y-1">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <label htmlFor="ciongo-overnight" className="flex items-center gap-2 text-sm font-bold"><BedIcon size={18} aria-hidden /> Nakvynė</label>
                <Switch id="ciongo-overnight" checked={overnight} onCheckedChange={setOvernight} />
              </div>
              <p className="text-xs text-copy">Nameliuose visiems dalyviams, {CIONGO_OVERNIGHT_PER_PERSON.min}–{CIONGO_OVERNIGHT_PER_PERSON.max} € žmogui{pkg.nights > 1 ? ` už naktį, ${pkg.nights} naktys` : ""}.</p>
            </div>
          ) : null}

          <div className="space-y-2">
            <DateField date={date} days={days} dayDetails={dayDetails} firstDayLabel="Anksčiausia data" open={calendarOpen} onOpenChange={setCalendarOpen} onSelect={(next) => { setDate(next); setCalendarOpen(false); }} onClear={() => setDate(null)} />
            <p className="text-xs text-copy">Užklausą pateik bent prieš {QUAD_TOUR_LEAD_DAYS} dienas – CIONGO keturračius atveža į parką. „Laisva“ – tą dieną yra laisvų keturračių visai grupei. Pirtis I–IV pigesnė nei V–VII; laiką patvirtinsime.</p>
          </div>

          <div className="space-y-3 border-t border-line pt-4">
            <p className="text-micro uppercase text-copy">{pkg.title}</p>
            <ul className="space-y-2">
              {estimate.lines.map((line) => (
                <li key={line.id} className="flex items-start justify-between gap-3 text-xs">
                  <span className="min-w-0">
                    <span className="block font-bold">{line.title}</span>
                    <span className="block text-copy">{line.detail}</span>
                  </span>
                  <span className="shrink-0 font-bold tabular-nums">{formatMoney(line.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-line pt-4">
              <BookingPrice
                amount={formatMoney(estimate.total)}
                note={`${formatMoney(estimate.perPerson)} vienam žmogui. Preliminari kaina: maisto meniu ir laiką suderinsime.`}
              />
            </div>
            <QuoteRequestForm
              kicker="CIONGO paketas"
              idPrefix="ciongo"
              total={estimate.total}
              messageLines={() => [
                `Paketas · ${pkg.title}`,
                `Keturračiai · ${runs > 1 ? `${runs} reisai × ` : ""}${quads} (${people} žm.)`,
                hasSauna ? `Pirtis · ${CIONGO_SAUNA_LABEL[chosenSauna].title}` : "Be pirties",
                ...optionalItems.filter(({ key }) => key !== CIONGO_SAUNA_KEY && chosenExtras.includes(key)).map(({ title }) => `Papildomai · ${title}`),
                withCabins ? `Su nakvyne nameliuose${pkg.nights > 1 ? ` · ${pkg.nights} naktys` : ""}` : "",
                date ? `Data · ${longDateLabel(date)}` : "Data dar nepasirinkta",
              ]}
              request={() => ({
                eventType: `CIONGO paketas · ${pkg.title}`,
                date: day ?? "",
                guests: people,
                space: [hasSauna ? CIONGO_SAUNA_LABEL[chosenSauna].title : "", withCabins ? "nakvynė" : ""].filter(Boolean).join(" · "),
                estimateMin: estimate.total.min,
                estimateMax: estimate.total.max,
                calculatorInput: {
                  ciongoPackage: pkg.id,
                  sauna: chosenSauna,
                  people,
                  quads,
                  runs,
                  overnight: withCabins,
                  nights: withCabins ? pkg.nights : 0,
                  extras: chosenExtras,
                  lines: estimate.lines,
                  // Staff can book the sauna straight from the request (`inquirySaunas` in the admin).
                  saunas: hasSauna ? { [CIONGO_SAUNA_IDS[chosenSauna]]: { hours: CIONGO_SAUNA_HOURS, startHour: pkg.saunaStart } } : {},
                },
              })}
            />
          </div>
        </>
      ) : (
        <p className="text-xs text-copy">Pasirink tipą: kainą skaičiuosime pagal žmonių skaičių, pirtį ir datą.</p>
      )}
    </div>
  );
}
