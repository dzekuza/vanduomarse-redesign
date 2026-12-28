import { MAIN_CONTACT } from "@/lib/contacts";

export interface LegalSectionCopy {
  title: string;
  paragraphs: string[];
}

export const PRIVACY_INTRO =
  "Šioje politikoje paaiškiname, kokius asmens duomenis renkame, kai naudojiesi vanduomarse.lt, kam juos naudojame ir kokias teises turi.";

export const PRIVACY_SECTIONS: LegalSectionCopy[] = [
  {
    title: "Kas tvarko tavo duomenis",
    paragraphs: [
      `Duomenų valdytojas yra Vanduo Marse, UAB, Sausinės g. 20, Žemaitkiemio km., Kauno r. Klausimus dėl duomenų rašyk ${MAIN_CONTACT.email}.`,
    ],
  },
  {
    title: "Kokius duomenis renkame",
    paragraphs: [
      "Rezervacijos, užklausos ir kuponų užsakymo metu: vardas, el. pašto adresas, telefono numeris, pasirinkta paslauga, data, laikas ir žmonių skaičius.",
      "Paskyros metu: el. pašto adresas, telefono numeris (patvirtinamas SMS žinute) ir tavo rezervacijų istorija.",
      "Registracijos metu parke: vardas, kontaktai ir, jei pateiki, nuotrauka, reikalinga saugos instruktažui ir apyrankei.",
      "Bendruomenės įspūdžių sienoje: tavo įkelta nuotrauka, vardas ir aprašymas. Patvirtinti jie rodomi viešai; savo nuotrauką gali bet kada pašalinti pats.",
      "Techniniai duomenys: slapukai, reikalingi prisijungimui prie paskyros ir svetainės veikimui.",
    ],
  },
  {
    title: "Slapukai ir analitika",
    paragraphs: [
      "Būtinus slapukus (prisijungimas, svetainės veikimas) naudojame be sutikimo, nes be jų svetainė neveiktų.",
      "Jei atėjai per draugo pakvietimo nuorodą, 30 dienų saugome slapuką „mm_ref“ su pakvietimo kodu, kad draugas gautų taškus už tavo pirmą internetu apmokėtą pirkinį.",
      "Tik gavę tavo sutikimą įjungiame Google Analytics (lankomumo statistika), Meta Pixel (skelbimų Facebook ir Instagram veiksmingumas) ir Google Tag Manager (per jį įjungiamos Google žymos, kurios paiso tavo pasirinkimo: analitikos ir rinkodaros). Šie įrankiai nustato slapukus ir perduoda duomenis Google ir Meta, kurios gali juos tvarkyti už Europos Sąjungos ribų. Be sutikimo jie nekraunami.",
      "Jei sutinki su rinkodaros slapukais, apie svarbius veiksmus svetainėje (paslaugos peržiūrą, užklausą, apmokėjimo pradžią, registraciją ir apmokėtą užsakymą) Meta pranešame ir iš mūsų serverio (Meta Conversions API). Kartu perduodame IP adresą, naršyklės duomenis, Meta slapukų identifikatorius ir, jei juos žinome (taip pat tai, ką įvedi formoje pradėdamas mokėjimą), maišos funkcija (SHA-256) užkoduotus el. pašto adresą, telefono numerį, vardą, pavardę ir kliento numerį. Apmokėto užsakymo įvykį siunčiame, kai mokėjimą patvirtina Stripe, net jei jau uždarei svetainę; tam, jei sutikai su rinkodaros slapukais, IP adresą, naršyklės duomenis ir Meta slapukų identifikatorius išsaugome kartu su to mokėjimo sesija Stripe sistemoje. Tai padeda įvertinti skelbimų veiksmingumą. Be sutikimo šie duomenys Meta neperduodami ir nesaugomi.",
      "Pasirinkimą gali bet kada pakeisti ar atšaukti puslapio apačioje esančia nuoroda „Slapukų nustatymai“. Sutikimas galioja iki metų, tada paklausime iš naujo. Atšaukus sutikimą ištriname šių įrankių slapukus.",
    ],
  },
  {
    title: "Kam naudojame duomenis",
    paragraphs: [
      "Rezervacijoms ir užklausoms patvirtinti, apmokėjimams priimti, kuponams išsiųsti ir su tavimi susisiekti dėl užsakymo.",
      "Parko saugai ir tvarkai užtikrinti bei teisės aktų reikalavimams vykdyti. Atskiro sutikimo nereikalaujančius pranešimus apie užsakymą siunčiame remdamiesi sutarties vykdymu.",
    ],
  },
  {
    title: "Kam perduodame duomenis",
    paragraphs: [
      "Duomenis tvarko mūsų paslaugų teikėjai: duomenų bazės ir svetainės talpinimo, apmokėjimų, el. laiškų ir SMS žinučių paslaugų tiekėjai. Jie duomenis gauna tik tiek, kiek reikia paslaugai suteikti.",
      "Prisijungimo kodo formas nuo robotų saugo Cloudflare Turnstile: tikrindamas, ar kodo prašo žmogus, jis apdoroja IP adresą ir naršyklės duomenis.",
      "Duomenų neparduodame. Valstybės institucijoms duomenis pateikiame tik tada, kai to reikalauja įstatymai.",
    ],
  },
  {
    title: "Kiek laiko saugome",
    paragraphs: [
      "Duomenis saugome tiek, kiek reikia tikslui, kuriam juos surinkome, ir tiek, kiek reikalauja buhalterijos ir kiti teisės aktai. Paskyrą gali ištrinti paprašęs el. paštu.",
    ],
  },
  {
    title: "Tavo teisės",
    paragraphs: [
      "Turi teisę žinoti, kokius tavo duomenis tvarkome, juos pataisyti, ištrinti, apriboti tvarkymą, perkelti ir nesutikti su tvarkymu. Parašyk mums ir atsakysime per 30 dienų.",
      "Jei manai, kad tavo duomenys tvarkomi netinkamai, gali pateikti skundą Valstybinei duomenų apsaugos inspekcijai (vdai.lrv.lt).",
    ],
  },
];
