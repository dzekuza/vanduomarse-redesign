import { UNVERIFIED } from "@/lib/phone-verification";

/** Visitor messages for the errors the public request functions raise. */

export const fail = (message: string, code?: string): { error: { message: string; code?: string } } => ({ error: { message, code } });

export interface DbError {
  code?: string;
  hint?: string | null;
}

export const BY_HINT: Record<string, string> = {
  sauna_unavailable: "Ši pirtis šiuo metu nerezervuojama. Atnaujinkite puslapį.",
  sauna_closed: "Pasirinktas laikas už darbo valandų.",
  sauna_duration: "Tokios trukmės šią dieną pasirinkti negalima. Atnaujinkite puslapį.",
  master_unavailable: "Šis pirtininkas šiuo metu nepasiekiamas. Atnaujinkite puslapį.",
  sauna_party: "Netinkamas žmonių skaičius.",
  sauna_past: "Pasirinkta data jau praėjo arba yra per toli.",
  sauna_blocked: "Šis laikas pirtyje uždarytas. Pasirinkite kitą.",
  sauna_booked: "Šis laikas jau užimtas. Pasirinkite kitą.",
  sauna_other: "Šis laikas jau užimtas. Pasirinkite kitą.",
  sauna_session: "Šiuo laiku vyksta pirties seansas. Pasirinkite kitą laiką.",
  session_overlap: "Tuo metu vyksta pirties seansas (ir valandą po jo pirtis ruošiama). Pasirinkite vėlesnį laiką.",
  extra_unavailable: "Pasirinkto priedo šiuo metu nėra. Atnaujinkite puslapį.",
  coupon_invalid: "Kuponas negalioja šiai paslaugai.",
  discount_invalid: "Nuolaidos kodas negalioja šiai paslaugai arba datai.",
  discount_used_up: "Šis nuolaidos kodas jau išnaudotas.",
  stay_unavailable: "Šio nakvynės tipo šiuo metu nėra. Atnaujinkite puslapį.",
  stay_guests: "Per daug svečių pasirinktam nakvynės tipui.",
  stay_units: "Netinkamas namelių arba kemperių vietų skaičius.",
  stay_nights: "Netinkamas naktų skaičius.",
  stay_pet: "Su augintiniu šio nakvynės tipo rezervuoti negalima. Atnaujinkite puslapį.",
  stay_past: "Pasirinkta data jau praėjo arba yra per toli.",
  stay_full: "Šioms naktims nepakanka laisvų vietų. Pakeiskite pasirinkimą arba datą.",
  stay_closed: "Šias naktis rezervuoti internetu dar negalima. Pasirinkite ankstesnes datas arba skambinkite.",
  event_unavailable: "Šis renginys nebeprieinamas. Atnaujinkite puslapį.",
  program_unavailable: "Ši programa šiuo metu nerezervuojama. Atnaujinkite puslapį.",
  event_people: "Netinkamas žmonių skaičius.",
  event_full: "Renginyje nebeliko tiek vietų.",
  inquiry_guests: "Netinkamas asmenų skaičius.",
  inquiry_input: "Per daug duomenų užklausoje.",
  contact_invalid: "Nurodykite teisingą el. paštą arba telefoną (bent 8 skaitmenys).",
  too_many_pending: "Jau turite kelias nepatvirtintas užklausas. Palaukite patvirtinimo arba skambinkite.",
  too_many_requests: "Šiuo metu priimame per daug užklausų. Bandykite vėliau arba skambinkite.",
  phone_unverified: UNVERIFIED.error.message,
};

export function dbFail(e: DbError, taken?: string) {
  const message = BY_HINT[e.hint ?? ""];
  if (message) return fail(message, e.hint ?? undefined);
  // The sauna overlap exclusion constraint has no hint.
  if (e.code === "23P01" && taken) return fail(taken, "taken");
  return fail("Nepavyko pateikti užklausos. Bandykite dar kartą.", "db");
}
