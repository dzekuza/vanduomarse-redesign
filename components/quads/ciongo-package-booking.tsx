"use client";

import { BedIcon, FireIcon, ForkKnifeIcon, HouseLineIcon, JeepIcon, SquaresFourIcon, UsersIcon } from "@phosphor-icons/react";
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
  CIONGO_VENUE_IDS,
  ciongoFoodItem,
  ciongoHasOwnVenue,
  ciongoVenue,
  type CiongoVenueId,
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
import { formatMoney, SPACES } from "@/lib/event-pricing";
import { QUAD_TOUR_LEAD_DAYS, quadTourFirstDay, quadTourLastDay, quadTourMaxUnits } from "@/lib/quads";
import { RESERVATION_DAYS, type ReservationData } from "@/lib/reservation";
import { dateKey, FULL_DAY_HOURS, hoursLabel, longDateLabel, nextDays } from "@/lib/sauna";
import { CiongoPackageDialog } from "./ciongo-package-dialog";
import { CiongoToggleBlock } from "./ciongo-toggle-block";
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
  // The chosen package stands alone; "Keisti" clears the choice and opens the whole list again (owner, ADR-0175).
  const folded = Boolean(pkg);
  const choosePackage = setPackageId;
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
  const [fullDayChoice, setFullDay] = useState(false);
  const [overnight, setOvernight] = useState(false);
  const [foodOn, setFoodOn] = useState(true);
  const [venueWanted, setVenueWanted] = useState(false);
  const [venueChoice, setVenueChoice] = useState<CiongoVenueId | null>(null);
  // Optional items ("Individualus paketas"): what the visitor added, by `ciongoItemKey`.
  const [extras, setExtras] = useState<string[]>([]);
  const optionalItems = pkg ? ciongoOptionalItems(pkg) : [];
  const chosenExtras = extras.filter((key) => optionalItems.some((item) => item.key === key));
  const saunaOptional = optionalItems.some(({ key }) => key === CIONGO_SAUNA_KEY);
  // An included sauna is on until switched off; an optional one is off until added.
  const [saunaOn, setSaunaOn] = useState(true);
  const offersSauna = Boolean(pkg?.items.some(({ kind }) => kind === "sauna"));
  const hasSauna = offersSauna && (saunaOptional ? chosenExtras.includes(CIONGO_SAUNA_KEY) : saunaOn);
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
  const foodItem = pkg ? ciongoFoodItem(pkg) : undefined;
  // An optional food item has its own switch among the extras; an included one can be switched off here.
  const includedFood = foodItem && "optional" in foodItem && foodItem.optional ? undefined : foodItem;
  const offersVenue = pkg ? !ciongoHasOwnVenue(pkg) : false;
  const venue = offersVenue && venueWanted && venueChoice && ciongoVenue(venueChoice, people, day, pkg?.weekend) ? venueChoice : null;
  // The full day is offered when the chosen sauna has a full-day price.
  const offersFullDay = Boolean(ciongoSaunaPrice(chosenSauna, saunaPeople, sources, day, pkg?.weekend, FULL_DAY_HOURS));
  const saunaHours = fullDayChoice && offersFullDay ? FULL_DAY_HOURS : CIONGO_SAUNA_HOURS;
  const saunaLength = hoursLabel(saunaHours).toLocaleLowerCase("lt-LT");
  const estimate = pkg ? ciongoEstimate(pkg, { people, saunaHours, noSauna: !hasSauna, noFood: !foodOn, venue, noQuads: !quadsOn, quads, runs, sauna: chosenSauna, master: withMaster, saunaPeople, overnight, overnightPeople: sleepers, day, extras: chosenExtras }, sources) : null;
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
          hasSauna ? `Pirtis · ${CIONGO_SAUNA_LABEL[chosenSauna].title}, ${saunaLength} (${saunaPeople} asm.)` : "Be pirties",
          withMaster ? "Su pirtininku" : "",
          includedFood && !foodOn ? "Be maisto (pasirūpins patys)" : "",
          venue ? `Erdvė · ${ciongoVenue(venue, people, day, pkg.weekend)?.space.label}` : "",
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
            food: Boolean(foodItem) && (includedFood ? foodOn : chosenExtras.length > 0),
            venue,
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
            saunas: hasSauna ? { [CIONGO_SAUNA_IDS[chosenSauna]]: { hours: saunaHours, startHour: saunaHours === FULL_DAY_HOURS ? sources.saunas[chosenSauna]?.openHour ?? pkg.saunaStart : pkg.saunaStart } } : {},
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
              // The chosen card holds the group size (owner): one dark block, the stepper under the card's own button (buttons cannot nest).
              <div className={active ? "h-full bg-ink text-dust" : "h-full"}>
                <FilterChip active={active} onClick={() => choosePackage(option.id)} className={`w-full ${active ? "" : "h-full"} ${BOOKING_CHOICE_CLASS} justify-start`}>
                  {/* Title and summary sit at the top, the price at the bottom, so prices line up across a row. Only the
                      title leaves room for the info button beside it; summary and price use the full width. */}
                  <span className="pr-8 font-bold">{option.title}</span>
                  <span className={`text-xs leading-snug ${active ? "text-dust/80" : "text-copy"}`}>{option.tileSummary}</span>
                  {/* The allowed group, then the lowest possible price, both bold (owner). */}
                  <span className={`mt-auto pt-1 text-xs font-bold ${active ? "text-dust" : ""}`}>Grupei nuo {size.min} iki {size.max} asm.</span>
                  <span className={`text-xs font-bold ${active ? "text-dust" : ""}`}>Kaina nuo {formatMoney({ min: from, max: from })}</span>
                </FilterChip>
                {active ? (
                  <div className="border-x border-b border-ink px-3 pt-1 pb-3">
                    <div className="border-t border-dust/20 pt-3">
                      <CompactStepper label="Asmenų" value={people} min={peopleRange.min} max={peopleRange.max} onChange={setPeople} editable />
                    </div>
                  </div>
                ) : null}
                <CiongoPackageDialog pkg={option} sources={sources} onChoose={() => choosePackage(option.id)} className={`absolute -top-1 right-0 ${active ? "text-dust" : "text-ink"}`} />
              </div>
            ),
          };
        })}
        action={folded ? (
          <button type="button" onClick={() => setPackageId(null)} className="inline-flex min-h-11 min-w-11 items-center justify-end text-xs font-bold underline underline-offset-4 hover:text-rust">
            Keisti
          </button>
        ) : null}
      />

      {pkg && estimate ? (
        <>
          {/* The parts of the package sit closer together than the panel's steps (owner). */}
          <div className="space-y-2">
          <CiongoToggleBlock id="ciongo-quads" icon={<JeepIcon size={18} aria-hidden />} title="Keturračiai" on={quadsOn} onChange={setQuadsOn}
            offNote="Be keturračių: kaina skaičiuojama tik už likusius pasirinkimus.">
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <CompactStepper label="Keturračių" value={quads} min={quadRange.min} max={quadRange.max} onChange={setQuadChoice} editable />
              {pkg.maxGuests ? <CompactStepper label="Reisų" value={runs} min={1} max={CIONGO_MAX_RUNS} onChange={setRunsChoice} /> : null}
            </div>
            <p className="text-xs leading-relaxed text-dust/80">
              Keturratyje važiuoja 1 arba {CIONGO_RIDERS_PER_QUAD} asmenys, kaina skaičiuojama už keturratį. Mažiausiai {route.minUnits} keturračiai, nuo {route.groupFrom} taikoma grupės kaina.
              {pkg.maxGuests ? ` Vienu metu keturračiais važiuoja iki ${route.maxUnits * CIONGO_RIDERS_PER_QUAD} asmenų (po du ant keturračio); didesnei grupei suplanuosime iki ${CIONGO_MAX_RUNS} reisų, kiekvienas reisas skaičiuojamas atskirai, laiką suderinsime kartu.` : ""}
            </p>
          </CiongoToggleBlock>

          {offersSauna ? (
            <CiongoToggleBlock id="ciongo-sauna" icon={<FireIcon size={18} aria-hidden />} title="Pirtis" on={hasSauna}
              onChange={(on) => saunaOptional ? toggleExtra(CIONGO_SAUNA_KEY, on) : setSaunaOn(on)}
              offNote="Be pirties: kaina skaičiuojama tik už likusius pasirinkimus.">
                  {offersFullDay ? (
                    <div role="group" aria-label="Pirties trukmė" className="grid grid-cols-2 border border-dust/30">
                      {[CIONGO_SAUNA_HOURS, FULL_DAY_HOURS].map((hours) => (
                        <button key={hours} type="button" aria-pressed={saunaHours === hours} onClick={() => setFullDay(hours === FULL_DAY_HOURS)}
                          className={`min-h-11 px-3 text-xs font-bold transition-colors duration-150 ease-out-strong ${saunaHours === hours ? "bg-dust text-ink" : "hover:text-rust"}`}>
                          {hoursLabel(hours)}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <div role="group" aria-label="Pirtis" className="grid grid-cols-1 gap-2">
                    {saunaOffered.map((choice) => {
                      const active = choice === chosenSauna;
                      const range = ciongoSaunaPeopleRange(people, sources.saunas[choice]);
                      const price = ciongoSaunaPrice(choice, Math.min(range.max, saunaPeople), sources, day, pkg.weekend, saunaHours);
                      return (
                        <FilterChip key={choice} active={active} onClick={() => setSauna(choice)}
                          className={`w-full ${BOOKING_CHOICE_CLASS} ${active ? "border-dust bg-dust text-ink" : "border-dust/30 enabled:hover:border-dust"}`}>
                          <span className="font-bold">{choice === "suomiska" ? "Panoraminė elektrinė pirtis" : "Lietuviška malkinė pirtis"}</span>
                          <span className={`text-xs ${active ? "text-copy" : "text-dust/80"}`}>{price ? formatMoney(price) : ""}{day ? "" : pkg.weekend ? " · savaitgalį" : " · I-IV / V-VII"}</span>
                        </FilterChip>
                      );
                    })}
                  </div>
                  <div className="space-y-2">
                    <CompactStepper label="Pirtyje asmenų" value={saunaPeople} min={saunaRange.min} max={saunaRange.max} onChange={setSaunaPeople} editable />
                    <p className="text-xs leading-relaxed text-dust/80">
                      Ne visi, kas važiuoja keturračiais, turi eiti į pirtį: kaina skaičiuojama pagal asmenis pirtyje.
                      {saunaFull ? ` Pirtyje telpa iki ${saunaRange.max} asmenų.` : ""}
                    </p>
                    {saunaHours === FULL_DAY_HOURS ? <p className="text-xs font-bold">Pirtis visą dieną skirta tik jūsų grupei.</p> : null}
                  </div>
                  <div className="border-t border-dust/20 pt-2">
                    <div className="flex min-h-11 items-center justify-between gap-3">
                      <label htmlFor="ciongo-master" className="flex items-center gap-2 text-sm font-bold"><UsersIcon size={18} aria-hidden /> Pirtininkas</label>
                      {/* Locked on for the wood-fired sauna. */}
                      <Switch size="lg" id="ciongo-master" checked={withMaster} disabled={chosenSauna === "malkine"} onCheckedChange={setMasterChoice} className="data-checked:bg-rust data-unchecked:bg-dust/30" />
                    </div>
                    <p className="-mt-1 text-xs leading-relaxed text-dust/80">+{CIONGO_MASTER_PRICE} €.{chosenSauna === "malkine" ? " Malkinė pirtis galima tik su pirtininku." : ""}</p>
                  </div>
            </CiongoToggleBlock>
          ) : null}

          {optionalItems.filter(({ key }) => key !== CIONGO_SAUNA_KEY).map((item) => (
            <CiongoToggleBlock key={item.key} id={`ciongo-extra-${item.key}`} icon={<ForkKnifeIcon size={18} aria-hidden />} title={item.title}
              on={chosenExtras.includes(item.key)} onChange={(on) => toggleExtra(item.key, on)} offNote={`${item.note} ${item.priceLabel}.`}>
              <p className="text-xs leading-relaxed text-dust/80">{item.note} {item.priceLabel}.</p>
            </CiongoToggleBlock>
          ))}

          {includedFood ? (
            <CiongoToggleBlock id="ciongo-food" icon={<ForkKnifeIcon size={18} aria-hidden />} title="Maistas" on={foodOn} onChange={setFoodOn}
              offNote="Maistu pasirūpinsite patys.">
              <p className="text-xs leading-relaxed text-dust/80">{includedFood.title}. {includedFood.note}</p>
            </CiongoToggleBlock>
          ) : null}

          {offersVenue ? (
            <CiongoToggleBlock id="ciongo-venue" icon={<HouseLineIcon size={18} aria-hidden />} title="Papildoma erdvė" on={venueWanted} onChange={setVenueWanted}
              offNote={hasSauna ? "Ar reikia dar vienos erdvės be pirties erdvės? Pirties erdvė įskaičiuota su pirtimi." : "Ar reikia erdvės šventei?"}>
              <div role="group" aria-label="Erdvė" className="grid grid-cols-1 gap-2">
                {CIONGO_VENUE_IDS.map((id) => {
                  const offer = ciongoVenue(id, people, day, pkg.weekend);
                  const active = venue === id;
                  const price = !offer ? "Šiai grupei ar dienai negalima"
                    // Both costs up front: the rent, and the food-and-drinks bill the space expects.
                    : [offer.rent.max > 0 ? formatMoney(offer.rent) : "", offer.minSpend.max > 0 ? `min. sąskaita ${formatMoney(offer.minSpend)}` : ""].filter(Boolean).join(" · ");
                  return {
                    key: id,
                    node: (
                      <FilterChip active={active} disabled={!offer} onClick={() => setVenueChoice(id)} className={`h-full w-full ${BOOKING_CHOICE_CLASS} ${active ? "border-dust bg-dust text-ink" : "border-dust/30 enabled:hover:border-dust"}`}>
                        <span className="font-bold">{SPACES.find((space) => space.id === id)?.label}</span>
                        <span className={`text-xs ${active ? "text-copy" : "text-dust/80"}`}>{price}</span>
                      </FilterChip>
                    ),
                  };
                }).map(({ key, node }) => <div key={key}>{node}</div>)}
              </div>
            </CiongoToggleBlock>
          ) : null}

          {pkg.overnight !== "none" ? (
            <CiongoToggleBlock id="ciongo-overnight" icon={<BedIcon size={18} aria-hidden />} title={pkg.overnight === "included" ? "Nakvynė (įskaičiuota)" : "Nakvynė"}
              on={withCabins} onChange={pkg.overnight === "optional" ? setOvernight : undefined}
              offNote={`Nameliuose, ${CIONGO_OVERNIGHT_PER_PERSON.min}-${CIONGO_OVERNIGHT_PER_PERSON.max} € asmeniui${pkg.nights > 1 ? ` už naktį, ${pkg.nights} naktys` : ""}.`}>
              <CompactStepper label="Nakvos asmenų" value={sleepers} min={1} max={people} onChange={setSleepers} editable />
              <p className="text-xs leading-relaxed text-dust/80">
                Nameliuose, {CIONGO_OVERNIGHT_PER_PERSON.min}-{CIONGO_OVERNIGHT_PER_PERSON.max} € asmeniui{pkg.nights > 1 ? ` už naktį, ${pkg.nights} naktys` : ""}. Nebūtinai nakvoja visi: kaina skaičiuojama pagal nakvojančius.
              </p>
            </CiongoToggleBlock>
          ) : null}
          </div>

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
