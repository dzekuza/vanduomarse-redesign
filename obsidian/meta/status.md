**Latest (2026-12-31): three old URLs from Search Console now redirect (`/bendrosios-kambariu-ir-apgyvendinimo-taisykles` → `/nakvyne`, `/home` → `/`, `/rezervacijos` → `/rezervacija`) on `fix/gsc-404-redirects`, committed, not pushed. Indexing was requested in Search Console for `/straipsniai` and 4 articles. Next: push, merge, deploy, check the redirects on the live site; re-inspect the five pages in about a week.**

**Earlier (2026-12-31): short staff payment link (`/m/<code>`) is ready on `wa/short-payment-link`, not merged. Next: merge, deploy, open one real link. E-mail and SMS still carry the Stripe URL; so does the pass balance link.**

**Earlier (2026-12-29): the private sauna popup shows taken times disabled, sauna info and extras, and ends in "Rezervuoti" (branch `feat/private-popup-reserve`, checked at 375 px only).**

**Earlier (2026-12-29): "Privati pirtis" is chosen in a popup from a free/full calendar (ADR-0216), branch `feat/private-sauna-popup`, checked locally at 375 px only, not committed.**

**Earlier (2026-12-25): article pages finished (PR #252); improved copy for five articles in `obsidian/content/straipsniai/`, approved by the owner. Next: merge, wait for the deploy, then publish the copy to `articles` and the SEO dashboard.**

**Earlier (2026-12-23): the article table of contents is a sticky left column from `lg`; PR open on `feat/article-toc-sidebar`. PR #248 is merged and live. Next: merge, publish the wake park article from the dashboard, decide on shop.vanduomarse.lt.**

**Earlier (2026-12-23): articles get a table of contents ("Turinys"), PR open on `feat/article-table-of-contents`. PR #246 and #247 are merged and live (live LCP: /pirtis 3.2 s, /imoniu-renginiai 3.5 s, /nakvyne 2.3 s); the publish migration, `SEO_PUBLISH_SECRET` and the GA4 `generate_lead` key event are set. Next: merge, publish the wake park article from the dashboard, decide on shop.vanduomarse.lt.**

**Earlier (2026-12-23): mobile speed fix in PR #247 (AVIF photos, two font weights no longer preloaded, booking code split per activity); not merged. Throttled LCP: /pirtis 4.9 to 3.2 s, /imoniu-renginiai 5.0 to 3.6 s, /nakvyne 3.7 to 2.3 s. PR #246 is merged and live. Next: merge #247 and re-measure; apply `20261219120000_publish_article_from_seo.sql`, set `SEO_PUBLISH_SECRET`, mark `generate_lead` as a GA4 key event.**

**Earlier (2026-12-23): SEO audit fixes are in PR #246 (dashboard publish webhook, hero photo priority, WOFF2 brand font, shorter article titles); not merged. Next: merge, apply `20261219120000_publish_article_from_seo.sql`, set `SEO_PUBLISH_SECRET`, mark `generate_lead` as a GA4 key event. Mobile LCP is still about 4.6 to 5 s in a throttled test.**

**Earlier (2026-12-21): the event pages carry a capacity and price answer built from the calculator sheet; PR open on `feat/event-page-answers`, checked locally only.**

- **Next:** merge; re-inspect `/pirtis` in Search Console (its review error is already fixed in the live markup); mobile load time.

**Earlier:** **Latest (2026-12-19): instructors see their lesson reviews on "Mano profilis"; PR open on `feat/instructor-reviews`, migration applied, not checked signed in.**

**Earlier:** **Latest (2026-12-19): new group lessons can repeat (Dažnumas) like sauna sessions; PR open on `feat/lesson-repeat`, not clicked through.**

**Earlier:** **Latest (2026-12-19): an Instruktorius gets the calendar with their own lessons; PR open on `feat/instructor-calendar`, not clicked through.**

**Earlier:** **Latest (2026-12-19): the instructor edit dialog now scrolls (footer covered the last row); PR open on `fix/instructor-dialog-scroll`, not checked in a browser. The instructor login is still not linked to a record.**

**Earlier:** **Latest (2026-12-19): an Instruktorius gets "Mano profilis" (photo, details, lesson stats); PR open on `feat/instructor-profile`, migration applied, not clicked through.**

**Earlier:** **Latest (2026-12-19): owners can link an existing login to an instructor record (Wake → Instruktoriai → edit); PR open on `fix/instructor-account-link`, not clicked through.**

**Earlier:** **Latest (2026-12-19): the Instruktorius has their own screen on `/admin/wake` (scan, own lessons, history); on `feat/instructor-dashboard`, migration applied. Not clicked through as an instructor.**

- **Next:** create an instructor login and check it; then merge.

**Earlier:** **Latest (2026-12-18): the agency SEO audit is stored in OpenSEO, 8 new seo.gvozdovic tasks and `SEO-CONTEXT.md`; uncommitted on `main`. Needs owner answers on prices (site vs Breezit) and events-first positioning.**

- **Next:** commit the notes; owner decisions; then event page content.

**Earlier:** **Latest (2026-12-18): the article editor has a right sidebar with the publish switch and cover upload; uncommitted on `feat/article-cover-sidebar`. Upload and phone width not checked.**

**Earlier:** **Latest (2026-12-18): `/admin/straipsniai` is a card grid with cover previews (`ArticleCard`); uncommitted on `feat/articles-admin-grid`. Four SEO drafts sit in `articles` unpublished.**

- **Next:** commit and merge; add covers to the drafts; phone width unchecked.

**Earlier:** **Latest (2026-12-18): `/rezervacija` double H1 fixed (uncommitted; one H1 in local raw HTML, tsc and eslint clean; not yet checked on the live site). Earlier today: SEO agent and plan set up. New global agent `seo-scheduled-runner`; `SEO-CONTEXT.md` in the repo root; 5 plan tasks for client `vanduomarse` on seo.gvozdovic. Articles work (PRs 226-229) is merged to `main`.**

- **Done:** audit e86cb3e6 read (no critical issues); `/straipsniai` noindex shipped in PR 229; SEO notes and tasks created.
- **In progress:** nothing running. `SEO-CONTEXT.md` and these vault notes are uncommitted on `fix/articles-noindex` (already merged).
- **Next:** create the weekly schedule for `seo-scheduled-runner`; fix the double H1 on `/rezervacija`; publish the first article; re-run the audit with Lighthouse.
- **Blockers:** none. The quads money page is `/keturraciu-nuoma` (`/keturraciai` is a noindex preview); the weekly agent ran once on 2026-12-18 with status ok.

**Earlier (2026-12-18): the article body has a rich text editor (Tiptap, HTML sanitised; ADR-0200); uncommitted on `feat/article-rich-editor`. Image upload and YouTube insert not clicked through.**

**Earlier (2026-12-18): articles are linked from header, menu, footer and the home page (last section `#straipsniai`); uncommitted on `feat/articles-links`.**

**Earlier (2026-12-18): articles (blog) added: /admin/straipsniai and public /straipsniai (ADR-0199).**

- **Done:** table `articles` applied live; owner editor (texts, cover, publish switch, delete); public list and article pages with Article JSON-LD and sitemap; `tsc`, eslint, tests pass; public pages checked with a temporary row.
- **Next:** try the editor signed in; add a footer/menu link when the first article exists; commit and push.
- **Blockers:** none. Not checked: the admin screen signed in, cover upload, phone width.

**Earlier (2026-12-18): /rezervacija/pirtis-kalendorius test page.**

- **Done:** sauna photo cards, date field as a popover with the cabin calendar (`StayRangeCalendar` `single`), rounded Pirtys / Pirtininkai / Atsiliepimai cards and session card; `tsc`, eslint, 458 tests pass; browser-checked on desktop. Wake Pamokos-first tiles also done. All uncommitted.
- **Next:** decide whether the Tipas / sauna / people controls should become selects too; check phone width (popover vs bottom sheet); commit and push.
- **Blockers:** none. Not checked: phone width; whether the total's display font matches the cabin summary (cabin shows none until dates are picked).
