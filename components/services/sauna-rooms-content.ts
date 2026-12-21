import {
  CakeIcon,
  CoffeeIcon,
  DropIcon,
  HandHeartIcon,
  LeafIcon,
  LightningIcon,
  ShowerIcon,
  SunHorizonIcon,
  ThermometerIcon,
  TreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ComponentType } from "react";
import { FlameIcon } from "@/components/flame-icon";
import type { ServicePhoto } from "@/components/landing/content";

/**
 * The two steam rooms of "Pirtys Marse" for the "Pirtys" section of /pirtis, from the owner's presentations
 * (2026-11-28). Keyed by `saunas.id`; name, capacity and prices stay in Supabase (`saunas`, `sauna_settings`).
 */
export interface SaunaRoomCopy {
  /** `saunas.id` (or the shared spaces' own key). */
  id: string;
  title: string;
  /** Short label above the title. */
  kicker: string;
  lead: string;
  highlights: { icon: ComponentType<{ size?: number; className?: string }>; label: string; value: string }[];
  suits: string[];
  /** Label of the button that scrolls to the booking panel. */
  bookLabel: string;
  photos: ServicePhoto[];
}

export const SAUNA_ROOMS: readonly SaunaRoomCopy[] = [
  {
    id: "pirtis-marse",
    title: "Lietuviška malkinė pirtis",
    kicker: "Lietuviška pirtis",
    lead: "Tradicinė lietuviška garinė pirtis prie Kauno, kūrenama malkomis: gyva ugnis, natūralus akmuo, vieno pjovimo medienos lentos ir sodrus garas kuria autentišką lietuviškos pirties atmosferą. Erdvi garinė, kurioje tradicijos ne tik saugomos, bet ir gyvai patiriamos.",
    highlights: [
      { icon: FlameIcon, label: "Krosnis „GROM 80“", value: "Galinga malkomis kūrenama ketaus krosnis su natūralaus akmens apdaila ir uždara akmenų kamera. Ją galima kūrenti visos programos metu, todėl lengvas, švelnus garas išlieka net per ilgas pirties keliones." },
      { icon: DropIcon, label: "Lietuviškos pirties mikroklimatas", value: "Maloni, nealinanti šiluma, didesnė drėgmė ir kokybiškas garas. Svarbiausia ne kuo aukštesnė temperatūra, o šilumos, drėgmės ir garo darna." },
      { icon: LeafIcon, label: "Plautai pirtininkams", value: "Erdvūs vieno lygio plautai, ant kurių vienu metu patogiai sugula didesnė grupė, ir gausiam vandens naudojimui pritaikyta garinė: vanojimui, masažams, kūno šveitimams, kaukėms ir prausynoms." },
      { icon: TreeIcon, label: "Natūrali mediena", value: "Vieno pjovimo medienos lentos su natūraliu raštu, akmuo ir santūrus kaimiškas interjeras primena senąsias lietuviškas pirtis." },
    ],
    suits: [
      "Privačiam šeimų ir bičiulių poilsiui",
      "Kolektyvų susibūrimams",
      "Profesionaliai vedamoms pirties programoms ir pirties kelionėms",
      "Individualioms ir grupinėms pirties procedūroms",
      "Lietuviškos pirties kultūros edukacijoms ir pirtininkų mokymams",
    ],
    bookLabel: "Rezervuoti lietuvišką malkinę pirtį",
    photos: [
      { src: "/landing/lietuviska-pirtis-01.webp", alt: "Lietuviška malkinė pirtis: akmens apdailos krosnis ir platūs plautai prie lango" },
      { src: "/landing/lietuviska-pirtis-02.webp", alt: "Lietuviška malkinė pirtis: apšviesti plautai, kibiras ir samtis" },
      { src: "/landing/lietuviska-pirtis-03.webp", alt: "Lietuviška malkinė pirtis: kampiniai plautai su šviesos juostomis" },
      { src: "/landing/lietuviska-pirtis-04.webp", alt: "Lietuviška malkinė pirtis: sudrėkę plautai, dubenys ir kibiras pirties programai" },
    ],
  },
  {
    id: "suomiska-sauna",
    title: "Panoraminė elektrinė pirtis",
    kicker: "Panoraminė pirtis",
    lead: "Moderni elektrinė pirtis su vaizdu į vandenį, vos 10 min. nuo Kauno centro. Panoraminis langas atveria vaizdą į vandenį ir gamtą, o natūrali mediena, subtilus apšvietimas ir erdvūs kelių lygių plautai kuria jaukią, šiuolaikišką erdvę ramiam poilsiui ir pirties programoms.",
    highlights: [
      { icon: SunHorizonIcon, label: "Gamta už lango", value: "Pro panoraminį langą matome raminantį vandenį, saulėlydžius ir žiemos peizažą. Vanduo už lango ir garas garinėje tampa viena patirtimi." },
      { icon: LightningIcon, label: "Krosnelė „HUUM HIVE“", value: "Estijos gamintojo elektrinė krosnelė su iki 250 kg pirties akmenų: švelnus, sodrus ir ilgai išliekantis garas net per ilgesnes programas." },
      { icon: ThermometerIcon, label: "Šilumos valdymas", value: "Nuo karštesnio ir sausesnio, suomiškai saunai būdingo, iki švelnesnio, drėgno sodraus garo, artimo lietuviškai pirčiai." },
      { icon: LeafIcon, label: "Kelių lygių plautai", value: "Erdvūs plautai ir apgalvota garinės ergonomika: patogu ir savarankiškam pirties lankymui, ir pirtininko vedamai programai su vantomis bei žolynų garais." },
    ],
    suits: [
      "Privačiam šeimų ir bičiulių poilsiui",
      "Kolektyvų susibūrimams",
      "Profesionaliai vedamoms pirties programoms",
      "Teminėms pirties kelionėms",
      "Pirties kultūros edukacijoms",
    ],
    bookLabel: "Rezervuoti panoraminę elektrinę pirtį",
    photos: [
      { src: "/landing/panoramine-pirtis-langas.webp", alt: "Panoraminė elektrinė pirtis: didelis langas su vaizdu į vandenį ir HUUM HIVE krosnelė" },
      { src: "/landing/pirtis-02.webp", alt: "Panoraminis pirties langas ir terasa prie vandens" },
      { src: "/landing/panoramine-pirtis-vakaras.webp", alt: "Panoraminė pirtis vakare: svečiai garinėje pro stiklą" },
      { src: "/landing/panoramine-pirtis-garas.webp", alt: "Vanduo pilamas ant HUUM HIVE krosnelės akmenų" },
      { src: "/landing/pirtis-vanta-akmenys.webp", alt: "Pirtininkas laiko vantą virš įkaitusių akmenų" },
      { src: "/landing/pirtis-03.webp", alt: "Kelių lygių plautai ir HUUM HIVE krosnelė prie panoraminio lango" },
      { src: "/landing/pirtis-01.webp", alt: "Apšviesta panoraminė elektrinė pirtis vakare" },
      { src: "/landing/pirtis-05.webp", alt: "Įkaitę akmenys HUUM HIVE krosnelėje" },
    ],
  },
];

