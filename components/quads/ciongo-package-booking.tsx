"use client";

import { BedIcon, FireIcon, ForkKnifeIcon, JeepIcon, SquaresFourIcon, UsersIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BookingPrice } from "@/components/booking/booking-price";
import { BookingSummaryLines } from "@/components/booking/booking-summary-lines";
import { QuoteRequestForm } from "@/components/booking/quote-request-form";
import { ChoiceStep } from "@/components/booking/choice-step";
import { CompactStepper } from "@/components/booking/stepper";
import { BOOKING_CHOICE_CLASS, FilterChip } from "@/components/events/filter-chip";
import { bookingDayAvailability } from "@/components/reservation/booking-day-availability";
import { BookingDatePicker } from "@/components/reservation/booking-date-picker";
import { useOptionalLiveData } from "@/components/services/live-activity";
import { Switch } from "@/components/ui/switch";
import {
  CIONGO_MASTER_PRICE,
  CIONGO_MAX_RUNS,
  CIONGO_OVERNIGHT_PER_PERSON,
  CIONGO_QUADS,
  CIONGO_RIDERS_PER_QUAD,
  CIONGO_SAUNA_HOURS,
  CIONGO_SAUNA_IDS,
  CIONGO_SAUNA_KEY,
  CIONGO_SAUNA_LABEL,
  ciongoDefaultQuads,
  ciongoDefaultRuns,
  ciongoEstimate,
  ciongoFromPrice,
  ciongoOptionalItems,
  ciongoPackage,
  ciongoPackagesByPrice,
  ciongoPeopleRange,
  ciongoQuadRange,
  ciongoSaunaPeopleRange,
  ciongoSaunaPrice,
  ciongoWithMaster,
  type CiongoPriceSources,
  type CiongoSaunaChoice,
} from "@/lib/ciongo-packages";
import { formatMoney } from "@/lib/event-pricing";
import { QUAD_TOUR_LEAD_DAYS, quadTourFirstDay, quadTourLastDay, quadTourMaxUnits } from "@/lib/quads";
import { RESERVATION_DAYS, type ReservationData } from "@/lib/reservation";
import { dateKey, longDateLabel, nextDays } from "@/lib/sauna";
import { CiongoPackageDialog } from "./ciongo-package-dialog";
import { useCiongoPackage } from "./ciongo-package-state";
import { quadTourStarts } from "./quad-tour-plan";

const SAUNA_CHOICES: CiongoSaunaChoice[] = ["suomiska", "malkine"];

/** The live page data (quads page), or the data /rezervacija passes in. */
function useCiongoData(own?: ReservationData): ReservationData {
  const live = useOptionalLiveData();
  const data = own ?? live;
  if (!data) throw new Error("CIONGO packages need LiveActivityProvider or a `data` prop.");
  return data;
}

/** The CIONGO packages' price sources from the page data: the two saunas. */
export function useCiongoSources(own?: ReservationData): CiongoPriceSources {
  const data = useCiongoData(own);
  return useMemo(() => {
    const rates = (choice: CiongoSaunaChoice) => data.sauna.saunas.find(({ id, active }) => id === CIONGO_SAUNA_IDS[choice] && active)?.rates;
    const suomiska = rates("suomiska");
    const malkine = rates("malkine");
    return {
      saunas: { ...(suomiska ? { suomiska } : {}), ...(malkine ? { malkine } : {}) },
    };
  }, [data]);
}

/**
 * The booking panel of the quads page (the only way to book there since 2026-11-27; tours alone stay on /rezervacija): a CIONGO package, the sauna (Finnish or wood-fired with a sauna master), the group size,
 * optional cabins and a date, priced live and sent to the team as an inquiry (ADR-0142). Nothing is held until staff confirm.
 */
