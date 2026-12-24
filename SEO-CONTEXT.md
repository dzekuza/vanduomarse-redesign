# SEO context: Vanduo Marse
Last verified: 2026-12-18 by Claude (from OpenSEO project context, audit e86cb3e6 and the repo). Mark unknowns `TODO(Rysard)`; never guess.

## Business
- Domain, platform, repo: vanduomarse.lt (served as www), Next.js 16 App Router + Supabase, repo `github.com/dzekuza/vanduomarse-redesign`, Lithuanian only, market Lithuania.
- What is sold: cable wakeboard park near Kaunas (Žemaitkiemis) with sauna hire, cabins and camper pitches, quads, restaurant, events and an event price calculator. Prices include 21% PVM and come from Supabase and `lib/`. Margins that matter to SEO: TODO(Rysard).
- Audience and buyer questions: TODO(Rysard). OpenSEO research (2026-11-12) shows demand is brand-led for wake and directory-led for sauna and stays.
- Seasonality and launches: season timing TODO(Rysard). The site left its pre-launch gate between 2026-11-11 (all pages 503) and 2026-12-18 (24 pages crawled normally).

## Money pages
| URL | Type | Primary keyword | Notes |
|-----|------|-----------------|-------|
| https://vanduomarse.lt | hub | wake parkas Kaunas / pramogos Kaune | pramogos kaune 1,300/mo (OpenSEO, 2026-11-12) |
| /pirtis | money | pirties nuoma / pirties nuoma Kaunas | 880/mo; directories lead the results |
| /nakvyne | money | namelis prie ežero / namelių nuoma | 1,000 and 590/mo |
| /vandenlentes | money | wake parkas / wakeboard / vandenlenčių parkas | about 1,700/mo with overlap |
| /keturraciu-nuoma | money | keturračių nuoma | 320/mo, 140/mo with Kaunas. Live, indexable, in the sitemap (checked 2026-12-18). `/keturraciai` is a noindex design preview, not a money page |
| /straipsniai | blog index | none yet | noindex until the first article is published (PR 229) |

## Competitors
| Domain | Why they win | Categories overlapping |
|--------|--------------|------------------------|
| wakeup.lt | #1 in Maps near the park, 4.6 from 418 reviews | wake |
| 313cablepark.lt | largest wake brand in Lithuania (3,600/mo brand search) | wake |
| dock7.lt, wakevillage.lt, wakeinn.lt | rank in wake results | wake |
| biciuliupirtis.lt, pirtiesnamai.lt, sodybaviva.lt | rank for pirties nuoma Kaune | sauna |
| kaunascamping.eu, wowstays.lt, nameliunuoma.com | closest stay offers | cabins |

Directories that own sauna and stay results (list the park on each): prieezero.lt, sventes.lt, pirtys.lt, sodybuskelbimai.lt, plotai.lt, paslaugos.lt, sodyboskaime.lt, vasarojam.lt, turizmas.lt, rentu.lt, jetcamp.com. Wake: kelionessuvaikais.lt, prieezero.lt, worldwake.app, vandenlentes.lt, dovanusala.lt (checked 2026-11-12).

## Brand voice
- Tone, banned words, best posts: TODO(Rysard). Articles are written by the owner in `/admin/straipsniai` (rich text, HTML).
- Lithuanian: correct inflections and diacritics; no long dashes.

## Approved claims and sources
- TODO(Rysard). Do not state opening hours, prices or availability in copy: they live in Supabase and change.

## Access map
- GSC `sc-domain:vanduomarse.lt` (connected; no rows for 2026-11-18 to 2026-12-15), GA4 property "vanduomarse.lt" (connected), OpenSEO project `11acedab-da3f-4ef6-8746-b840e82d8551`, seo-audits client slug `vanduomarse`, Merchant Center none, DataForSEO via OpenSEO.

## Rules and decisions
- Parameter URLs (`/pirtis?seansas=…`, `/registracija?abonementas=…`) canonicalise to the base page; `/registracija?abonementas=…` is also noindex. Intentional (audit 2026-12-18).
- `/straipsniai` is noindex and out of the sitemap while no article is published (ADR-0199 and PR 229).
- Docs and decisions live in `obsidian/`; the code never edits `.env*`.
- Fixed locally 2026-12-18, not yet deployed: two H1 on `/rezervacija` (Suspense placeholder header; `placeholder` prop on `BookingHeader`).

## Events research (OpenSEO, 2026-12-21, lt)
- Positioning: events-first, chosen by Rysard 2026-12-21 (saved in OpenSEO project context). Prices and capacity still unconfirmed: TODO(Rysard).
- Volumes: sodybos nuoma kauno rajone 720, sodyba vestuvėms 590, krikštynos 320 (30 with Kaunas), mergvakaris 390 (70 with Kaunas), sodyba šventėms 140, gimtadienio šventė kaune 110, vieta vestuvėms 70, įmonių renginiai 10. Small pools: win with direct-answer pages, directory listings and AI answers.
- SERP for mergvakaris and gimtadienis Kaune: gocrazy.lt, gimtadieniomuge.lt, lazertronas.lt, sventes.lt, kelionessuvaikais.lt. No venue ranks.
- Backlinks: vanduomarse.lt 110 referring domains (33 a year ago); Kairiūkščių dvaras 132.
- Search Console (28 days to 2026-12-18): home 87 clicks, /pirtis 12, /kainos 7, /renginiai 7; /vestuves, /imoniu-renginiai, /gimtadieniai 0 clicks. All money pages indexed. `/pirtis` rich results FAIL (review snippets).

## Agency audit (Whatabout, Dec 2026; figures are theirs, not re-measured)
- Search demand: brand ~8,100/mo, ~18,100 summer, 1,900-2,400 winter. Events are the revenue gap: 12 target searches (2,960/mo) have no top-10 result; niche map 63 searches, visible for 5.
- ChatGPT names the park in 3 of 24 event answers (always via CIONGO) and never cites vanduomarse.lt. It quotes Breezit prices, which differ from the site (kupolas, restoranas). Owner must confirm real prices and capacity before any copy or listing change.
- No pages yet for krikštynos, mergvakariai/bernvakariai, kalėdiniai vakarėliai (`/krikstynos`, `/mergvakariai` return 404). `/en` returns 404.
- Brand is shown as "vandenlenčių parkas" on JSON-LD, the Google profile and directories; the events-first positioning is not decided by the owner.
- Tracking: GA4 had test and `/admin` traffic, event-form leads not counted, Meta Lead fires on page load. Tag source not found in this repo.
- Plan tasks for all of this are on seo.gvozdovic (client `vanduomarse`); OpenSEO has the section `agency-audit-2026-12`.