/**
 * The shared spaces of Pirtys Marse (lounge with kitchen, massage room, changing, the water), shown first in "Pirtys" as a
 * card like the rooms. `id` is not a `saunas` row, so no capacity is shown.
 */
export const SAUNA_SHARED_SPACE: SaunaRoomCopy = {
  id: "bendros-erdves",
  title: "Priepirtis ir bendros erdvės",
  kicker: "Abiem pirtims",
  lead: "Erdvus priepirtis su virtuve prie vandens: vieta, kur pirties patirtis tęsiasi ir už garinės. Atsikvėpk tarp užėjimų su žolelių arbata, švęsk gimtadienį, kartu su draugais žiūrėk krepšinį ar tiesiog leisk laisvalaikį pirtyje netoli Kauno.",
  highlights: [
    { icon: CoffeeIcon, label: "Priepirtis su virtuve", value: "Bendras erdvus priepirtis abiem pirtims: atsikvėpti tarp užėjimų, atsigerti vandens ar žolelių arbatos, užkąsti ir pabendrauti. Pro duris vos keli žingsniai iki žydro, švaraus vandens telkinio atsigaivinti po pirties visais metų laikais." },
    { icon: CakeIcon, label: "Gimtadieniai ir šventės", value: "Priepirtyje galima švęsti gimtadienį ar kitą progą: pirtis, vaišės ir laikas kartu vienoje vietoje, 20 min. nuo Kauno." },
    { icon: HandHeartIcon, label: "Masažo kabinetas", value: "Atskira erdvė individualioms kūno procedūroms ir masažams po pirties." },
    { icon: ShowerIcon, label: "Persirengimas, dušai ir WC", value: "Persirengimo kambarys, dušinės ir WC svečių patogumui." },
  ],
  suits: [
    "Gimtadieniams ir šventėms",
    "Draugų ir kolegų susitikimams",
    "Krepšinio ir sporto vakarams",
    "Poilsiui tarp pirties užėjimų",
    "Pirties programoms su pirtininku",
  ],
  bookLabel: "Rezervuoti pirtį",
  photos: [
    { src: "/landing/pirtys-marse-priepirtis.webp", alt: "Erdvus priepirtis su sofomis ir langu į vandenį" },
    { src: "/landing/pirtys-marse-iejimas.webp", alt: "Pirtys Marse įėjimas vakare: stiklinės durys ir apšviesta terasa" },
    { src: "/landing/pirtys-marse-vaizdas-i-vandeni.webp", alt: "Vaizdas iš priepirčio pro duris į vandenį" },
    { src: "/landing/pirtys-marse-isore.webp", alt: "Pirtys Marse iš išorės: terasa su gultais prie vandens saulėlydžio šviesoje" },
    { src: "/landing/pirtys-marse-isore-dronas.webp", alt: "Pirtys Marse iš paukščio skrydžio: terasa, smėlis ir vandens telkinys" },
  ],
};