export function CiongoPackageBooking({ data: own, summaryTarget }: {
  data?: ReservationData;
  /** Where the price and request go when they sit apart from the choices (/rezervacija's right panel); null until it mounts. */
  summaryTarget?: HTMLElement | null;
} = {}) {
  const data = useCiongoData(own);
  const sources = useCiongoSources(own);
  const { packageId, setPackageId } = useCiongoPackage();
  const pkg = ciongoPackage(packageId);
  // The chosen package stands alone until "Keisti" opens the whole list again (owner, ADR-0175).
  const [changing, setChanging] = useState(false);
  const folded = Boolean(pkg) && !changing;
  const choosePackage = (id: string) => {
    setPackageId(id);
    setChanging(false);
  };
  const route = CIONGO_QUADS;
  const peopleRange = ciongoPeopleRange(route, pkg);
  // Each package starts at the smallest group, so 5 quads are chosen at once (owner); a count the visitor sets holds for that package.
  const [peopleChoice, setPeopleChoice] = useState<{ packageId: string; value: number } | null>(null);
  const people = Math.min(peopleRange.max, Math.max(peopleRange.min,
    pkg && peopleChoice?.packageId === pkg.id ? peopleChoice.value : peopleRange.min));
  const setPeople = (value: number) => { if (pkg) setPeopleChoice({ packageId: pkg.id, value }); };
  // Quads are on until the visitor switches them off.
  const [quadsOn, setQuadsOn] = useState(true);
  // Null until the visitor sets the quads: then two riders on each (owner), as far as the cap allows.
  const [quadChoice, setQuadChoice] = useState<number | null>(null);
  const quadRange = ciongoQuadRange(people, route, pkg);
  const quads = Math.min(quadRange.max, Math.max(quadRange.min, quadChoice ?? ciongoDefaultQuads(people, route, pkg)));
  // Big events (`maxGuests`): runs follow the guest count until the visitor sets them; one run otherwise.
  const [runsChoice, setRunsChoice] = useState<number | null>(null);
  const runs = pkg?.maxGuests ? Math.min(CIONGO_MAX_RUNS, Math.max(1, runsChoice ?? ciongoDefaultRuns(people, route))) : 1;
  // Each package starts on its own sauna (Mergvakaris: wood-fired with a sauna master); a pick holds for that package.
  const [saunaChoice, setSaunaChoice] = useState<{ packageId: string; value: CiongoSaunaChoice } | null>(null);
  const sauna = pkg && saunaChoice?.packageId === pkg.id ? saunaChoice.value : pkg?.sauna ?? "suomiska";
  const setSauna = (value: CiongoSaunaChoice) => { if (pkg) setSaunaChoice({ packageId: pkg.id, value }); };
  const [masterChoice, setMasterChoice] = useState(false);
  const [overnight, setOvernight] = useState(false);
  // Optional items ("Individualus paketas"): what the visitor added, by `ciongoItemKey`.
  const [extras, setExtras] = useState<string[]>([]);
  const optionalItems = pkg ? ciongoOptionalItems(pkg) : [];
  const chosenExtras = extras.filter((key) => optionalItems.some((item) => item.key === key));
  const saunaOptional = optionalItems.some(({ key }) => key === CIONGO_SAUNA_KEY);
  const hasSauna = Boolean(pkg?.items.some(({ kind }) => kind === "sauna")) && (!saunaOptional || chosenExtras.includes(CIONGO_SAUNA_KEY));
  const toggleExtra = (key: string, on: boolean) => setExtras((current) => on ? [...new Set([...current, key])] : current.filter((k) => k !== key));
  const [date, setDate] = useState<Date | null>(null);
  // Requests start two days out (CIONGO brings the quads to the park) and run to QUAD_TOUR_BOOK_UNTIL.
  const days = useMemo(() => {
    const first = quadTourFirstDay(data.quads.today);
    const last = quadTourLastDay(dateKey(nextDays(first, RESERVATION_DAYS).at(-1) ?? new Date()));
    return nextDays(first, Math.round((Date.parse(last) - Date.parse(first)) / 86_400_000) + 1);
  }, [data.quads.today]);
  const day = date ? dateKey(date) : null;
  const saunaOffered = SAUNA_CHOICES.filter((choice) => sources.saunas[choice]);
  const chosenSauna = saunaOffered.includes(sauna) ? sauna : saunaOffered[0] ?? "suomiska";
  // Not everyone who rides goes to the sauna: its own count, the whole group (up to what the sauna holds) until set.
  const [saunaPeopleChoice, setSaunaPeopleChoice] = useState<{ packageId: string; value: number } | null>(null);
  const saunaRange = ciongoSaunaPeopleRange(people, sources.saunas[chosenSauna]);
  const saunaPeople = Math.min(saunaRange.max, Math.max(saunaRange.min,
    pkg && saunaPeopleChoice?.packageId === pkg.id ? saunaPeopleChoice.value : saunaRange.max));
  const setSaunaPeople = (value: number) => { if (pkg) setSaunaPeopleChoice({ packageId: pkg.id, value }); };
  const saunaFull = saunaRange.max < people;
  const withCabins = pkg?.overnight === "included" || (pkg?.overnight === "optional" && overnight);
  // Not everyone stays the night: its own count, the whole group until set.
  const [sleepersChoice, setSleepersChoice] = useState<{ packageId: string; value: number } | null>(null);
  const sleepers = Math.min(people, Math.max(1, pkg && sleepersChoice?.packageId === pkg.id ? sleepersChoice.value : people));
  const setSleepers = (value: number) => { if (pkg) setSleepersChoice({ packageId: pkg.id, value }); };
  const withMaster = hasSauna && ciongoWithMaster(chosenSauna, masterChoice);
  const estimate = pkg ? ciongoEstimate(pkg, { people, noQuads: !quadsOn, quads, runs, sauna: chosenSauna, master: withMaster, saunaPeople, overnight, overnightPeople: sleepers, day, extras: chosenExtras }, sources) : null;
  const loaded = useMemo(() => new Set(days.map(dateKey)), [days]);

  // Laisva / Pilna like the other booking forms: enough quads free for the whole group (and its guides) at some start.
  // Days past the loaded availability window get no mark; the team confirms those.
  function dayDetails(candidate: Date) {
    const key = dateKey(candidate);
    if (!quadsOn || !loaded.has(key)) return undefined;
    const available = quadTourStarts(data.quads, key, route).some(({ free }) => quadTourMaxUnits(route, free) >= quads);
    return bookingDayAvailability(available, false);
  }

  // The price, the lines and the request: under the choices on the quads page, or in /rezervacija's right-hand panel (portal).
  const sideSummary = summaryTarget !== undefined;
  const hint = <p className="text-xs text-copy">{pkg ? "Pasirink bent vieną dalį: keturračius, pirtį ar kitą." : "Pasirink tipą: kainą skaičiuosime pagal asmenų skaičių, pirtį ir datą."}</p>;
  const summary = pkg && estimate && estimate.lines.length > 0 ? (
    <div className={sideSummary ? "space-y-3" : "space-y-3 border-t border-line pt-4"}>
      <BookingSummaryLines kicker={pkg.title} lines={estimate.lines.map((line) => ({ id: line.id, title: line.title, detail: line.detail, amount: formatMoney(line.amount) }))} />
      <div className="mt-4 border-t border-line pt-4">
        <BookingPrice
          amount={formatMoney(estimate.total)}
          note={`${formatMoney(estimate.perPerson)} vienam asmeniui. Preliminari kaina: maisto meniu ir laiką suderinsime.`}
        />
      </div>
      <QuoteRequestForm
        kicker="CIONGO paketas"
        idPrefix="ciongo"
        messageLines={() => [
          `Paketas · ${pkg.title}`,
          quadsOn ? `Keturračiai · ${runs > 1 ? `${runs} reisai × ` : ""}${quads} (${people} asm.)` : `Be keturračių (${people} asm.)`,
          hasSauna ? `Pirtis · ${CIONGO_SAUNA_LABEL[chosenSauna].title} (${saunaPeople} asm.)` : "Be pirties",
          withMaster ? "Su pirtininku" : "",
          ...optionalItems.filter(({ key }) => key !== CIONGO_SAUNA_KEY && chosenExtras.includes(key)).map(({ title }) => `Papildomai · ${title}`),
          withCabins ? `Su nakvyne nameliuose · ${sleepers} asm.${pkg.nights > 1 ? ` · ${pkg.nights} naktys` : ""}` : "",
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
            master: withMaster,
            people,
            saunaPeople: hasSauna ? saunaPeople : 0,
            quads: quadsOn ? quads : 0,
            runs: quadsOn ? runs : 0,
            overnight: withCabins,
            nights: withCabins ? pkg.nights : 0,
            overnightPeople: withCabins ? sleepers : 0,
            extras: chosenExtras,
            lines: estimate.lines,
            // Staff can book the sauna straight from the request (`inquirySaunas` in the admin).
            saunas: hasSauna ? { [CIONGO_SAUNA_IDS[chosenSauna]]: { hours: CIONGO_SAUNA_HOURS, startHour: pkg.saunaStart } } : {},
          },
        })}
      />
    </div>
  ) : null;

  return (
    <div className="space-y-5">
      <ChoiceStep
        id="ciongo-step-type"
        legend={<><SquaresFourIcon size={18} aria-hidden /> Tipas</>}
        gridClassName={folded ? "grid grid-cols-1 gap-2" : "grid grid-cols-1 gap-2 @xs:grid-cols-2"}
        items={ciongoPackagesByPrice(sources).filter((option) => !folded || option.id === pkg?.id).map((option) => {
          const active = option.id === pkg?.id;
          const from = ciongoFromPrice(option, sources).min;
          const size = ciongoPeopleRange(CIONGO_QUADS, option);
          return {
            key: option.id,
            node: (
              <>
                <FilterChip active={active} onClick={() => choosePackage(option.id)} className={`h-full w-full ${BOOKING_CHOICE_CLASS} justify-start`}>
                  {/* Title and summary sit at the top, the price at the bottom, so prices line up across a row. Only the
                      title leaves room for the info button beside it; summary and price use the full width. */}
                  <span className="pr-8 font-bold">{option.title}</span>
                  <span className={`text-xs leading-snug ${active ? "text-dust/80" : "text-copy"}`}>{option.tileSummary}</span>
                  {/* The allowed group, then the lowest possible price, both bold (owner). */}
                  <span className={`mt-auto pt-1 text-xs font-bold ${active ? "text-dust" : ""}`}>Grupei nuo {size.min} iki {size.max} asm.</span>
                  <span className={`text-xs font-bold ${active ? "text-dust" : ""}`}>Kaina nuo {formatMoney({ min: from, max: from })}</span>
                </FilterChip>
                <CiongoPackageDialog pkg={option} sources={sources} onChoose={() => choosePackage(option.id)} className={`absolute -top-1 right-0 ${active ? "text-dust" : "text-ink"}`} />
              </>
            ),
          };
        })}
        action={folded ? (
          <button type="button" onClick={() => setChanging(true)} className="inline-flex min-h-11 min-w-11 items-center justify-end text-xs font-bold underline underline-offset-4 hover:text-rust">
            Keisti
          </button>
        ) : null}
      />

      {pkg && estimate ? (
        <>
          <div className="space-y-2">
            <CompactStepper label="Asmenų" value={people} min={peopleRange.min} max={peopleRange.max} onChange={setPeople} editable />
            <p className="text-xs text-copy">Visa grupė, nuo {peopleRange.min} iki {peopleRange.max} asmenų.</p>
          </div>

          <div className="space-y-2">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <label htmlFor="ciongo-quads" className="flex items-center gap-2 text-sm font-bold"><JeepIcon size={18} aria-hidden /> Keturračiai</label>
              <Switch size="lg" id="ciongo-quads" checked={quadsOn} onCheckedChange={setQuadsOn} />
            </div>
            {quadsOn ? (
              <>
                <div className="flex flex-wrap gap-x-6 gap-y-3">
                  <CompactStepper label="Keturračių" value={quads} min={quadRange.min} max={quadRange.max} onChange={setQuadChoice} editable />
                  {pkg.maxGuests ? <CompactStepper label="Reisų" value={runs} min={1} max={CIONGO_MAX_RUNS} onChange={setRunsChoice} /> : null}
                </div>
                <p className="text-xs text-copy">
                  Keturratyje važiuoja 1 arba {CIONGO_RIDERS_PER_QUAD} asmenys, kaina skaičiuojama už keturratį. Mažiausiai {route.minUnits} keturračiai, nuo {route.groupFrom} taikoma grupės kaina.
                  {pkg.maxGuests ? ` Vienu metu keturračiais važiuoja iki ${route.maxUnits * CIONGO_RIDERS_PER_QUAD} asmenų (po du ant keturračio); didesnei grupei suplanuosime iki ${CIONGO_MAX_RUNS} reisų, kiekvienas reisas skaičiuojamas atskirai, laiką suderinsime kartu.` : ""}
                </p>
              </>
            ) : <p className="text-xs text-copy">Be keturračių: kaina skaičiuojama tik už likusius pasirinkimus.</p>}
          </div>

          <ChoiceStep
            legend={<><FireIcon size={18} aria-hidden /> Pirtis · {CIONGO_SAUNA_HOURS} val.</>}
            gridClassName="grid grid-cols-1 gap-2 @xs:grid-cols-2"
            items={[
              ...saunaOffered.map((choice) => {
                const active = hasSauna && choice === chosenSauna;
                const range = ciongoSaunaPeopleRange(people, sources.saunas[choice]);
                const price = ciongoSaunaPrice(choice, Math.min(range.max, saunaPeople), sources, day, pkg.weekend);
                return {
                  key: choice,
                  node: (
                    <FilterChip active={active} onClick={() => { setSauna(choice); if (saunaOptional) toggleExtra(CIONGO_SAUNA_KEY, true); }} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                      <span className="font-bold">{choice === "suomiska" ? "Panoraminė elektrinė pirtis" : "Lietuviška malkinė pirtis"}</span>
                      <span className={`text-xs ${active ? "text-dust/80" : "text-copy"}`}>{price ? formatMoney(price) : ""}{day ? "" : pkg.weekend ? " · savaitgalį" : " · I-IV / V-VII"}</span>
                    </FilterChip>
                  ),
                };
              }),
              ...(saunaOptional ? [{
                key: "be-pirties",
                node: (
                  <FilterChip active={!hasSauna} onClick={() => toggleExtra(CIONGO_SAUNA_KEY, false)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                    <span className="font-bold">Be pirties</span>
                    <span className={`text-xs ${hasSauna ? "text-copy" : "text-dust/80"}`}>Tik keturračiai ir kiti pasirinkimai</span>
                  </FilterChip>
                ),
              }] : []),
            ]}
          >
            {hasSauna ? (
              <div className="mt-3 space-y-2">
                <CompactStepper label="Pirtyje asmenų" value={saunaPeople} min={saunaRange.min} max={saunaRange.max} onChange={setSaunaPeople} editable />
                <p className="text-xs text-copy">
                  Ne visi, kas važiuoja keturračiais, turi eiti į pirtį: kaina skaičiuojama pagal asmenis pirtyje.
                  {saunaFull ? ` Pirtyje telpa iki ${saunaRange.max} asmenų.` : ""}
                </p>
              </div>
            ) : null}
          </ChoiceStep>

          {hasSauna ? (
            <ChoiceStep
              legend={<><UsersIcon size={18} aria-hidden /> Pirtininkas</>}
              gridClassName={chosenSauna === "malkine" ? "grid grid-cols-1 gap-2" : "grid grid-cols-2 gap-2"}
              items={[
                ...(chosenSauna === "malkine" ? [] : [{
                  key: "be-pirtininko",
                  node: (
                    <FilterChip active={!withMaster} onClick={() => setMasterChoice(false)} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                      <span className="font-bold">Be pirtininko</span>
                      <span className={`text-xs ${withMaster ? "text-copy" : "text-dust/80"}`}>0 €</span>
                    </FilterChip>
                  ),
                }]),
                {
                  key: "su-pirtininku",
                  node: (
                    // Locked for the wood-fired sauna: pressing it changes nothing there.
                    <FilterChip active={withMaster} onClick={() => { if (chosenSauna !== "malkine") setMasterChoice(true); }} className={`h-full w-full ${BOOKING_CHOICE_CLASS}`}>
                      <span className="font-bold">Su pirtininku</span>
                      <span className={`text-xs ${withMaster ? "text-dust/80" : "text-copy"}`}>+{CIONGO_MASTER_PRICE} €</span>
                    </FilterChip>
                  ),
                },
              ]}
            >
              {chosenSauna === "malkine" ? <p className="mt-2 text-xs text-copy">Malkinė pirtis galima tik su pirtininku.</p> : null}
            </ChoiceStep>
          ) : null}

          {optionalItems.filter(({ key }) => key !== CIONGO_SAUNA_KEY).map((item) => (
            <div key={item.key} className="space-y-1">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <label htmlFor={`ciongo-extra-${item.key}`} className="flex items-center gap-2 text-sm font-bold"><ForkKnifeIcon size={18} aria-hidden /> {item.title}</label>
                <Switch size="lg" id={`ciongo-extra-${item.key}`} checked={chosenExtras.includes(item.key)} onCheckedChange={(on) => toggleExtra(item.key, on)} />
              </div>
              <p className="text-xs text-copy">{item.note} {item.priceLabel}.</p>
            </div>
          ))}

          {pkg.overnight !== "none" ? (
            <div className="space-y-2">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <label htmlFor="ciongo-overnight" className="flex items-center gap-2 text-sm font-bold"><BedIcon size={18} aria-hidden /> Nakvynė{pkg.overnight === "included" ? " (įskaičiuota)" : ""}</label>
                {pkg.overnight === "optional" ? <Switch size="lg" id="ciongo-overnight" checked={overnight} onCheckedChange={setOvernight} /> : null}
              </div>
              {withCabins ? <CompactStepper label="Nakvos asmenų" value={sleepers} min={1} max={people} onChange={setSleepers} editable /> : null}
              <p className="text-xs text-copy">
                Nameliuose, {CIONGO_OVERNIGHT_PER_PERSON.min}-{CIONGO_OVERNIGHT_PER_PERSON.max} € asmeniui{pkg.nights > 1 ? ` už naktį, ${pkg.nights} naktys` : ""}.
                {withCabins ? " Nebūtinai nakvoja visi: kaina skaičiuojama pagal nakvojančius." : ""}
              </p>
            </div>
          ) : null}

          <div className="space-y-2">
            <BookingDatePicker wide={false} calendarOnly disabled={false} days={days} selected={date} dayDetails={dayDetails} onSelect={setDate} />
            <p className="text-xs text-copy">Užklausą pateik bent prieš {QUAD_TOUR_LEAD_DAYS} dienas, kad spėtume susiruošti.</p>
          </div>

          {sideSummary ? null : summary ?? hint}
        </>
      ) : sideSummary ? null : hint}
      {sideSummary && summaryTarget ? createPortal(summary ?? hint, summaryTarget) : null}
    </div>
  );
}
