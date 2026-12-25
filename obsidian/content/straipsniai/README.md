---
tags: [content, seo]
updated: 2026-12-25
---

# Straipsnių tekstai peržiūrai

Source copy of the articles. The owner approved publishing on 2026-12-25, once PR #252 is deployed; the live text is in Supabase `articles` and the SEO dashboard. Each file is one article: frontmatter (slug, title, excerpt, cover, cover_alt) and the body in Markdown. `cover: keep` means the cover already in the database stays; only its alt text changes.

| File | In Supabase before | Change |
|------|-----------------|--------|
| `vandenlenciu-sportas-pradedantiesiems.md` | published | rewritten |
| `vestuves-prie-ezero-kaune.md` | published | rewritten |
| `pirties-nauda-ir-saugus-lankymasis.md` | published | rewritten |
| `wake-parkas-pradedantiesiems-kabeline-trasa.md` | unpublished draft (older text) | dashboard text + cover, photos |
| `mergvakario-idejos.md` | not there (dashboard, in review) | dashboard text + cover, photos, FAQ |

## Publishing (only with the owner's OK)

1. Deploy the article template first: the sanitiser now live removes `/landing/…` and `/quads/…` photos from the body (ADR-0208).
2. The dashboard (seo.gvozdovic) must get the same text, otherwise its next publish overwrites the article by slug (ADR-0201). It does not send covers; set those in `/admin/straipsniai`.
3. The two wake articles cover close topics. They link to each other, so publish both together.

## Confirmed by the owner (2026-12-25)

- 17 to 20 minutes from Kaunas: used in all five drafts.
- Wakeboarding: any age or weight. The drafts add what `lib/park-rules.ts` requires: under 14 with an adult (2.1), 14 to 18 with a parent's signed consent (2.2), helmet and vest always worn (2.4, 6.1.8).
- Gear can be rented (never described as included).
- 15 € is one hour of riding: in both wake drafts, gear rental extra.
- Wetsuits can be rented.
- Riders don't need to be able to swim (life vest is mandatory); the drafts ask non-swimmers to tell the instructor.
- The track runs from spring to autumn; in winter there are indoor wake lessons (no place or times given, so the drafts send readers to Marso Akademija).
- From the live site: capacities 30 / 45 / 250 / 500; private parties can play music until morning.

## Conflicts to settle

- **Ride price.** The drafts say 15 € per hour, as the owner confirmed. The public event calculator charges 20 € per person (`PRICES.wakeRider`), and the inactive `ride_plans` have 15 € only before 17:00, 20 € after 17:00 and at weekends. Should these change?
- **Age.** Rule 2.3 lets staff refuse someone because of age, build or ability. Is that still right next to "any age or weight"?

## Questions for the client

- Wakeboarding: any health limits beyond rules 6.1.15 and 7.1?
- Where are the winter indoor wake lessons, when, and what do they cost?
- Weddings: where is the ceremony held, and where does it move if it rains? Can guests bring their own caterer and decorations?
- Are towels and sheets included in the sauna and cabins?
- Real wedding, hen-party and sauna-evening photos, and a named author for the articles.
