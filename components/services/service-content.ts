import type { ServiceId } from "@/components/landing/content";
import type { ActivityId } from "@/lib/reservation";
import { CELEBRATION_PAGES } from "./celebration-content";

export interface ServicePageCopy {
  service: ServiceId;
  label: string;
  title: string;
  /** Shorter title for search results (about 60 characters with " | Vanduo Marse") when the H1 is long. */
  metaTitle?: string;
  summary: string;
  /** Meta description when summary + description would read badly or get cut. */
  metaDescription?: string;
  description: string;
  facts: { label: string; value: string }[];
  questions: { title: string; body: string }[];
  activity?: ActivityId;
  availabilityNote?: string;
  bookingIntro?: string;
}

export const SERVICE_PAGES = {
  pirtis: {
    service: "sauna",
    label: "Pirtys Marse",
    title: "Pirties nuoma Kaune ir pirties seansai su pirtininku",
    metaTitle: "Pirties nuoma Kaune ir seansai su pirtininku",
    bookingIntro: "Rinkis lietuvišką malkinę ar panoraminę elektrinę pirtį savo kompanijai arba vietą pirties seanse.",
    metaDescription: "Pirties nuoma prie Kauno: lietuviška malkinė ir panoraminė elektrinė pirtis prie vandens, 20 min. nuo miesto. Rezervuok su pirtininku ar be jo.",
    summary: "Dvi pirtys, dvi skirtingos patirtys: lietuviška malkinė pirtis ir panoraminė elektrinė pirtis prie vandens, 20 min. nuo Kauno. Išsinuomok pirtį savo kompanijai arba užsiregistruok į pirties seansą su pirtininku.",
    description: "Pirčių kompleksas „Pirtys Marse“ įsikūręs Vanduo Marse parke, Žemaitkiemyje, maždaug 20 minučių nuo Kauno centro. Čia šiuolaikinė architektūra, tradicinė lietuviškos pirties kultūra ir gamtos artumas papildo vienas kitą. Rinkis lietuvišką malkinę pirtį su gyva ugnimi ir sodriu garu arba panoraminę elektrinę pirtį su vaizdu į vandenį. Pirtį prie Kauno, Kauno rajone, galima išsinuomoti visai kompanijai su pirtininko programa (vanojimu, šveitimais, kaukėmis) arba be jos, o po garinės atsigaivinti vandens telkinyje visais metų laikais. Artimiausius pirties seansus rasite kalendoriuje.",
    facts: [
      { label: "Priepirtis", value: "Bendras erdvus priepirtis su virtuve abiem pirtims, masažo kabinetas, persirengimo kambarys, dušai ir WC." },
      { label: "Privatus renginys pirtyje?", value: "Nuo gongų terapijos ir jogos pirtyje iki moterų ritualų. Turite idėją? Susisiekite, o mes padėsime ją įgyvendinti." },
    ],
    questions: [
      { title: "Ar galima rezervuoti visą pirtį?", body: "Taip. Pasirink lietuvišką malkinę arba panoraminę elektrinę pirtį, nuomą su pirtininku arba be jo, tada datą ir laisvą pradžios laiką." },
      { title: "Kuo skiriasi lietuviška malkinė ir panoraminė elektrinė pirtis?", body: "Lietuviška malkinė pirtis: gyva ugnis, krosnis „GROM 80“, didesnė drėgmė, sodrus garas ir platūs vieno lygio plautai pirties procedūroms. Panoraminė elektrinė pirtis: moderni garinė su vaizdu į vandenį ir krosnele „HUUM HIVE“: joje galima rinktis nuo karštesnio, suomiškai saunai būdingo, iki švelnesnio, drėgno garo." },
      { title: "Ar pirtyje galima švęsti gimtadienį?", body: "Taip. Bendrame priepirtyje su virtuve galima švęsti gimtadienį ar kitą progą, kartu žiūrėti krepšinį ar tiesiog leisti laisvalaikį tarp pirties užėjimų. Rezervuok pirtį visai kompanijai, o dėl vaišių ir programos susitarsime." },
      { title: "Ar po pirties galima maudytis?", body: "Taip. Šalia pirčių yra žydras, labai švarus vandens telkinys; vandens kokybę patikrino ekologijos specialistai. Atsigaivinti galima visais metų laikais, kai maudytis saugu: vasarą tai gaiva, žiemą tai šalto vandens patirtis." },
      { title: "Kaip užsiregistruoti į pirties seansą?", body: "Atidaryk seansą iš tvarkaraščio arba pasirink „Pirties seansas“, datą ir laiką rezervacijos skiltyje. Nurodyk vietų skaičių ir spausk „Rezervuoti“." },
      { title: "Kiek žmonių telpa pirtyse?", body: "Abi pirtys erdvios ir skirtos ir didesnėms kompanijoms; tikslią talpą matysi prie kiekvienos pirties skiltyje „Pirtys“ ir rezervacijoje. Tarp užėjimų laukia bendras priepirtis su virtuve." },
      { title: "Kiek kainuoja pirties nuoma?", body: "Kaina priklauso nuo trukmės (2, 3, 4 val. arba visa diena) ir savaitės dienos. Kainų lentelę rasi šiame puslapyje, o galutinę kainą pamatysi rezervacijoje." },
      { title: "Ar galima išsinuomoti pirtį visai dienai?", body: "Taip. Pasirink „Visa diena“ ir laisvą pradžios laiką: seansas trunka nuo jo iki uždarymo, kaina ta pati." },
      { title: "Ar galima pirtis su pirtininku?", body: "Taip. Rezervuodamas gali pridėti pirtininką: garus, vanojimą ir ritualą. Su pirtininku seansas trunka bent 3 val. Lietuviška malkinė pirtis ypač pritaikyta pirtininkų darbui: vanojimui, masažams, šveitimams, kaukėms ir prausynoms." },
    ],
    activity: "pirtis",
  },
  "keturraciu-nuoma": {
    service: "ciongo",
    label: "CIONGO keturračiai",
    title: "CIONGO keturračių nuoma ir turai prie Kauno",
    bookingIntro: "Pasirink tipą, pirtį, asmenų skaičių ir datą. Užklausą patvirtins komanda.",
    metaDescription: "CIONGO keturračių turai su gidu prie Kauno ir paketai su pirtimi: gimtadienis, bernvakaris, mergvakaris, įmonių renginiai, draugų savaitgalis.",
    summary: "CIONGO keturračių turai su gidu prie Kauno: miško trasa prasideda iškart išvažiavus iš parko, o po jos pirtis, vakarienė ar nakvynė prie vandens. Gimtadieniams, bernvakariams, mergvakariams ir įmonių renginiams; grupėms nuo 10 keturračių taikoma nuolaida.",
    description: "CIONGO keturračių turas prasideda Vanduo Marse parke Žemaitkiemyje, maždaug 20 minučių nuo Kauno centro, ir veda specialiai parengta trasa miške už parko teritorijos. Išvyka su gidu tinka ir pirmą kartą sėdantiems ant keturračio: prieš startą vyksta instruktažas, maršrutą rodo gidas, o didesnę grupę lydi du vedliai. Vienu keturračiu gali važiuoti vairuotojas su keleiviu, todėl kaina skaičiuojama už keturratį. Po turo nereikia niekur važiuoti: pirtis prie vandens, vakarienė terasoje ar nakvynė nameliuose laukia čia pat. Rinkis paketą gimtadieniui, bernvakariui, mergvakariui, įmonės renginiui ar draugų savaitgaliui arba susidėk individualų.",
    facts: [
      { label: "Apranga", value: "Patogūs, purvo nebijantys drabužiai ir uždara avalynė pagal orą. Pošalmį ir kostiumą nuo purvo galima išsinuomoti vietoje (žr. Kainos)." },
      { label: "Partneris", value: "CIONGO" },
    ],
    questions: [
      { title: "Ar vienu keturračiu gali važiuoti du asmenys?", body: "Taip. Kaina už keturratį vienam vairuotojui arba vairuotojui su keleiviu yra ta pati." },
      { title: "Kaip užsisakyti paketą?", body: "Rezervacijos formoje pasirink tipą, pirtį, asmenų ir keturračių skaičių bei datą ir išsiųsk užklausą. Komanda patikrins užimtumą, patvirtins laiką ir galutinę kainą." },
      { title: "Kiek asmenų gali dalyvauti?", body: "Keturračių ture dalyvauja nuo 5 iki 15 keturračių, po vieną arba du asmenis, taigi iki 30 asmenų. Komandos vakarui kupole galima pakviesti iki 250 svečių: didesnė grupė keturračiais važiuoja keliais reisais, po 30 asmenų, o laiką suplanuosime kartu." },
      { title: "Ar galima be pirties ar vakarienės?", body: "Taip. Rinkis individualų paketą: kainą sudaro keturračių turas, o pirtį, vakarienę ir nakvynę pridėsi tik jei norėsi." },
      { title: "Ar galima pernakvoti?", body: "Taip, nameliuose prie vandens. Daugelyje paketų nakvynę pasirinksi rezervacijos formoje ir iškart matysi jos kainą, o draugų savaitgalis jau su dviem naktimis." },
      { title: "Ar kaina galutinė?", body: "Formoje matai preliminarią kainą su PVM. Maisto meniu, pirties laiką ir galutinę sumą komanda patvirtins atsakydama į užklausą." },
    ],
    activity: "keturraciai",
  },
  nakvyne: {
    service: "cabins",
    label: "Nakvynė Marse",
    title: "Namelių nuoma prie vandens Kauno rajone",
    bookingIntro: "Pasirink nakvynės tipą ir datas. Kalendoriuje matysi, kiek namelių liko laisvų.",
    metaDescription: "Namelių nuoma prie vandens Kauno rajone: nakvynė Žemaitkiemyje, 20 min. nuo Kauno. Pasirink namelį ar vietą kemperiui ir pasitikrink laisvas datas.",
    summary: "Nameliai prie vandens Vanduo Marse parke. Pasitikrink laisvas datas nakvynei po šventės ar savaitgaliui gamtoje.",
    description: "Rinkis namelį pagal svečių skaičių. Jei atvyksti savo kemperiu, yra vietų su elektros įvadu. Nakvynę galima užsakyti kelioms naktims.",
    facts: [{ label: "Lovos", value: "Dvigulės, jų negalima išskirti į dvi atskiras. Antras aukštas tik keturviečiuose nameliuose." }],
    questions: [
      { title: "Kaip patikrinti namelių užimtumą?", body: "Pasirink nakvynės tipą, atvykimo ir išvykimo datas. Galėsi pasirinkti tiek namelių, kiek jų laisva visai viešnagei." },
      { title: "Ar lovas galima išskirti į dvi atskiras?", body: "Ne. Visos lovos namelių viduje yra dvigulės ir jų atskirti į dvi vienvietes negalima nė viename namelyje. Dvigulės lovos yra pirmame aukšte, o antras aukštas (kopėčiomis užlipus) yra tik keturviečiuose nameliuose." },
      { title: "Ar galima užsakyti kelis namelius?", body: "Taip. Pasirink norimo tipo namelių kiekį pagal užimtumą. Dėl skirtingų tipų vienai grupei susisiek su Miegas Marse komanda." },
      { title: "Kiek kainuoja nakvynė namelyje?", body: "Kaina priklauso nuo namelio tipo ir naktų skaičiaus. Ją pamatysi pasirinkęs tipą ir datas rezervacijos skiltyje." },
      { title: "Ar galima apsistoti su kemperiu?", body: "Taip. Yra vietų su elektros įvadu. Jas rasi tarp nakvynės tipų, kai pasirenki datas." },
    ],
    activity: "nakvyne",
  },
  restoranas: {
    service: "food",
    label: "Skoniai Marse",
    title: "Restoranas prie vandens Kauno rajone",
    summary: "„Skoniai Marse“ kviečia prie stalo Vanduo Marse parke. Rezervuok staliuką arba aptark maitinimą savo šventei.",
    description: "Į restoraną Žemaitkiemyje galima užsukti po veiklų parke arba atvykti pietų. Vestuvėms, gimtadieniams ir įmonių renginiams meniu derinamas su restorano komanda.",
    facts: [{ label: "Staliukai", value: "Rezervuojami telefonu." }, { label: "Maitinimas renginiams", value: "Meniu derinamas pagal progą ir svečių skaičių." }],
    questions: [
      { title: "Kur sužinoti, kada vyksta vėlyvieji pusryčiai?", body: "Dėl artimiausių vėlyvųjų pusryčių, meniu ir staliukų susisiek su restoranu. Darbo laiką pasitikrink prieš atvykdamas." },
      { title: "Ar galima užsakyti maistą privačiai šventei?", body: "Taip. Su restorano komanda aptark meniu, svečių skaičių ir šventės datą." },
    ],
    availabilityNote: "Dėl darbo laiko, meniu, vėlyvųjų pusryčių ir laisvų staliukų susisiek su restoranu.",
  },
  vandenlentes: {
    service: "wake",
    label: "Vandenlentės",
    title: "Wake parkas Kaune: wakeboard ir vandenlentės prie Kauno",
    metaTitle: "Wake parkas Kaune: wakeboard ir vandenlentės",
    metaDescription: "Kabelinis wake parkas prie Kauno: wakeboard pradedantiesiems ir pažengusiems, WAKE sezono abonementas, bernvakariai, mergvakariai ir gimtadieniai ant vandens.",
    summary: "Kabelinis wake parkas Žemaitkiemyje, 20 min. nuo Kauno. Išbandyk pirmą wakeboard plaukimą, tobulink triukus ant figūrų arba plauk visą sezoną su WAKE abonementu.",
    description: "Vanduo Marse yra kabelinis wake parkas Kauno rajone, Žemaitkiemyje, maždaug 20 minučių nuo Kauno centro. Sportininkus traukia rato sistema, todėl valties nereikia: plaukti lengva pradėti, o žydrame, švariame vandens telkinyje įrengta trasa su figūromis leidžia tobulėti ir pažengusiems. Pirmą kartą ant vandenlentės? Marso Akademija padės pasiruošti pirmam plaukimui, parinks įrangą ir patars, kaip greičiau atsistoti ant lentos. Plauki dažnai? Rinkis WAKE sezono abonementą ir plauk visą šiltąjį sezoną. Wakeboard yra puiki pramoga ir šventėms: bernvakariams, mergvakariams, gimtadieniams, draugų susitikimams ir įmonių renginiams. Tame pačiame parke laukia lietuviška malkinė ir panoraminė elektrinė pirtis, nameliai nakvynei prie vandens ir CIONGO keturračiai, todėl visą dieną ar savaitgalį gali praleisti vienoje vietoje netoli Kauno.",
    facts: [
      { label: "Trasa", value: "Kabelinė vandenlenčių trasa su figūromis žydrame, švariame vandens telkinyje." },
      { label: "Vieta", value: "Žemaitkiemis, Kauno rajonas, apie 20 min. nuo Kauno centro." },
      { label: "Pradedantiesiems", value: "Pirmam plaukimui pasiruošti ir įrangą parinkti padeda Marso Akademija." },
      { label: "Abonementas", value: "WAKE sezono abonementas: plaukimas kabeline trasa visą sezoną." },
      { label: "Šventėms", value: "Bernvakariai, mergvakariai, gimtadieniai ir įmonių renginiai su pirtimi ir nakvyne tame pačiame parke." },
    ],
    questions: [
      { title: "Kur yra wake parkas prie Kauno?", body: "Vanduo Marse wake parkas yra Žemaitkiemyje, Kauno rajone, maždaug 20 minučių automobiliu nuo Kauno centro." },
      { title: "Ar galiu plaukti wakeboard, jeigu dar nesu bandęs?", body: "Taip. Kabelinėje trasoje pradėti lengviau nei už valties. Dėl pirmos treniruotės, laiko ir tinkamos įrangos susisiek su Marso Akademija." },
      { title: "Kas yra kabelinis wake parkas?", body: "Sportininkus traukia virš vandens įrengta rato sistema, todėl valties nereikia. Plaukiama ratu, tad trasoje vienu metu gali plaukti keli žmonės, o pradedantieji greičiau išmoksta." },
      { title: "Ką suteikia WAKE sezono abonementas?", body: "Su WAKE sezono abonementu kabeline trasa plauki visą sezoną. Jį gali nusipirkti sau arba padovanoti draugui; apyrankę parke priskiria darbuotojas." },
      { title: "Ar galima švęsti bernvakarį ar mergvakarį wake parke?", body: "Taip. Wakeboard yra aktyvi bernvakario ir mergvakario pramoga. Ją gali sujungti su pirtimi, vaišėmis, CIONGO keturračiais ir nakvyne nameliuose prie vandens. Šventės kainą apskaičiuosi šventės skaičiuoklėje." },
      { title: "Ar tinka gimtadieniui ir įmonių renginiui?", body: "Taip. Gimtadieniams, draugų susitikimams ir įmonių renginiams parke yra pirtys, priepirtis su virtuve, nameliai ir erdvės šventei, todėl visą programą suplanuosi vienoje vietoje." },
      { title: "Kada veikia vandenlenčių trasa?", body: "Trasa veikia šiltuoju sezonu. Plaukimų laikai priklauso nuo sezono ir oro, todėl prieš atvykdamas pasitikslink su komanda." },
      { title: "Ką dar veikti parke po plaukimo?", body: "Po wakeboard sušilsi lietuviškoje malkinėje ar panoraminėje elektrinėje pirtyje, gali likti nakvoti nameliuose prie vandens ar išbandyti CIONGO keturračius." },
    ],
    availabilityNote: "Dėl individualių plaukimų ir treniruočių laikų kreipkis į Marso Akademiją.",
  },
  ...CELEBRATION_PAGES,
} satisfies Record<string, ServicePageCopy>;

export type ServiceSlug = keyof typeof SERVICE_PAGES;

export function isServiceSlug(slug: string): slug is ServiceSlug {
  return Object.hasOwn(SERVICE_PAGES, slug);
}
