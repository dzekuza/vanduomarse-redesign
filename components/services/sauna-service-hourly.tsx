"use client";

import { ClockIcon, UsersIcon } from "@phosphor-icons/react";
import { ChoiceStep } from "@/components/booking/choice-step";
import { CompactStepper } from "@/components/booking/stepper";
import { FilterChip } from "@/components/events/filter-chip";
import { allLengths, hoursLabel, pricesFor, priceTables, type Sauna } from "@/lib/sauna";
import { PersonPhoto } from "@/components/person-photo";
import { SaunaHost } from "@/components/sauna-host";
import type { SaunaMaster } from "@/lib/sauna-masters";

const TILE = "min-h-14 min-w-0 flex-col justify-center gap-1 px-1 py-2 text-center leading-tight";
/** A column per length (up to four), so the lengths always fill the panel's width. Full class names, so Tailwind sees them. */
const LENGTH_COLUMNS = ["grid-cols-1", "grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-4"] as const;

interface SaunaServiceHourlyProps {
  sauna: Sauna;
  masters: readonly SaunaMaster[];
  /** Chosen day (yyyy-mm-dd), or null before a date is picked: every length is shown, prices for both day types. */
  day: string | null;
  /** The length the guest asked for; the one shown as chosen is the nearest offered. */
  hours: number;
  onHours: (hours: number) => void;
  masterId: string | null;
  onMaster: (id: string | null) => void;
  disabled?: boolean;
}

/** The sum and "€" never part (a no-break space), so a narrow tile wraps before the sum, not before the sign. */
const euro = (n: number) => `${String(n).replace(".", ",")} €`;

/** Length and pirtininkas of a private booking, asked before the date (the price follows the day). */
export function SaunaServiceHourly({ sauna, masters, day, hours, onHours, masterId, onMaster, disabled }: SaunaServiceHourlyProps) {
  const { rates } = sauna;
  const master = masters.find((m) => m.id === masterId) ?? null;
  const floor = master?.minHours ?? 0;
  const { weekdayPrices, weekendPrices } = rates;
  const lengths = allLengths(rates).filter((hours) => hours >= floor);
  /** A length's prices over the whole year: weekday, Fri-Sun and every season. */
  const yearPrices = (hours: number) => priceTables(rates).map((table) => table[hours]).filter((price) => price !== undefined);
  const dayPrices = day === null ? null : pricesFor(rates, day);
  const offered = (hours: number) => dayPrices === null || dayPrices[hours] !== undefined;
  const availableLengths = lengths.filter(offered);
  const chosen = availableLengths.find((length) => length >= hours) ?? availableLengths.at(-1);
  const basePrice = chosen === undefined ? undefined : dayPrices?.[chosen];
  const weekday = chosen === undefined ? undefined : weekdayPrices[chosen];
  const weekend = chosen === undefined ? undefined : weekendPrices[chosen];

  return (
    <div className="space-y-5">
      <ChoiceStep
        disabled={disabled}
        legend={<><ClockIcon size={18} aria-hidden /> Trukmė</>}
        gridClassName={`grid gap-2 ${LENGTH_COLUMNS[Math.min(lengths.length, LENGTH_COLUMNS.length - 1)]}`}
        items={lengths.map((hours) => {
          const tariffs = yearPrices(hours);
          const lowest = Math.min(...tariffs);
          const price = dayPrices === null ? lowest : dayPrices[hours];
          const from = dayPrices === null && tariffs.some((tariff) => tariff !== lowest);
          return {
            key: String(hours),
            node: (
              <FilterChip active={hours === chosen} disabled={!offered(hours)} onClick={() => onHours(hours)} className={`w-full ${TILE}`}>
                <span className="font-bold">{hoursLabel(hours)}</span>
                <span className={hours === chosen ? "text-dust/80" : "text-copy"}>
                  {price === undefined ? "-" : `${from ? "nuo " : ""}${euro(price)}`}
                </span>
              </FilterChip>
            ),
          };
        })}
      >
        {/* Before a date the tiles show "nuo" prices, so the weekday / weekend split is spelled out; after it the tile says it all. */}
        {chosen !== undefined && basePrice === undefined ? (
          <p className="mt-2 text-sm text-copy">
            {weekday === undefined && weekend === undefined ? (
              "Ši trukmė siūloma tik sezono metu, tikslią kainą matysi pasirinkęs datą."
            ) : (
              <>
                Bazinė kaina{" "}
                <strong className="text-ink">{weekday === undefined ? "-" : euro(weekday)}</strong> I-IV ·{" "}
                <strong className="text-ink">{weekend === undefined ? "-" : euro(weekend)}</strong> V-VII
                {yearPrices(chosen).some((price) => price !== weekday && price !== weekend) ? ". Sezono metu kaina kitokia, tikslią matysi pasirinkęs datą." : null}
              </>
            )}
          </p>
        ) : null}
      </ChoiceStep>

      {masters.length > 0 ? (
        <ChoiceStep
          disabled={disabled}
          legend={<><UsersIcon size={18} aria-hidden /> Pirtininkas</>}
          gridClassName="grid grid-cols-2 gap-2"
          items={[
            {
              key: "be-pirtininko",
              node: (
                <FilterChip active={masterId === null} onClick={() => onMaster(null)} className="min-h-14 w-full min-w-0 flex-col items-start justify-center gap-1 px-3 py-2 text-left">
                  <span className="font-bold">Be pirtininko</span>
                  <span className={masterId === null ? "text-dust/80" : "text-copy"}>0 €</span>
                </FilterChip>
              ),
            },
            ...masters.map((m) => ({
              key: m.id,
              node: (
                <FilterChip active={masterId === m.id} onClick={() => onMaster(m.id)} className="min-h-14 w-full min-w-0 justify-start gap-2 px-3 py-2 text-left">
                  {m.photoUrl ? <PersonPhoto url={m.photoUrl} /> : null}
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-bold">{masters.length === 1 && !m.photoUrl ? "Su pirtininku" : m.name}</span>
                    <span className={masterId === m.id ? "text-dust/80" : "text-copy"}>+{euro(m.price)}</span>
                  </span>
                </FilterChip>
              ),
            })),
          ]}
        >
          {master ? (
            <div className="mt-3 space-y-2">
              {master.description || master.photoUrl ? <SaunaHost name={master.name} photoUrl={master.photoUrl} bio={master.description} /> : null}
              <p className="text-xs text-copy">Su pirtininku pirtis rezervuojama bent {master.minHours} val.</p>
            </div>
          ) : null}
        </ChoiceStep>
      ) : null}

    </div>
  );
}

interface SaunaServicePeopleProps {
  sauna: Sauna;
  people: number;
  onPeople: (people: number) => void;
  disabled?: boolean;
}

/** Group size, open before and after a start is chosen: the same "Žmonių" stepper as every booking panel, with the included-guests note. */
export function SaunaServicePeople({ sauna, people, onPeople, disabled }: SaunaServicePeopleProps) {
  const { rates } = sauna;
  const surcharge = Math.max(0, people - rates.includedGuests) * rates.extraGuestFee;
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="sr-only">Žmonių skaičius</legend>
      <CompactStepper label="Žmonių" value={people} min={1} max={rates.maxParty} onChange={onPeople} editable />
      <p className="text-xs text-copy">
        Į kainą įskaičiuota iki {rates.includedGuests} žm., kiekvienas papildomas +{euro(rates.extraGuestFee)}. Telpa iki {rates.maxParty} žm.
        {surcharge > 0 ? ` Tavo grupei: +${euro(surcharge)}.` : ""}
      </p>
    </fieldset>
  );
}
