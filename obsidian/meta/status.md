---
tags: [meta, status]
updated: 2026-12-18
---

**Latest (2026-12-18): /admin/wake is Plaukimas + Įranga tabs and a Skenavimas dialog (ADR-0198).**

- **Done:** Plaukimas holds Grupinės treniruotės, Instruktoriai and a Bilietai ir abonementai card; Įranga is the equipment catalogue; Skenavimas opens from a button. Klientai live only on /admin/klientai. `tsc`, eslint, tests pass; browser-checked.
- **Next:** unregistered online pass buyers (attach / balance) have no admin screen now; check a scan-only role.
- **Blockers:** none.

**Earlier (2026-12-18): /admin/wake merges Vandenlentės, Pamokos and Skenavimas into one tabbed page (ADR-0198).**

- **Done:** sidebar "Wake" is one link; old routes redirect; tabs follow permissions; `tsc`, eslint, tests pass; checked in the browser on desktop and 375 px.
- **Next:** commit and push; the rider page `/admin/apyrankes/[id]` does not highlight Wake in the sidebar.
- **Blockers:** none. Not checked: a role with only `instruktorius`.

**Earlier (2026-12-18): /admin/pamokos for vandenlenčių pamokos, bookable on /vandenlentes (ADR-0197).**

- **Added:** "Pamokos" type in the /vandenlentes panel with a sign-up dialog (ticket the team confirms, or free registration); checked on localhost up to the open dialog, nothing submitted. Next: show the instructor publicly; same type on /rezervacija.

- **Done:** new page under Vandenlentės: create, edit, duplicate and publish lessons (`akademija` events) with an instruktorius; instructors managed in their own tab; migration `20261218154931` applied live; `tsc`, lint, 458 tests pass. Uncommitted.
- **Update:** "Naujas instruktorius" now creates a staff login (owner-only, role Instruktorius by default) linked via `lesson_instructors.user_id`; migration `20261218161021` applied; uncommitted on top of PR 225.
- **Next:** try it signed in; show the instructor on the public Marso akademija page; commit and push.
- **Blockers:** none. Not checked: in the browser (needs staff sign-in), writes as `apyrankes`-only staff.

**Also (2026-12-18): the saunas are used one at a time (ADR-0196).**

- **Done:** a booking or session in either sauna closes both; migration `20261218140000` applied live and checked with rolled-back SQL; admin availability, agent, public grid and the staff form follow; `tsc`, lint, 458 tests pass. Uncommitted.
- **Next:** staff resolve the clashes already in the data (22 Dec PM-1098 / PM-1110, 23 Dec PM-1108 / PM-1109); sauna name on calendar cards; commit and push.
- **Blockers:** none. Not checked: in the browser (needs staff sign-in), the public /pirtis grid.

**Also (2026-12-18): /pirtis shows a Pirtininkai section with reviews (ADR-0195).**

- **Done:** section after Galerija, dialog with description and approved reviews; migration `20261218125601` applied; checked on localhost with real data; `tsc`, lint pass. Uncommitted.
- **Next:** the owner uploads photos for pirtininkai without one; commit and push.
- **Blockers:** none. Not checked: phone width.

**Also (2026-12-18): new sauna sessions can repeat (Dažnumas, ADR-0194).**

- **Done:** select, until-date or picked days, one save per copy; `tsc`, lint, 454 tests pass. Uncommitted.
- **Next:** the owner creates a repeating session in /admin/pirtis.
- **Blockers:** none. Not checked: in the browser (needs staff sign-in).

**Also (2026-12-18): owners can enter a staff account from /admin/darbuotojai (ADR-0193).**

- **Done:** "Atidaryti kaip" button, banner with return, owner-only server actions; `tsc`, lint, 447 tests pass. Uncommitted.
- **Next:** the owner tries it signed in (enter, act, return).
- **Blockers:** none. Not checked: end to end in the browser; no database audit trail.

**Also (2026-12-18): the Pirtininkas calendar is the standard calendar (ADR-0191).**

- **Done:** same month / week / day screen as owners, sauna sessions and busy bookings only; `tsc`, lint, tests pass. Uncommitted.
- **Next:** owner looks at it signed in as a Pirtininkas.
- **Blockers:** none. Not checked: in the browser (needs staff sign-in).

**Also (2026-12-18): /admin/profilis lets a Pirtininkas manage their own profile and see their reviews (ADR-0190).**

- **Done:** page, own photo/name/bio/phone/visibility, session counts, own reviews; migration `20261218122305` applied; `tsc`, lint, 441 tests pass. Uncommitted.
- **Next:** the owner tries it as a Pirtininkas with a linked record; say commit/push.
- **Blockers:** none. Not checked: in the browser signed in, photo upload end to end.

**Also (2026-12-18): a Pirtininkas sees only their own sessions on /admin/pirtis.**

- **Done:** "Mano seansai" (own sessions, no settings, no other pirtininkai); server actions and the database (migration `20261218121912`, applied, ADR-0189) refuse sauna settings and other people's sessions; `tsc`, lint, tests pass. Code uncommitted.
- **Next:** try it signed in as a Pirtininkas; the migration file needs committing with the code.
- **Blockers:** none. Not checked: signed in as a Pirtininkas.

**Also (2026-12-18): notification topics are set from the staff list.**

- **Done:** /admin/darbuotojai rows show what each person is told about and a "Pranešimai" button opens the recipient dialog prefilled from the staff member (matched by e-mail, else phone); `tsc`, lint pass. Uncommitted.
- **Next:** the owner tries it signed in; say commit/push.
- **Blockers:** none. Not checked: in the browser (needs staff sign-in), saving.

**Also (2026-12-17): the Pirtininkas calendar shows all saunas at once (ADR-0188 update).**

- **Done:** "Visos pirtys" is the default, a lane per sauna in each day; checked at 375 / 768 px with sample data; tests, `tsc`, lint pass. Pushed to main 2026-12-17.
- **Next:** once deployed, the owner looks at it signed in as a Pirtininkas.
- **Blockers:** none. Not checked: signed in, on real sauna data.

**Also (2026-12-17): the Pirtininkas calendar scrolls sideways and adds sessions from a cell (ADR-0188).**

- **Done:** strip of days in /admin/kalendorius for a `pirtis`-only role; right-click / long-press menu and "Naujas seansas" open the session dialog prefilled; tests, `tsc`, lint pass; checked at 375 / 768 / 1024 px with sample data. Pushed to main 2026-12-17.
- **Next:** once deployed, the owner creates one session signed in as a Pirtininkas.
- **Blockers:** none. Not checked: saving (no staff sign-in), a real phone or trackpad.

**Also (2026-12-17): old discount codes can be removed in /admin/nuolaidos (ADR-0187).**

- **Done:** remove hides the code (`deleted_at`), used or not; migration `20261217100000` applied live and checked in a rolled-back transaction; tests, `tsc`, lint pass. Committed and pushed to main.
- **Next:** once deployed, the owner removes the old codes in /admin/nuolaidos.
- **Blockers:** none. Not checked: the screen itself (no staff sign-in).

**Also (2026-12-17): phone and e-mail in the /admin "Pardavimai" export.**

- **Done:** two new CSV columns; tests, `tsc`, lint pass. Pushed to main 2026-12-17.
- **Next:** once deployed, the owner exports while signed in.
- **Blockers:** none. Not checked: the signed-in export on real data.

**Current focus (2026-12-15): polishing the Sirvoy calendar preview `/rezervacija/sirvoy-kalendorius`.**

- **Done:** previews pushed to main earlier (4e46ee6, 95a7ba6). Since then, uncommitted: white date popover that closes after both dates, white rounded dropdowns, Söhne Buch for text and h2-h5 (16 / 14 px, [[decisions-log]] ADR-0186), a bottom-fixed booking bar on phones and tablets, a bottom-sheet date picker on phones, eased scrolling (ADR-0185). CSS draft in [[sirvoy-booking-engine.css]] not pasted into Sirvoy yet.
- **In progress:** nothing else on the preview; the Pirtininkas calendar (ed41d16) is on `origin/main`.
- **Next:** owner reviews the preview and says push; then picks a variant and pastes the CSS into Sirvoy. Söhne bold files would replace the synthesized bold.
- **Blockers:** none. Not checked: touch scrolling, the compact bar button on a real phone, the payment step, the CSS inside Sirvoy itself.

**Earlier (2026-12-11): star-only reviews on the service pages (ADR-0184).**

- **Done:** migration `20261211100000` applied live, admin switch and page card updated; tests, `tsc`, lint pass; card checked at 375 / 1024 px. Merged (PR #220) and deployed; all 9 rated pirtis reviews switched on at the owner's request, /pirtis shows 4,9 · 9.
- **Next:** switch new reviews on in /admin/atsiliepimai as they arrive.
- **Blockers:** none. Not checked: the signed-in admin switch.

**Also (2026-12-10): a pirtininkas hears about bookings on their own sessions (ADR-0183).**

- **Done:** merged (PR #219) and deployed; `20261210180000` applied live.
- **Next:** the owner adds each pirtininkas' phone in /admin/darbuotojai; one real signup on a session they created.
- **Blockers:** none. Not checked: a real SMS or e-mail, the signed-in admin.

**Also (2026-12-10): Pirtininkas role could not create a seansas (ADR-0182).**

- **Done:** cause was `events` writes needing `renginiai`; `20261210160000` applied live and checked as a Pirtininkas in a rolled-back transaction; server actions allow `pirtis`.
- **Next:** PR #217 is merged and deployed; save one seansas as a Pirtininkas. Follow-up `20261210170000` (no event space) is applied live, its file not yet on main.
- **Blockers:** none. Not checked: the signed-in admin screen.

**Also (2026-12-10): subscribers, welcome e-mail and customer cancellations are live (ADR-0179 – ADR-0181).**

- **Done:** PR #215 MERGED (14b9f61), production deployment READY. Migrations `20261210120000` – `20261210150000` applied live. Home, /rezervacija and /nakvyne answer 200, the welcome cron refuses calls without its secret, /admin/prenumeratoriai asks for login. The first cron run greeted one footer signup (claim and bell row written, no error logged).
- **Next:** one signup from a pop-up, one test self-cancel on /paskyra, then open /admin/prenumeratoriai and the overview signed in as owner. Keep Omnisend's "Welcome Email" automation off.
- **Blockers:** none. Not checked: the e-mail in a real inbox, the signed-in admin, the CSV download, a real cancellation.

**Calculator step scroll (2026-12-08):** "Toliau" on /skaiciuokle scrolls to the form top; branch `feat/calculator-step-scroll`, PR open. Not checked: live smooth glide / reduced motion.

**Earlier (2026-12-04): pirtininkai from staff accounts (ADR-0174) and card-only payment (ADR-0173) are live.**

- **Done:** PR #209 (b0f65e6) and #210 (e1476c2) MERGED; production deployment of e1476c2 READY. `20261204100000` and `20261203170000` applied live; checked: `anon` and `authenticated` can no longer run `confirm_cash_request`. The live /pirtis checkout offers card payment only.
- **Next:** create the "Pirtininkas" role with "Pirtininkų rolė" on, add each person's account, fill the profile and take over their hand-typed record.
- **Blockers:** the four current pirtininkai have no accounts (e-mails needed); until taken over they stay offered as before. Not checked: a signed-in staff save, photo upload, a booking with a linked pirtininkas, a signed-in checkout, a real payment.

**Pet fee on cabin bookings (ADR-0172).**

- **Done:** PR #207 MERGED (f34c215) and deployed to production. Migrations `20261203150000` and `20261203160000` applied live. Checked on www.vanduomarse.lt/nakvyne: ticking the pet option raised a cabin from 100 € to 120 €.
- **Next:** one real cabin booking with a pet.
- **Blockers:** none. Not checked: the cabin form behind the phone gate, the admin fee field, a real booking or payment.
- **Also open:** the coupon check limit (PR #206) is merged; the live migration history lists `coupon_check_closed_to_anon`.

**Coupon check limit (2026-12-03, ADR-0171): MERGED (PR #206, d681eed).** `20261203120000` applied live (adds only). Next: deploy, THEN apply `20261203130000_coupon_check_closed_to_anon.sql` (until then `check_coupon` is still open to anon). Booking RPCs can still test codes with the public key.

**Turnstile on login-code forms (2026-12-03, ADR-0170): MERGED (PR #205, 97edec8) and deployed to production.** Keys are in Vercel; the widget renders on www.vanduomarse.lt/paskyra. The owner confirmed a real login works on the live site. Open: one 503 coming-soon page seen right after the deploy (cause unconfirmed; check `SITE_GATE` in Vercel, it decides when the database read fails); direct Supabase Auth calls are not covered. `refactor/embeds-shared-booking` (embeds, commit `1cc658c`, not pushed) still waits for its WordPress check and PR.

**Tap to Pay on iPhone (2026-12-02, ADR-0167): branch `feat/tap-to-pay`, nothing committed or pushed.** Server (`lib/tap-to-pay.ts`, webhook `payment_intent.succeeded`, two `mobile-action` actions) and the app button for staff-entered bookings and rentals are built; tests, lint, `tsc` and an iOS bundle pass. Blocked on the owner: Apple entitlement `com.apple.developer.proximity-reader.payment.acceptance`, a Stripe Terminal Location (`STRIPE_TERMINAL_LOCATION_ID`), `payment_intent.succeeded` added to the webhook events. Not tested: no dev build / simulated reader run, no real tap; ticket modal not wired.

**Review requests wait for the visit to end (2026-12-02): branch `fix/review-request-event-end`, migration applied live.** Event tickets now end on the date of start + duration, so camps and after-midnight sessions are asked the morning after they finish; everything is sent from 10:00 Vilnius the next day. Next: merge the PR.

**Review SMS (2026-12-02, ADR-0165 addendum): PR open, migration `20261202140000` applied live.** SMS now names the visit and uses `https://vanduomarse.lt/a/<code>`. Next: merge and deploy; the owner checks the next SMS. Not sent: no test SMS from this session.

**Public reviews (2026-12-02, ADR-0166): PR open, migration `20261202120000` applied live.** Staff approve 4-5 star reviews with a comment in /admin/atsiliepimai; their service page (/pirtis, /nakvyne, /keturraciu-nuoma, celebration pages) shows them with average + count and JSON-LD. Review requests (ADR-0165, PR #196) are merged. Next: merge, deploy, set `CRON_SECRET` / optional `GOOGLE_REVIEW_URL`, approve the first reviews. Not checked: admin toggle in the browser.

**Free registration confirmation (2026-12-01, ADR-0164): PR #195, migration `20261201170000` applied live.** The visitor now gets the confirmation SMS / e-mail and "patvirtinta, Nr. PR-…" after registering. Next: one real registration on the live site to see the SMS / e-mail.

**Free registrations as tickets (2026-12-01, ADR-0163): PR #194 open. `20261201150000` APPLIED live by the owner; follow-up `20261201160000_free_registration_limits.sql` (rate caps from the security review) APPLIED by the owner; next: merge PR #194 and check 6 and 7 Dec in Kalendorius.** `20261201150000_free_registration_as_ticket.sql` makes `register_for_event` create a confirmed ticket so open-day registrations show in Kalendorius; it also copies the 6 pending ones. Next: check 6 and 7 Dec in Kalendorius (the 6 registrations should show), then commit.

**Hour before sauna sessions (2026-12-01, ADR-0162): MERGED (PR #192) and LIVE on production (Vercel deployment for 2397105, READY).** Private bookings can no longer end inside the hour before any session; migration `20261201120000_session_lead_hour.sql` applied live. Checked on www.vanduomarse.lt: Privati pirtis → Panoraminė shows 5 and 6 Dec "Pilna", 7 Dec free. Not checked: the admin dialogs in the browser (no login). Next: nothing; staff see the hour before a session as closed in Kalendorius.

**Why 5 Dec is "Pilna" in both saunas (2026-12-01, answered, no change):** malkinė has a staff closure "Uždaryta" 10:00–22:00; panoraminė has booking PM-1085 (women's camp, whole day).

**/sventes calendar shows hired spaces (2026-11-30, ADR-0161): MERGED to main (PR #190).** Staff space hires now mark days "Užimta" (or "Visa diena užimta" when every venue is hired) and the calculator blocks hired venues. RPC `booked_space_dates` applied live. Next: merge and deploy; owner decides whether Kupolas + Restoranas hired should count as the whole day.

**Booking gates = account login form (2026-11-30, ADR-0159/0160): MERGED to main (PR #189).** Every "confirm your contact" step is the login form (Telefonu / El. paštu, OTP boxes). Event registration asks for the code first. /rezervacija shows the photo panel above the booking card on phones. Migration `20261130150000_event_registration_via_account.sql` is applied live. Next: one phone and one email registration live.

**Unlimited sauna sessions on the booking panel (2026-11-30, ADR-0158): MERGED to main (PR #188).** The open-day sessions (6–7 Dec, no seat limit, free) were missing from /pirtis and /rezervacija because the public read required a capacity. They now show as free-registration sessions with the /renginiai registration form. Next: merge, deploy, one test registration; the open-day description says until 23:00 but the session ends 22:00.

**Phone gate live only (2026-11-30, ADR-0157): MERGED to main (PR #187).** The "Praleisti telefono patvirtinimą (tik testavimui)" button and its server path are gone; every public booking needs the Twilio SMS code. Owner: delete `PHONE_VERIFICATION_SKIP` from Vercel (Production and Preview), then merge and redeploy (without build cache if the button still shows). Not checked: a real SMS on production (Twilio keys are live-only). Optional later: a migration dropping the unused `record_skipped_phone` function.

**Footer newsletter (2026-11-30, ADR-0156): MERGED to main (PR #186).** Site form → Omnisend contacts API (subscribed + consent, tags `newsletter`, `source: website footer`). Needs `OMNISEND_API_KEY` with Contacts write in Vercel. Next: merge, then one real signup on the live site and check the contact in Omnisend.

**Omnisend popup design (2026-11-30, ADR-0155): MERGED to main (PR #185).** The form itself (layout, sizes, side image v4) is already live in Omnisend; the Termina font and phone sizing arrive with the merge. Checked on a dev server at 1440 and 375 px.

**Omnisend "Pirtis 10%" signup popup (2026-11-30, ADR-0154, PR #184): ENABLED in Omnisend (form `6b0d77d4ff4f6c9041ffb193`); the site code that loads Omnisend after marketing consent is MERGED to main (PR #184).** It only loads once `NEXT_PUBLIC_OMNISEND_BRAND_ID=67febf30b7f0a3dba06381d9` is set in Vercel (owner) and the site is redeployed; every visitor then sees the cookie banner again (`CONSENT_VERSION` 3). Checked on a local dev server with the id: no Omnisend before consent; after "Priimti visus" the popup shows after 10 s at 1280 px (coral panel) and 375 px (panel hidden, aubergine background). Not checked: a real signup end to end. **Open:** create discount code `PIRTIS10` (sauna, 10 %) or change it in the form; an earlier test draft `6b0d7685ff4f6c9041ffb17a` sits in another Omnisend brand.

**Now (2026-11-30): New Year duplicates cleaned; website → Sirvoy feeds rejected by Sirvoy.**

- **Done:** PR #182 (Sirvoy booking number, ADR-0153) and PR #183 (calendar "+N daugiau" expands) merged and live; Sirvoy → admin sync verified (14 rooms, no errors, 21 bookings = Sirvoy's active list). Sirvoy duplicates 26857–26860 and 26862 cancelled (no guest messages); MM-1118 extended to 2 nights, 140 €, 40 € due.
- **Blocked:** Sirvoy's iCal channel ("Ical (Airbnb)") refuses our 14 room feed URLs: "Given URL is not supported. Try valid iCal provider link." Website cabin bookings therefore still do not reach Sirvoy / Booking.com automatically.
- **Open:** Sirvoy 26851 (Erika, 5 Dec) has no room. Sirvoy asks to accept new Terms by 2026-12-18 (owner).
- **Next:** owner asks Sirvoy support to allow a custom iCal import URL. Until then staff enter website cabin bookings in Sirvoy by hand; to avoid double counting they should use the room the site assigned (see the room feed assignments).

**Session "Visa diena", long description, pinned popup footer (2026-11-29): MERGED to main (PR #180).**

**Sauna session history (2026-11-29): MERGED to main (PR #179).** Istorija tab with past sessions and "Dubliuoti"; copies of past events start with no date.

**Multi-sauna sessions and bookings (2026-11-29, ADR-0151): built on `feat/multi-sauna-sessions`, DRAFT PR, not merged or deployed. Run migration `20261129120000_multi_sauna_sessions.sql` in the Supabase SQL editor first (the connector was down; nothing was applied). Checked: tsc, eslint, vitest, next build; the migration chain plus backfill, per-sauna blocking, the hour after a session, the publish guard and the all-or-nothing staff RPC on a local Postgres 18 with stubs; public /rezervacija and /renginiai in the browser at 1280 and 375 px (live data, old schema: the one live session falls back to the main sauna). NOT checked: the admin dialogs in the browser (no login), a real grouped payment link (live Stripe key). Next: owner applies the migration, ticks the right saunas on the live session placed "Suomiska sauna", creates a session in both saunas and one two-sauna booking, then merge.**

**Omnisend purchase tracking (2026-11-27, ADR-0143): MERGED to main (PR #175), deploying. The Stripe webhook sends paid orders to Omnisend as `placed order` for existing contacts, so campaign revenue shows in Omnisend. `OMNISEND_API_KEY` is set in Vercel (owner). Not yet seen working live. Next: after the deploy, check that the next real purchase appears on that contact's activity and in the campaign report.**
**Omnisend purchase tracking (2026-11-27, ADR-0150): MERGED to main (PR #175), deploying. The Stripe webhook sends paid orders to Omnisend as `placed order` for existing contacts, so campaign revenue shows in Omnisend. `OMNISEND_API_KEY` is set in Vercel (owner). Not yet seen working live. Next: after the deploy, check that the next real purchase appears on that contact's activity and in the campaign report.**

**WAKE Black Friday e-mail (2026-11-27): Omnisend draft 4 is image-based (survives Gmail dark mode), images in `public/email/wake-black-friday-2026/`, merged to main. Tests sent; countdown on dark background in Gmail dark mode unconfirmed. Next: owner reviews the test and schedules the campaign.**

---

**Link-only sauna sessions (2026-11-29, ADR-0152): MERGED to main (PR #178, 635f07b).**

- **Current focus:** a seansas can be "Tik su nuoroda (draugams)": published (blocks saunas, sells tickets) but hidden from every public list by RLS (`events.unlisted`); friends book it from `/rezervacija?veikla=pirtis&seansas=<id>` via `shared_sauna_session`. Unlimited sessions now show their registration count in the admin lists.
- **Done:** migration `20261129150000_unlisted_sauna_sessions.sql` applied by the owner and verified with the anon key. tsc, eslint, 348 tests.
- **In progress:** `database.types.ts` is hand-edited (regenerate when a Supabase connector for Vanduo is available). Admin dialog not browser-checked (login); no real link-only booking tested end to end yet.
- **Next:** owner creates a link-only session and books it from the link to confirm the flow live.

**2026-11-30 (uncommitted):** quad copy says "miško trasa" (no "bekelė") and "po du ant keturračio"; migration `20261130140000_quad_routes_forest_track.sql` waits for the owner.

**Now (2026-11-29): LIVE. PR #177 merged to main (`7a47ffd59`); production checked on www.vanduomarse.lt (new wake title, "Rezervacija" CTA, no long dashes).**
**Now (2026-11-29): owner polish of the booking panels and copy, all uncommitted.**

- **Done:**
  - No long dashes anywhere (ADR-0149).
  - Wake SEO copy ("rato sistema", 8 FAQ).
  - Cabin calendar: house icon with the free count, "Atvyk." / "Išvyk.", the stay price on a hovered departure, and the "Atvykimas / Išvykimas" boxes.
  - Session cells: person icon with the free count, the thin bar, orange at 1-2 left.
  - Preselected first choices on /pirtis (Pirties seansas), /nakvyne and /vandenlentes (WAKE abonementas).
  - Discount code fields always open.
  - Header CTA "Rezervacija".
  - /renginiai cards open an event details popup.
- **Pending for the owner:** run `20261129120000_no_long_dashes.sql` (plus the earlier `20261127140000`, `20261128120000`, `20261128130000`) in the SQL editor.
- **Next:** the owner runs the four pending migrations; then a real booking / Stripe check on production.

**Now (2026-11-28): booking UX Phases 1–4 done, uncommitted.** Phase 4 covered:

- one celebration calculator name and button;
- the /sventes calendar hands its day to the calculator;
- celebration ↔ CIONGO cross-links;
- "Siųsti kitą užklausą".

Open owner decisions are in audit section F. The cabin bed note is now a plain note, not a framed box, without its repeated last sentence. The header "Rezervuok" leads to `/rezervacija` on every page again (owner). On /rezervacija it brings the booking card into view without reloading. Booking steps no longer fold: the owner dropped "Keisti" everywhere (ADR-0148, supersedes ADR-0146). Every option stays in view with the chosen one highlighted, and later steps still wait for the earlier choice. The sauna "Trukmė" tiles fill the panel's width (uncommitted). No booking tile cuts a word in half any more (2026-11-29): the sauna "Pirtis", wake "Tipas" and cabin "Tipas" stack where the panel is too narrow (checked at 375 / 768 / 1024 / 1280 px, uncommitted).

Phase 3: Phase 3 covered:

- dates "lapkričio 29 d.";
- "žm." counts;
- "tu" everywhere;
- Rezervuoti / Pirkti / Siųsti užklausą;
- one booking contact on every screen;
- formatted amounts.

Earlier phases: (ADR-0147, audit in `obsidian/frontend/ux-audit-2026-11-28.md`). Phase 2 brought the same controls everywhere:

- the "Žmonių" stepper;
- the month calendar with "Laisva / Pilna" for cabins too;
- cabins type-first on /rezervacija;
- greyed-out days without a session;
- "Ką rezervuoji?" then "Tipas".

Phase 1 was:

- **/rezervacija:** books one thing per visit, with nothing chosen at the start.
- **Summary:** one summary and one "Rezervuoti" button everywhere; card or cash is chosen in the checkout; no phone dock.
- **/nakvyne:** a count stepper.
- **Navigation:** the header "Rezervuok" scrolls to the page's own panel; the celebration pages have their own calculator; quad tour events register in place.

Open:

- **Phases 2–4.**
- **Owner decisions in audit section F:** the WAKE pass sold at two prices during Black Friday, the old `/keturraciai` page and embeds still selling, coupons not accepted at checkout, hidden pages still linked.

The wood-fired sauna's 25-guest migration appears applied (both pages show "Iki 25 žmonių").

**Copy rule (2026-11-28):** never "ežeras" on the site; the water is a pond: "vanduo / vandens telkinys" (blue, very clean, checked by ecology specialists). All 53 mentions replaced, uncommitted.

**Committed 2026-11-28 on `copy/anchor-pramogos`: `48a0eb2b2` (sauna page, CIONGO sync, quad notice, no "ežeras"), on top of `4faa5efc6`; not pushed. Migrations `20261127140000`, `20261128120000`, `20261128130000` still to be run by the owner.**

**After that (2026-11-28):** the /pirtis card "Rezervuoti …" buttons work on phones (committed `2e5f58385`). 1 / 0 day cells committed `48c10c7e2`, briefly replaced by a single "Laisva" (`aa549b60d`), then restored (owner, uncommitted); month calendars on phones also get 16 px day numbers and a corner "today" dot. /pirtis H1 is now "Pirties nuoma Kaune ir pirties seansai su pirtininku" (uncommitted). CIONGO package panel: separate "Pirtyje žmonių" and "Nakvos žmonių" counts price the sauna and cabins; the calendar shows directly; bigger switches (`Switch size="lg"`); package tiles with the text at the top, the price at the bottom and the info icon on the title line; one "Tipas" icon (four squares) on every booking panel; picking a package folded the tiles into the chosen one with "Keisti" (ADR-0146, later dropped everywhere by the owner, ADR-0148); `ChoiceStep` on every booking panel keeps later steps hidden until the earlier choice; /rezervacija's quads tab shows the same package panel as the quads page, with its price and request in the right-hand panel; shorter 2-day notice ("kad spėtume susiruošti"); the info popup shows the same card as "Paketai" (`CiongoPackageCard`) (uncommitted).

**Sauna page, latest (2026-11-28):** "Pirtys" opens with a "Priepirtis ir bendros erdvės" card (same layout as the saunas; four points, birthdays included, the water folded into the lounge point; basketball only in the lead / tags / FAQ), then the two saunas; FAQ has a birthday question. The booking panel shows the month calendar directly (no "Pasirink datą" step, no Juosta / Kalendorius switch). Locked steps show a red hint under the missing step ("Pirmiausia pasirinkite tipą / pirtį"). The next-month-from-the-25th opening was reverted. The Tvarkaraštis calendar has no Juosta / Kalendorius switch either. Next: the owner runs `20261128130000_sauna_names.sql` (25 guests), then commit.

**Sauna page update (2026-11-28, later, uncommitted):** audit fixes done (Informacija without sauna rows, CIONGO wood price = rate + master, panel order from DB, short search title via `metaTitle`, wording). 7 more photos added (16 in the gallery, a "Bendros erdvės" card with photos). Sauna phone fixed to +370 640 57 504. Open for the owner: run `20261128130000_sauna_names.sql` (25 guests for the malkinė + descriptions); sauna-specific reviews.

**Sauna page (2026-11-28, uncommitted):** /pirtis now separates "Lietuviška malkinė pirtis" (GROM 80) and "Panoraminė elektrinė pirtis" (HUUM HIVE) in a new "Pirtys" section (`SaunaRooms`), with SEO copy and FAQ from the owner's presentations and 4 new wood-fired photos. These two names are used everywhere, the CIONGO packages included (internal keys unchanged). The DB names are already updated (checked 2026-11-28); still open: the owner confirms `max_party` 25 for the wood-fired sauna (DB says 20). The Tvarkaraštis has a "Privati pirtis / Pirties seansai" switch; a picked private day fills the booking form (ADR-0145). "Tipas" has its own icon (four squares), "Pirtis" keeps the waves. The private calendar shows per day a bold-outline flame (Lucide flame via `components/flame-icon.tsx`, malkinė) and a bold-outline lightning; the sauna cards use the same flame and a leaf for the benches (elektrinė) row with Laisva / Užimta.

**Current focus (2026-11-28): the CIONGO quads page (/keturraciu-nuoma), worked on locally with the owner.**

- **Branch:** committed on `copy/anchor-pramogos` (`7b4272aeb`, not pushed), together with the `#kryptys` → `#pramogos-ir-poilsis` anchor rename (checked with curl on /: the id and both links are there).
- **Packages (7)**, sorted by their "nuo" price: Gimtadienis, Įmonėms, Bernvakaris, Mergvakaris, Draugų savaitgalis (2 nights), Komandos vakaras (quoted for 20, up to 250 guests), then Individualus paketas (optional sauna / dinner / cabins, always last). Every package and the page carry SEO-rich descriptions (full card width).
  - Labels use the SEO wording and the tiles have short descriptions.
  - "Vakarėlis su nakvyne" is removed.
  - Bernvakaris has the terrace / sauna-lounge food line and optional cabins.
- **Booking panel:** people (5–30) and quads (1–2 per quad, 5–15) are counted apart.
- **Photos:** package cards open with a photo carousel (16:7 on desktop, the hero's height; 16:9 on phones); 14 new CIONGO photos, 27 in the gallery; gallery arrows evenly 12 px from the corner on every service hero.
- **Programs:** draft programs for Bernvakaris and Mergvakaris; the multi-day program has day headings.
- **Audit fixes:** meta and FAQ updated (6 questions); Komandos vakaras takes up to 250 guests; Mergvakaris priced from the wood-fired sauna; Draugų savaitgalis at the weekend sauna rate.
- **Komandos vakaras runs:** up to 30 ride at once; bigger groups ride in up to 3 runs. The panel has a "Reisų" stepper (default from the guest count), and every run is priced.
- **2-day notice (ADR-0143):** quad tours and CIONGO requests start the day after tomorrow. UI done; migration `20261128120000_quad_tour_lead_days.sql` NOT applied (run after `20261127140000`). Uncommitted.
- **CIONGO calendar sync (ADR-0144, interim):** built by reading their public Odoo calendar, cached 30 min; tours show "Pilna" when CIONGO is booked out. The tour calendar runs to 1 May 2027 (`QUAD_TOUR_BOOK_UNTIL`). Later: replace with their API or iCal. Uncommitted.
- **Still open (owner):** CIONGO-specific reviews (Atsiliepimai shows generic park reviews); vague "Apranga" and the "išvyka iš Vanduo Marse" sentence; how many guests the cabins hold (overnight is offered per person for up to 250).
- **Checks:** tsc, eslint and 297 tests pass; browser-checked at 1283 / 375 px.
- **Next:**
  - owner confirms the cabin arrival / departure times (assumed 17:00 / 12:00) and the draft programs;
  - commit and push on their word;
  - owner runs the quad-tour migration and switches the page on.

**CIONGO tour + packages, quads page, coupons title, footer (2026-11-27, ADR-0141 / ADR-0142): PR #172 MERGED to main (`b74322264`) and LIVE (Vercel production success; /kuponai shows "dovanų kuponas", /kontaktai shows marketingas@; /keturraciu-nuoma answers 404 because the page is switched off in /admin/puslapiai). One tour (Midi) 80 € / 72 € from 10, max 15 customers, 2 guide quads from 11; "CIONGO keturračiai" naming. /keturraciu-nuoma: panel offers only the five packages ("Tipas" tiles with info popups; request = inquiry with sauna choice, 5–15 people, optional cabins, date with Laisva / Pilna); Paketai section as event-style rows (photo, tag, program, line prices, "nuo" price, "Rinktis"), cheapest first; no Tvarkaraštis, no tour row in Kainos. Footer bottom bar is logo + copyright; new Marketingas contact (footer, /kontaktai); tighter help contacts. Checked: tsc, eslint, 291 tests, browser at 1067 / 375 px; no real inquiry sent. Open: migration `20261127140000_quad_tour_group_rules.sql` NOT applied (live prices stay 79 € per quad, no 15-quad / guide rule in the DB until the owner runs it); the quads page is still switched off in /admin/puslapiai.**

**Pass checkout copy and mobile order (2026-11-27): PR #171 MERGED to main, deploying. New "Mokėti dalimis" wording; price card above the form below `lg`. Browser-checked at 375 / 768 / 1280 px.**

**Meta Schedule for sauna bookings (2026-11-27, ADR-0140): PR #170 MERGED to main, deploying. Sauna bookings (private and sessions) send Meta `Schedule` instead of `Lead`; paid sauna bookings also send `Schedule` beside `Purchase`; event enquiries stay `Lead`; GA unchanged. tsc, eslint, 256 tests; not browser-checked (needs a real booking). Next: PR, merge, owner watches Events Manager for `Schedule`.**
**Mokėjimas dalimis for the WAKE season pass (2026-11-27, ADR-0139): built on `feat/wake-pass-part-payment`, DRAFT PR, not merged or deployed. Run migration `20261127130000_plan_pass_part_payment.sql` in the Supabase SQL editor before merging (the connector was down; nothing was applied). Checked: tsc, eslint, vitest, next build, SQL lifecycle on a local Postgres with stubs, public buy form in the browser up to (not including) payment. NOT checked: a real Stripe deposit/balance payment, the e-mails, the admin drawer in the browser (no login). Next: owner applies the migration, review, test one split purchase in Stripe test mode (deposit, balance link, refund of each half), merge.**

**Black Friday (2026-11-27): LIVE and working. The owner ran the SQL (constraints no longer pin 10 %, PR #167 holds the migration); the home hero says "Iki gruodžio 1 d. ... 20 % ... mokėk dalimis" (PR #166, deployed). Open: the code `WAKEBLACKFRIDAY2026` is valid until 2026-11-29 (extend to 2026-11-30 in /admin/nuolaidos to match the copy); paying in installments is promised but NOT built (checkout charges the full price). Next: build installments (half now, rest by link e-mail + SMS on April 17, season May 1, unpaid balance leaves the pass inactive and the deposit is kept; all passes incl. Black Friday).**
**URGENT (2026-11-27): Black Friday purchases fail in the DB while the code is 20 % (constraints pinned 10 %). Fix: migration `20261127120000_wake_black_friday_any_percent.sql` on branch `fix/black-friday-db-percent`, to be run in the Supabase SQL editor; or set the code back to 10 %. Next after that: installment payments for passes (owner's rules: half now, rest by link e-mail + SMS on April 17, season May 1, unpaid balance leaves the pass inactive and the deposit is kept; all passes incl. Black Friday).**

**Google Tag Manager (2026-11-27, ADR-0138): on branch `feat/google-tag-manager`, PR to open. Needs `NEXT_PUBLIC_GTM_ID=GTM-5KK2VHQS` in Vercel (Production and Preview) before it does anything; consent asked again for everyone (version 2). Next: owner adds the variable, merge, check the banner and gtm.js live.**

**Black Friday page fix (2026-11-27): LIVE. PR #163 merged (`35fcee4a0`), production deploy succeeded; www.vanduomarse.lt/registracija/wake/black-friday returns 200 with −20 % nuo 750 € and Apmokėti 600 €, the home hero shows −20 % NUO 750 €. The percentage now follows /admin/nuolaidos. Campaign valid until 2026-11-29.**

**Calculator page, camps, multi-select venues, header nav, cabin bed notice (2026-11-26, ADR-0127 to ADR-0130): LIVE. PR #159 merged (`5ea8b26ad`), Vercel production deployment succeeded; checked on www.vanduomarse.lt: `/skaiciuokle` 200 with the tabs, `/nakvyne` has the bed FAQ. Pending: the `stovykla` row of `event_presets` is not in the live DB (the Supabase MCP here is read-only); the owner adds it in /admin/kainos (label "Stovykla", 0-0 per guest, 30 adults, sort 5) or runs migration `20261126120000_event_preset_stovykla.sql`; until then the camp type is not listed. cubic's ~30 review comments on PR #159 were not triaged. Next: add the camp type, check the camp flow live, triage the cubic comments.**
**Hide a service page (2026-11-26, ADR-0137): MERGED to main (PR #162, merge `bb1e56b`), deploying. PRs #160 and #161 (owner requests, Erdvės renginiai) were merged earlier the same day. /admin/puslapiai → each tab has a "Rodomas svetainėje" switch; a hidden page 404s and leaves the header/menu, home tiles, footer, /kainos and sitemap. Migration `20261126170000_page_content_hidden.sql` APPLIED. Nothing is hidden yet. Next: the owner switches off the pages they want (e.g. Keturračiai) once the deploy is live.**
**Renginiai in Erdvės (2026-11-26, ADR-0136): committed and pushed to PR #160 (`feat/owner-requests-2026-11-26`). An event can pick an erdvė and then occupies it for its duration; hires and other events cannot overlap (DB triggers, migration `20261126160000_event_space.sql` APPLIED). /admin/erdves: tabs Renginiai / Nuomos + spaces card. tsc, eslint, 252 tests, build pass. Browser-checked logged in (1280 px and 375 px): tabs, "Naujas renginys" preselects a space, Vieta follows the space, Trukmė 180; a renginys on top of a real hire (Restoranas, 4 Dec 19:00) is refused with the hire named; nothing saved. Not tried: actually saving a space event, and a hire refused because of an event. Next: owner creates a real renginys in a space, then merge PR #160.**
**Owner requests 2026-11-26 (ADR-0131 – ADR-0135): draft PR from `feat/owner-requests-2026-11-26`, not merged. All 8 items of `TASKS.md` built. Applied to the live DB: `20261126100000` (bookable until + shortest-season pricing), `20261126120000` (session pirtininkas), `20261126130000` (spaces), `20261126140000` + `20261126150000` (outbound Sirvoy room feeds); both cabin types now "Rezervuoti galima iki" 2027-05-01 (the deployed main build does not know it yet: website requests with a night from 1 May are refused by the database with a generic error until this PR deploys). NOT applied, owner must confirm: `20261126110000_stay_season_nesting.sql` (allows a Christmas season inside the winter season; until then the admin explains the refusal). Checked: tsc, eslint, vitest, build; feed route with curl (404 / 200 / valid iCal); /nakvyne and /rezervacija show 0 free cabins from 1 May. Not checked: every admin screen (no login), Sirvoy accepting the feed. Next: owner confirms the season migration, pastes the 14 room addresses into Sirvoy (/admin/namukai → "Svetainės rezervacijos į „Sirvoy“"), tries /admin/erdves, a session with a pirtininkas and a nested season; then merge.**
**Calculator page, camps, multi-select venues, header nav, cabin bed notice (2026-11-26, ADR-0127 to ADR-0130): PR #159 (`feat/calculator-camps`), merged with current `main` (DB event types, seasonal stay prices); tsc, eslint, 231 tests and `next build` pass; CI running. NOT YET: migration `20261126120000_event_preset_stovykla.sql` (adds the `stovykla` row to `event_presets`) is not applied, so the Stovykla type is not listed until it is; a test inquiry from the calculator was not submitted. Next: apply the migration (owner's OK), check the camp flow on the preview, merge.**

**Calculator date is an arrival-to-departure range like the stay booking, the groups are tabs. Calculator page now styled like the reservation page (card left, photo + estimate panel right; uncommitted after 88f1bc667). New calculator page: multi-select venues and camp type (2026-11-23, ADR-0128/0129/0130), on `main` locally, uncommitted, nothing pushed. `/skaiciuokle` is a standalone page again: choices on the left (`CalculatorGroups`, all groups open), sticky live price + breakdown + inquiry form on the right, fixed total bar on phones (`CalculatorPage`). Same pricing as `/sventes`; the redirect is removed, the header link points here, sitemap and `llms.txt` updated. tsc/eslint clean, browser-checked at 1280 and 375 px, no console errors. Cabin bed rule (double beds only, never split into two singles; upper floor only in four-person cabins) is shown everywhere cabins are picked or described (`BedNotice`). Calendar days show Laisva/Užimta for cabins for the chosen group, and a camp's group is capped by the beds (40 now). Camp (Stovykla) is the first type and its own five-chapter flow (activities list, sauna days, no drinks or service fee): days, dome 100 €/day, meal counts (weekend package 81 €/person); the priespirtis space and other camp prices are still owner input. Open question: the restaurant card says nuo 1 500 € (`cardFrom`) but the estimate adds the 500 € rent to the 1 500 € minimum bill. Venue cards (price always "nuo X €", minimum bill on the capacity line) are single-column rows with an equal fixed-square thumbnail (112 px desktop, 96 px phone; the thumbnail opens the details dialog, no separate link) (`SPACE_PHOTOS` in `space-photos.ts`; some covers repeat until dedicated photos exist). Question order is now guests -> space -> date (open calendar) -> optional event type. Before a date is chosen the estimate prices rents as a range over weekday/weekend. Venues are multi-select (rents add up, one minimum bill, one fee; 181 tests). Per-space availability in the calendar is NOT built: no data model for which space an event or booking occupies (needs an owner decision and a migration). Not checked: 768/1024 px, submitting an inquiry (writes to the DB). Also uncommitted from earlier: Black Friday moved last in the nav, dropdown caret padding fix (see ADR-0127 for the `xl` nav). Local dev: `pnpm` is not installed, use `dev-next` in `.claude/launch.json` (uncommitted). Next: iterate on the page design with the owner, commit, decide on pushing, and decide whether the `/sventes` panel stays.**

**Current state (2026-11-24): everything below from today is merged to `main` and deploying, nothing in progress. PR #154 cabin summer booking (350 days) + seasonal stay prices (ADR-0126; migrations `20261124120000_stay_type_seasons.sql`, `20261124130000_save_stay_type.sql` applied). PR #155 "Visa diena" in the admin sauna booking form. PR #156 and #157 Būsena removed from every admin creation form (booking, quad rental, quad tour, event space); all create Patvirtinta. None of the admin changes is browser-checked (login); public `/nakvyne` summer dates were. Next: the owner adds the summer season at `/admin/namukai` (a fixed date range, not yearly) and a full-day price per sauna at `/admin/pirtis`, then tries one booking of each.**

**Event types editable (2026-11-19, ADR-0125): PR #151 (`feat/admin-gemini-agent`). Migration `event_presets` applied (seeded with the 8 old types). `/admin/kainos` → "Renginio tipai". Public calculator browser-checked after a dev-server restart (all 8 types listed, picking one works); the admin card is not (login). Next: try the card, commit.**

**Event-space bookings (2026-11-19, ADR-0124): PR #151 (`feat/admin-gemini-agent`). Migration `space_bookings` applied to the live DB. Calendar → Nauja rezervacija → Erdvės: several spaces, name, surname, phone, price. Not browser-checked (login); no payment link, no edit yet. Next: try it, commit.**

**Cabin prices by length of stay (2026-11-19, ADR-0123): PR #151 (`feat/admin-gemini-agent`). Migration applied to the live DB (project-3); existing prices unchanged (all three tiers = old price). Next: owner enters real 1 / 2 / 3+ night prices at `/admin/namukai`; commit. Not browser-checked: the admin dialog (login).**
**Points spending (2026-11-19, ADR-0122): built on `feat/points-spend`; migrations APPLIED (live DB) before the code is merged, harmless until the checkout sends points. Reservation checkout can pay part with points; verified with rolled-back SQL only, NOT with a real Stripe session or a logged-in browser. Plan orders do not take points yet. Next: PR, Stripe test-mode checkout with points (amount, webhook paid, expiry release, refund), then plan orders.**

**Points / kreditai phase 1 (2026-11-19, ADR-0121): PR #147 open (`feat/points-credits`). Both migrations (`20261119120000_points_credits.sql`, `20261119140000_points_integrity.sql`) are APPLIED to the live DB before the code is merged, so the earn triggers already write permanent ledger rows on real paid online reservations and plan orders; the earn rule has been checked with rolled-back SQL only, not with a Stripe test payment. Plan-order earning has no staff/needs-review guard because plan orders only come from the online flow. Next: browser-check admin and /paskyra, Stripe test-mode earn once, review, merge; then phase 2 (spend at checkout).**

**Public page speed (2026-11-19, ADR-0118): implemented on branch `perf/public-pages-isr` (worktree `_worktrees/vanduomarse-perf`), not committed or pushed. Service pages and home are ISR (5 min) with live availability from `/api/availability`; fra1 region, q75 images with long cache, no link prefetch, title suffix fix. Next: commit + PR, confirm the Supabase region matches fra1, re-check `x-vercel-cache` and TTFB after deploy. Not done: proxy site-gate fetch per request, `/renginiai` stays dynamic.**

**"Pridėti rezervaciją" on an event's sheet (2026-11-18, ADR-0115): merged (PR #140). `EventSheet` has a new "Pridėti rezervaciją" button (next to "Redaguoti renginį", hidden for quad tours) that opens `NewBookingDialog` already on that event's ticket form via a new `initial.eventId` — no need to re-pick the date and event through step 1. Wired in all five `EventSheet` call sites (`EventsView`, `CalendarView`, `BookingsView`, `BookingCalendarTab`, `useSaleDetails`). tsc, eslint, 174 tests; browser-checked on `/admin/rezervacijos` (opened a past Pirties seansas' sheet, clicked the button, landed on its ticket form) — not submitted. Next: none.**

**SMS on staff payment links + empty-day quick-create (2026-11-18, ADR-0117): on PR #142 (`9f8428d`), review fixes pushed. An unpaid staff-entered booking/rental/ticket now texts the Checkout link alongside the e-mail (skipped silently without a phone). An empty day in the month calendar's "Kalendorius" now opens "Nauja rezervacija" on that date on a plain click (a day with entries still just selects, unchanged); fixed a stale pre-ADR-0114 guard that silently fell back to today for a past `initial.date`. tsc, eslint, 174 tests; browser-checked (empty day → dialog on the right date; a day with entries → still just selects, no dialog). Next: watch PR #142 CI/merge. "Siųsti nuorodą" (resend) still only re-sends by e-mail, not SMS.**

**Discount code / custom price on "Nauja rezervacija" (2026-11-18, ADR-0116): LIVE on PR #141, CI running, Auto-fix watching, review fixes pushed (6-table `max_uses` count, category-aware service, pending-safe field). "Kita kaina, €" shows for event tickets too; "Nuolaidos kodas" checks a code live, for the sauna slot / stay / ticket kinds. Server re-validates and re-prices through `lib/admin/discount-code.ts`. Next: watch PR #141 CI/merge. Not built: showing the stored discount in the admin UI; quad rental/tour dialogs.**

**Past-date "Nauja rezervacija" + two admin UI fixes (2026-11-18, ADR-0114): LIVE on PR #139 (`bbd7e1a`), CI running, Auto-fix watching. Staff can now pick a date before today in step 1 and add an unpaid ticket to a pirties seansas that already happened, with the usual Stripe checkout link e-mailed exactly as for a future one — nothing server-side cared about the date, so only the two client date pickers and the schema's past-date check were loosened. Also fixed: (1) the full-day sauna length showed as "12 val." instead of "Visa diena" in the Trukmė dropdown (`booking-when-fields.tsx` wasn't using `hoursLabel()`); the option itself was always there and correctly priced, only visible from a 10:00 start as the sauna's own pricing rule says; (2) Apžvalga's sidebar/bottom-nav link showed active on every admin page, not just itself — `isActiveHref`'s prefix match treated `/admin` as a prefix of every other page's path; now it only matches itself exactly. Checked the notification badges while at it: already correctly scoped to unresolved items and already live via Supabase Realtime (ADR-0082) — no change needed. Also found (pre-existing, unrelated, left alone): a "Recoverable" hydration-mismatch warning on Apžvalga's sidebar link on `/admin`, reproduces with or without this fix, self-heals, root cause not found. tsc, eslint, 174 tests; browser-checked all three fixes (past seansas with real places left and the unpaid note; Suomiška sauna 10:00 start showing "Visa diena" at 400 €; Užklausos now highlights instead of Apžvalga on /admin/uzklausos) — nothing submitted (live Stripe key). PR #138 had already merged by the time this landed, so it opened as a new PR rather than reopening #138. Next: watch PR #139 CI/merge (Auto-fix is on it). Quad rental/tour dialogs still refuse a past date (out of scope).**

**Staff payments round 2 (2026-11-18, ADR-0113): BUILT on the same branch/PR #138 (migration `20261118120000_staff_payment_followups.sql` APPLIED): resend / copy link / mark paid in the sheets of unpaid staff-entered bookings, tickets and rentals, and the payment fields on quad rentals and tours. tsc, eslint, 173 tests; SQL lifecycle tested in a rolled-back block; the booking sheet buttons browser-checked (no button pressed: live Stripe key). NOT tested: sending the e-mail, a real link or a real mark-paid. Quad dialogs not browser-checked. Review fixes pushed (cancel releases the link, paired-columns migration `20261118130000` applied, 174 tests). Next: wait for PR #138 CI, merge, then one real pass with a test address.**

**Admin payment on new reservations (2026-11-18, ADR-0112): BUILT, NOT committed, merged or deployed (migration `20261118090000_staff_payments.sql` is APPLIED to the live DB). "Nauja rezervacija" has Apmokėjimas (Sumokėta / Nesumokėta) and Mokėjimas (Grynais / Kortele); unpaid creates a 24 h Stripe Checkout link and e-mails it (e-mail required). tsc, eslint, 166 tests (new `lib/staff-payment.test.ts`); the form was browser-checked signed in (both states, nothing saved). NOT tested: a real submit, the link e-mail or a paid Stripe event (live key locally: never complete a checkout here). Next: PR, merge, then one real unpaid booking with a test customer address, pay it, refund it in Stripe. Not built: quad rentals / tours (own dialogs), resend link, mark as paid later.**

**Meta Purchase from the Stripe webhook (2026-11-17, ADR-0111): BUILT on `feat/meta-purchase-webhook`, NOT committed, merged or deployed. A sale reaches Meta's Conversions API from the webhook (all four payment flows) with the browser Pixel's event id, so ad blockers, iOS and closed tabs cannot hide it; consent, `_fbp`, `_fbc`, IP and user agent are saved in the Checkout Session metadata when the order starts. Tested with mocks (new tests), NOT with a real paid event. Next: PR, merge, then watch the first real paid order in Events Manager (a "Server" Purchase deduplicated against the browser one). Possible follow-ups: build fbc/fbp ourselves when the Pixel is blocked, an anonymous external_id.**

**Cookie banner modal (2026-11-17, ADR-0110): LIVE: PR #134 merged and deploying. The banner is full width and blocks the page (backdrop, inert page, scroll lock) until the visitor chooses; `/privatumo-politika` is exempt so the policy can be read first. Browser-checked on desktop and phone; tsc, eslint, 139 tests. Live now: the WAKE pass purchase (with the discount-code link and a Black Friday menu item, PR #133) and the Next.js 16.4.6 security update. Still open: one real paid test purchase (code e-mail, Kodai attach, refund) and a review of the active discount codes in /admin/nuolaidos (a broad code makes a 750 EUR pass nearly free).**
**Meta matching on checkout events (2026-11-17, ADR-0107 amendment): BUILT on `feat/meta-checkout-contact`, PR open, not merged or deployed. The email, name and phone typed into the plan pass form, the coupon order form and the WAKE coupon dialog are sent with the InitiateCheckout (Pixel advanced matching + hashed server copy), only with marketing consent, never on a Purchase, never to GA. Verified: the real Pixel sends `ud[em]` (hash), `ud[fn]`, `ud[ln]`; 148 tests. Dataset `692740430324066` confirmed for the Pixel and the Conversions API. Next: merge, then read match quality in Events Manager after real visits. Possible follow-ups: the same for the enquiry (Lead) forms, an anonymous `external_id` cookie.**

**WAKE passes without registration (2026-11-17, ADR-0109): LIVE. PR #131 merged (`4291696`) and deployed; the live /registracija/wake/black-friday serves the "Perku sau / Perku draugui" form. Migrations `20261117180903`, `20261117183124` and `20261117183602` are applied. Buying needs only name + e-mail; the webhook issues a code; staff attach it in /admin/apyrankes -> Kodai to a customer with a finished registration. Checked: tsc, eslint, build, 139 tests; the SQL lifecycle incl. refund paths in rolled-back transactions; the form up to the Stripe redirect; the Kodai tab and redeem dialog signed in. NOT checked: a real paid purchase end to end. Next: one test purchase on the live site (pay, code e-mail, attach in Kodai), then refund it in Stripe. Local `.env.local` has the LIVE Stripe key: never complete a checkout locally. Not built: the friend redeeming on /paskyra, server-side rider search for the Kodai picker (the admin store loads only the newest 1000 riders), a shared Stripe-session helper.**
**Admin menu (2026-11-17): Vandenlentės is a plain link to /admin/apyrankes and "Apyrankių skenavimas" (was Instruktorius, route `/admin/instruktorius`) is its own row; the Skenavimas tab on /admin/apyrankes is removed; the till always shows Bilietai / Abonementai / Įranga (empty note when a category has no active plans; all ticket plans were switched off in the DB). Merged to main through a PR.**

**Next.js security update (2026-11-17): 16.4.2 → 16.4.6 plus `experimental.agentUpgrade: "security"`, merged in PR #125. Build, tsc, eslint, 116 tests passed. Deploys with main.**

**Meta Pixel + Conversions API (2026-11-17, ADR-0105/0107): LIVE with the new Pixel. Vercel has the new Pixel id and token; the production JS has the new id (old blocked 1436419551457404 gone). On vanduomarse.lt after "Priimti visus" the Pixel loads, `_fbp` is set, and PageView + ViewContent reach Meta. Not yet seen: InitiateCheckout / Purchase (need one real or test purchase) and the server copy in Events Manager. Next: one test purchase, check both events and the "Server" source in Events Manager.**

**Campaign conversions (2026-11-16, ADR-0106): Black Friday / plan pages send view_item + ViewContent after consent; checkout and purchase carry the discount code as `coupon`. PR open from `feat/campaign-conversions`. Next: GA key event `purchase`, Meta custom conversion on Purchase with coupon WAKEBLACKFRIDAY2026.**

**Meta Pixel (2026-11-16, ADR-0105): BLOCKED BY META. The code is live (Pixel id 1436419551457404 and GA id in the deployed JS; `.env.local` has the Pixel id too) and fbevents.js loads after consent, but Meta locks the Pixel (`prohibited_pixels_1436419551457404`) and logs "[Meta pixel] 1436419551457404 is unavailable. Go to Events Manager to learn more", so no event is sent (0 events, no `_fbp`), on vanduomarse.lt and on localhost. Not a domain ban (`prohibitedSources` is empty) and not bot blocking. Next: owner opens that Pixel in Meta Events Manager / Business settings and clears the restriction (or uses another Pixel id). GA works on production (`page_view` reached Google).**

**WAKE Black Friday (2026-11-16): code on main (3043725) and its migration now APPLIED (the code `WAKEBLACKFRIDAY2026` was missing, so the page refused buyers). The code has no end date: deactivate it in /admin/nuolaidos when the campaign ends. Next: one test purchase at /registracija/wake/black-friday.**

**Pirtys admin layout (2026-11-16): side cards sit beside the sessions only from `xl`; fixes the squeezed Pirtininkai / Priedai column. Browser-checked at 4 widths; PR open from `fix/sauna-admin-layout`.**

**Event sale price (2026-11-16, ADR-0104): "Akcijos kaina" on events and on sauna sessions without a program price (program sessions take the program's price, no sale field); `events.regular_price` APPLIED; PR #116. Public strike-through not browser-checked yet. Next: put one session without a program on sale and look at /rezervacija and /renginiai.**

**Google Analytics events (2026-11-16, ADR-0103): BUILT, not yet deployed or seen in GA. `lib/analytics.ts` sends `generate_lead` / `begin_checkout` / `purchase` / `sign_up` only after analytics consent; wired into every request form, the three Stripe redirects and the three paid return pages. tsc, eslint, 87 tests clean. Not browser-checked (GA id is only in Vercel, so the banner does not show locally). Uncommitted on `main` together with the Sirvoy live-state notes. Next: commit and merge, redeploy production, accept cookies, make a test request, look in GA Realtime, then mark the events as key events in GA.**

**Inquiries list (2026-11-16): /admin/uzklausos is a Klientai-style list (status filters, search, table; row opens the panel) instead of the drag board. Browser-checked; in PR #113.**

**Sale origin (2026-11-16, ADR-0103): Apžvalga Pardavimai marks each sale Internetu / Admin and filters by it. Browser-checked; merged in PR #112.**

**Duplicate sauna session (2026-11-16): "Dubliuoti" in /admin/pirtis Seansai opens the new-session form pre-filled from the chosen one. Form pre-fill browser-checked; saving a copy not tried. Next: duplicate one, change the date, save.**

**Booking.com / Sirvoy sync (2026-11-16, ADR-0102): LIVE. PR #114 merged and deployed, `CRON_SECRET` set, the route answers 401 without the secret and 200 with it. All 14 room feeds are saved and read without errors (2-12 blocks each, 2026-12-05 to 2027-08-29); `stay_occupancy()` shows the nights sold out (25-26 Jun 2027 all 14 rooms). Not yet checked in the browser: the Booking.com entries on Kalendorius and a sold-out night on /rezervacija. Known limit: the feed cannot tell a Booking.com booking from a front-desk booking or a closure, yet the calendar labels every block "Booking.com". Next: eyeball one known booking, decide whether to relabel blocks as "Sirvoy", confirm the 15-minute schedule runs (Vercel Cron Jobs tab or cron-job.org).**

**GlobalSearch effect error (2026-11-14): scroll effect changed to a block body; error not reproduced, fix unverified (may be stale HMR). Next: hard-reload /admin and press ⌘K; if the error persists, dig further.**

# Current status — vanduomarse-redesign

**Booking chooser (2026-11-14, ADR-0100): the staff booking form starts with the day's options (events and sauna sessions with places, cabins, quads, private saunas) and no default; staff can add event/session tickets. No migration. None of today's UI work is browser-checked (chooser, global search, customer suggestions, renginiai rows, till payment step). Staff quad tours (Mini/Midi/Maxi, min quads, gear) now work like /rezervacija (ADR-0101). Past days are blocked in the booking form. Next: walk through each once; quad tour departures still have no staff booking path.**

**Global search (2026-11-14, ADR-0099): header search palette (⌘K) over customers, reservations, rentals, tickets, events, coupons, inquiries. Also new today, none browser-checked: new-booking customer suggestions, renginiai row details, till payment step (ADR-0098). Next: try each once.**

**New-booking customer suggestions (2026-11-14): typing a name or phone in the manual booking form suggests existing customers and fills name/phone/e-mail; renginiai rows open details; till payment step (ADR-0098). None browser-checked. Next: try the new-booking form with a known customer and save.**

**Till payment step (2026-11-14, ADR-0098): after the scan the Pardavimas dialog asks Kortele / Grynaisiais; stored on `purchases.payment_method` via `set_purchase_payment` (migration APPLIED, verified in SQL). Not browser-checked. Next: sell a test plan end to end and look at the method in Klientai.**

**Plan assignment fixed (2026-11-14): all writes to `riders` were failing with 42501 (`private.norm_phone` not executable by `authenticated`); migration `20261113230006` APPLIED, verified in SQL. Next: assign a plan in Pardavimas (existing rider and new guest) and edit a rider in Klientai in the browser.**

**Pardavimas tabs (2026-11-14): flat row Bilietai / Abonementai / Įranga (no Plaukimas parent); Planai is a 4-column card grid, still grouped under Plaukimas (ADR-0097). Not browser-checked. Next: open both screens once.**

**Planai cards (2026-11-14): the plan catalogue is a 4-column card grid (`PlanCard`); plan tabs are Plaukimas (Bilietai / Abonementai) and Įranga (ADR-0097). Not browser-checked. Next: open Planai at three widths.**

**Plan tabs (2026-11-14, ADR-0097): Abonementai is now a sub-tab of Plaukimas (Bilietai / Abonementai) in the till and the catalogue; UI only. Not browser-checked. Next: open Pardavimas and Planai once.**

**Plan categories (2026-11-14): bracelet plans now only Plaukimas / Įranga / Abonementai; migration APPLIED. Not browser-checked.**

**Remove inquiries (2026-11-13, ADR-0095): trash on Užklausos cards and a button in the panel, confirm dialog; accepted inquiries must be released first. tsc/eslint clean, not browser-tested. Next: delete a test inquiry; try an accepted one (should refuse).**

**Pay on site confirms at once (2026-11-13, ADR-0092): cash bookings need an account with an SMS-confirmed phone and are `patvirtinta` on filing (`confirm_cash_request`, migration APPLIED). tsc/eslint/tests clean; not browser-tested. Next: book a pay-on-site test as an email-only account (add phone, then book) and as a phone account; check status in admin and the SMS.**

**Housekeeping (2026-11-13, ADR-0091): admin actions split into `app/admin/actions/*.ts`, Vitest (`pnpm test`, 40 tests) for cancel policy / refunds / sauna pricing / occupancy / notify `settle`, `.gitignore` for tool dirs. Committed on `refactor/split-admin-actions` (not pushed). tsc/eslint/test/build pass; admin screens not clicked through. Next: log into /admin and open bookings, events and riders once; push and PR.**
**Held spots on sessions (2026-11-13, ADR-0090): staff can set aside places on a limited event (sauna session) without a booking, from the event panel stepper ("Užimta rankiniu būdu"); the site, checkout and capacity check count them as taken. Migration `20261113105915_event_held_spots.sql` APPLIED and verified (rolled-back test: 20 places, 4 held: a 17-person ticket refused, 16 accepted; held above free refused; unlimited event cannot hold). On branch `feat/event-held-spots` in worktree `../vanduomarse-held` (not merged); tsc/eslint clean; the stepper UI is NOT browser-checked. Next: try it on a real session, then PR + merge.**

**Remove cancelled requests (2026-11-13, ADR-0089): "Pašalinti" on cancelled bookings / rentals / tickets, guarded server-side (cancelled only; paid online needs a recorded refund). tsc/eslint clean, not browser-tested. Next: try it on a cancelled test booking and on a paid-but-unrefunded one (should refuse).**

**Admin notification bell (2026-11-13, ADR-0088): bell with popover in the admin header, live through Supabase Realtime (`staff_notifications`, migration `20261113011243_staff_notifications_feed.sql` APPLIED, verified); fed by `lib/notify.ts` (new requests, payments, payments to check, double payments, customer cancels) and the coupon / plan payment handlers; per-role visibility by RLS, per-staff read marker, toast on arrival. Browser-checked with test rows (removed): badge, popover, live arrival. Not yet seen from a real booking/payment. Uncommitted. Next: make a 1,50 € test booking and watch the bell; commit.**

**Motion pass (2026-11-13): scroll-spy `SectionTabs` on service pages (browser-checked), plan-line and booking-done enter motion (not yet seen). All uncommitted together with the branded emails, dropdown and footer-star tweaks. Next: click through a booking, check tabs at 375 px, commit.**

**Customer cancel + refund (2026-11-13, ADR-0087): /paskyra shows "Atšaukti rezervaciją" on each open request; paid ones are refunded through Stripe when cancelled 24 h or more before the start, otherwise the customer is asked to call; staff get an SMS/e-mail. No migration. tsc/eslint clean, rule tested; the button and a real refund NOT tested in a browser (needs a signed-in customer). Next: sign in as a customer, cancel an unpaid and a paid test booking, check the refund in Stripe and the staff message.**

**Footer star (2026-11-13): rotates 180° on hover of the "SUSITINKAM MARSE" word (CSS only). Uncommitted with the branded-email and dropdown tweaks; not browser-checked.**

**Header dropdown colour (2026-11-13): `NavDropdown` list is `text-dust` so items show on the ink panel; browser-checked on /kuponai, uncommitted. Next: commit it with the header work.**

**Branded emails (2026-11-13): all notification emails share `lib/email/layout.ts`; customer booking mails have an "Atšaukti rezervaciją" button to /paskyra (unpaid-only cancel exists there). Uncommitted (with a `text-dust` tweak to the header dropdown list), not sent for real. Next: test payment email in Gmail; decide on a cancel flow for paid bookings.**

**Header dropdown + sticky tabs (2026-11-13): dropdown links to /pirtis, /nakvyne, /keturraciu-nuoma, /vandenlentes; service-page tabs sticky (pushed 16ba0ca); duplicate-key fix in `nav-links.ts` uncommitted. Next: commit it, browser-check both at 375 / 768 / 1440 px.**

**Staff notification e-mails + service topics (2026-11-13, ADR-0086): `/admin/pranesimai` recipients can have a phone, an e-mail or both, and topics now include Pirtis, Keturračiai, Nakvynė; migration `20261113004919_notification_recipient_emails.sql` APPLIED and verified (rolled-back test of routing/constraints); dialog browser-checked (layout, validation), uncommitted on `main`, tsc/eslint clean. Next: add real recipients at /admin/pranesimai and watch a real booking e-mail; add `marketingas@` as a recipient if it should keep getting copies.**

**Footer + stay cards (2026-11-13): footer spacing/underlines merged in PR #100; `StayUnitCard` stepper and button inline with space between (uncommitted, not browser-checked); stay options grid is now three columns. Next: check both at 375 / 768 / 1440 px, commit the stay card change.**

**Header reservation dropdown (2026-11-13): "Rezervacija" opens a list of Pirties seansai / Privati pirtis / Nakvynė / Keturračiai / Wake (desktop dropdown, mobile menu sub-links), deep-linking into /rezervacija; branch `feat/header-reservation-dropdown`, uncommitted, browser-checked. Next: review, commit, PR.**

**Cookie consent (2026-11-13, ADR-0085): banner, settings dialog and opt-in GA4 / Meta Pixel are in, off until `NEXT_PUBLIC_GA_MEASUREMENT_ID` and `NEXT_PUBLIC_META_PIXEL_ID` are set; uncommitted on `main`, tsc/eslint clean, checked with fake IDs only. Next: create the GA4 property and Pixel, add the IDs (`.env.local`, Vercel), accept in a real browser and confirm events.**

**Storefront check (2026-11-13): all public pages, booking tabs, form validation, API guards and Supabase logs checked, no errors; one fix: the test-only skip-verification button wraps so the pirtis/miegas/keturračiai embeds no longer overflow at 375 px (uncommitted on `main`). Next: the 1,50 € test payment (read the SMS and e-mail); watch the slow `realtime.list_changes` query after the realtime publication.**

**Staff paid notification (2026-11-13, ADR-0084): SMS, e-mail and push now include customer name, phone, e-mail, each request (date, time, people, price) and discount code; migration `20261112223203_paid_staff_details.sql` APPLIED; on branch `feat/paid-notification-details`, uncommitted; tsc/eslint clean, not yet seen from a real payment. Next: make a 1,50 € test payment and read the SMS and e-mail.**

**Page content editor (2026-11-13, ADR-0083): owner-only `/admin/puslapiai` edits texts, info boxes, FAQ and photos of the public service pages; migration `20261112221321_page_content.sql` APPLIED; public merge verified with a temporary row (removed), the editor UI not browser-checked, uncommitted. Next: try it signed in as owner (edit, upload, restore defaults); then extend to the home page, /renginiai and /kontaktai texts.**

**Apyrankės Klientai tab (2026-11-13): `/admin/apyrankes?tab=klientai` lists customers with a plan or plan purchase (`CustomersTab`, filters Visi / Aktyvūs planai / Abonementai); tsc/eslint clean, uncommitted, not browser-checked. Next: check at 375 / 768 / 1024 px signed in; decide whether subscriptions need expiry dates (plans have none, so "active" = has a current plan).**

**Registration draft (2026-11-12): `/registracija` step 1 is remembered in `sessionStorage` between visits (`lib/registration-draft.ts`), cleared on success; tsc/eslint clean; merged in PR #89 and checked in the browser (type, leave, come back: fields and phone country restored).**

> [!info] How to use this note
> The **live snapshot** of the project. Read it first when a session starts; rewrite
> it (don't append) whenever the state changes. History belongs in [[session-log]]
> and [[changelog]], not here.

**WAKE season pass as bracelet plan + account registration view (2026-11-13, ADR-0080): in PR `feat/wake-pass-plan-purchase`; migrations `20261112151712/151909/152204` APPLIED to the live DB; nothing tested end to end (register + Stripe test payment still to do).**

**Live admin updates (2026-11-13, ADR-0082): in PR `feat/admin-live-updates`; migration `20261112171854_realtime_admin_tables.sql` APPLIED to the live DB (13 tables published). Not tested with a live event.**

**Last updated:** 2026-11-13 (auto-confirm + detailed paid SMS, ADR-0079, branch `feat/auto-confirm-paid-sms` in a separate worktree, uncommitted, migration `20261112145736` not applied; browser-Back release on branch `fix/release-on-browser-back`, uncommitted; payment-release hardening on branch `fix/payment-release-hardening`, uncommitted; PR #48 open: cancelled Stripe payments free their slots at once, ADR-0077; coupon work and abuse guards are merged and live)

**Current focus / next:** merge PR #48 after a real test (reserve a sauna slot, click back on Stripe, confirm the slot is free again); then a Stripe test-mode coupon purchase (card 4242) and both inboxes; confirm `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `COUPON_FROM_EMAIL`, `PHONE_VERIFICATION_SECRET` in Vercel. Migrations are applied by the assistant without asking (memory note `apply-migrations-without-asking`). Nothing from today is browser-checked.

**Date-strip tiles (2026-11-13): wide `DayCell` tiles are `w-18` (was `w-14`); uncommitted, not browser-checked.**

**BookingHeader intro (2026-11-13): `max-w-xl` removed from the intro paragraph (shared by booking pages); uncommitted, not browser-checked.**

**Min charge (2026-11-13): totals under 0,50 € are blocked in the checkout dialog and on the server (Stripe minimum); uncommitted, not browser-checked.**

**Discount code in checkout dialog (2026-11-13): field shown again (flag removed); uncommitted, not browser-checked.**

**Birth date inputs (2026-11-13): rider registration (`/registracija`) uses year / month / day number fields (`BirthdateInput`) instead of the calendar popover; tsc/eslint clean, uncommitted, not browser-checked. Next: check at 375 px (autofill, auto-advance, error).**

**Coupon Stripe payment (2026-11-13, ADR-0075): code done in the working tree, tsc/eslint clean; migration `20261112141742_coupon_stripe_payment.sql` APPLIED to the live DB and verified. Code uncommitted/undeployed; not tested with a real Stripe payment.**

**/paskyra pay/cancel unpaid (2026-11-13): code done in the working tree, tsc/eslint clean, not browser-checked.**

**Coupon emails (2026-11-13, ADR-0074): code done in the working tree (uncommitted), tsc/eslint clean; migration `20261112141141_coupon_recipient_email.sql` APPLIED to the live DB and verified. Code still uncommitted/undeployed; no real email sent yet.**

**Gift coupons without phone verification (2026-11-13, ADR-0073): code done in the `main` working tree (uncommitted), tsc/eslint clean; migration `20261112140716_coupon_orders_no_phone_verification.sql` APPLIED to the live DB and verified. Not browser-checked, no test order submitted; the code must be deployed before the live form stops asking for a code.**

**Quad tours at any time, min 5 quads (2026-11-12, ADR-0071): branch `feat/quad-anytime-booking` (stacked on PR #32): departures removed from the admin and the booking, starts come from the free fleet; tsc/eslint clean, checked at 390 px. Migration `20261111222115_quad_tours_any_time.sql` (grant to anon/authenticated, `min_units` 5) APPLIED and verified; a real test booking has not been submitted yet.**

**Quad route tiles (2026-11-12): `QuadRoutePicker` above the date on the quad booking (/keturraciu-nuoma, /keturraciai, /rezervacija); tsc/eslint clean, checked at 375/1280 px up to the empty-day message; the start-time card needs real departures (none yet). Uncommitted, on `feat/sauna-duration-table` with the sauna work (separate files).**

**Sauna full-day prices (2026-11-12, ADR-0066 addendum): branch `feat/sauna-duration-table`: owner's sheet (2/3/4 h + Visa diena, weekday and Fri–Sun) APPLIED to the live DB (migration `20261111220026`), `/pirtis` Kainos table built from the DB rows, one-row duration tiles, Laikas select fix; tsc/eslint clean, checked at 375/1024 px; NOT committed or pushed yet.**

**ATV booking (2026-11-12, ADR-0070): branch `feat/atv-booking-ui`: route cards on live departures embedded on /keturraciai; checked with fake departures; NO real departures exist, staff must add them in /admin/keturraciai before tours can be sold.**

**Rest of front-updates (2026-11-12): branch `feat/front-updates-rest` stacked on #29: sauna session cards + auto-select, cabin free/total counts; not ported on purpose: ATV preview checkout, Finnish tariff tables, private start-time grid, header calculator-link removal.**

**/rezervacija rework (2026-11-12, ADR-0069): branch `feat/rezervacija-rework`, "Tipas" chips + the service booking forms; tsc/eslint clean, checked at 375 px, no booking submitted; not committed/PR yet unless noted below. Original branch tip kept locally as `front-updates-original`.**

**front-updates (PR #27, 2026-11-12): rebased onto `main`, build/tsc/lint pass, overflow fix on `/rezervacija`; its migrations `20261111211012_wake_season_passes.sql` and `20261111211026_private_event_calendar.sql` are APPLIED to the live project and verified (2 coupon products active; `events.calendar_private` + `private_event_dates()` readable by anon, 0 private rows yet). Open: merge PR #27 (not merged), then browser-check checkout and the celebration calendar with a real private date. The migration files live on that branch, not on `main` yet.**

**SEO launch pass (2026-11-12): FAQPage/BreadcrumbList/ContactPage JSON-LD, `/pirtis` meta description, `/netrukus` title; on branch `feat/seo-launch-fixes`, uncommitted, `tsc`/eslint clean. Owner to do: submit sitemap in Search Console/Bing, Google Business Profile.**

**Favicon (2026-11-12): new badge icon in `app/` (`icon.svg`, `icon.png`, `apple-icon.png`, `favicon.ico`); uncommitted, not checked in a browser tab.**

**Admin "Svetainė" (2026-11-12, ADR-0068): owner-only switch for the coming-soon gate at `/admin/svetaine`; code done, `tsc`/eslint clean. migration `20261111204051_site_settings.sql` APPLIED and verified (1 row, ON, RLS on, anon can read). Follow-up `20261111204155_site_settings_grants.sql` (drops the anon UPDATE and authenticated INSERT/DELETE table grants; RLS already blocks them) APPLIED and verified. Deploy the code so the proxy uses the table; not browser-checked.**

**Pirtininkai (2026-11-12, ADR-0067): admin card + storefront picker done, `tsc`/eslint clean; migration `20261111184608_sauna_masters.sql` APPLIED (verified); not browser-checked, not committed. Deploy together with the code: the live site is on the old code.**

**Sauna pricing per length (2026-11-12, ADR-0066): code done, `tsc`/eslint clean; migration `20261111182918_sauna_duration_pricing.sql` APPLIED to the live database (verified). Still to do: browser-check /pirtis, /rezervacija, /admin/pirtis at 375/768/1024 px and place one test booking before merging; the live site runs the old code until then, so its pirtis booking will fail against the new columns.**

**Admin Renginiai (2026-11-12): tickets section removed; bulk select + "Ištrinti pasirinktus" in the events table; tsc/eslint clean, not browser-checked.**

**Admin label (2026-11-12): `/admin/keturraciai` "Parkas" tab and fleet card renamed "Inventorius" (`?tab=inventorius`); `tsc` clean, not browser-checked.**

## Current focus

**Composition and load pass (2026-11-12, ADR-0065): `Stepper`/`ServiceSchedule`/`EstimateSummary` split into explicit variants, lazy home drawers, `/rezervacija` streamed behind `Suspense`, `React.cache` on public readers; `tsc`, eslint and build clean, checked in the browser at 375 px; uncommitted. Open: `Suspense` on `/[service]`, dark/compact stepper not compared by eye, design-tell cleanups (numbered `01 /` labels) left as a brand decision.**

**Supabase hardening (2026-11-12, ADR-0064): migration `20261111174736_security_hardening.sql` applied and verified; not committed. Open: leaked-password protection (Auth dashboard), re-run `/registracija` once.**

**SEO follow-up (2026-11-11): main landmark and skip link on inner pages, security headers; committed on `fix/seo-a11y-headers`, not pushed. Still open: thin-page copy, About page, CSP, image weight, `SITE_GATE` off at launch.**

**SEO pass (2026-11-11, ADR-0063): metadata helper, JSON-LD, /kontaktai, /privatumo-politika (draft text), footer links, llms.txt; uncommitted, production build passes, not checked by eye. Prod is still behind `SITE_GATE` (503 + noindex): turn it off at launch.**

**my_riders account phone (2026-11-11): migration `20261111230000_my_rider_account_phone_plain.sql` written after a second security review, applied, verified and merged to `main` (PR #19).**

**my_riders exact phone match (2026-11-11): migration `20261111171939_my_rider_exact_phone.sql` written after a security review, applied and verified; `my_riders()` now matches normalised phones exactly.**

**Sidebar badges (2026-11-11): count badges now vertically centred on lg rows; uncommitted, not browser-checked.**

**Admin sidebar alignment (2026-11-11): top four items merged into one group to even out spacing; uncommitted, not browser-checked.**

**Admin sidebar (2026-11-11): Kuponai now after Kainodara under Nustatymai; uncommitted, not browser-checked.**

**Admin sidebar (2026-11-11): Nuolaidos now after Kainodara under Nustatymai; uncommitted, not browser-checked.**

**Admin sidebar (2026-11-11): Kalendorius now after Užklausos, above Paslaugos; uncommitted, not browser-checked.**

**Admin sidebar (2026-11-11): Užklausos now sits after Klientai (above Paslaugos); uncommitted, not browser-checked.**

**Admin sidebar (2026-11-11): group renamed Paslaugos; Klientai moved right after Apžvalga; uncommitted, not browser-checked.**

**Program tile price (2026-11-11): smaller, medium weight; uncommitted, not browser-checked.**

**Rider picker (2026-11-11): e-mail shown under the name and searchable in the "Esamas naudotojas" dropdown; my_riders migration applied; uncommitted, not browser-checked.**

**Vandenlentės tab on /paskyra (2026-11-11, ADR-0062): built, uncommitted, not browser-checked. Migration `20261111170411_my_riders.sql` applied and verified.** Next: check with a rider's email or phone.

**Add phone on /paskyra (2026-11-11): SMS-confirmed flow built; uncommitted, not run end to end.**

**Quote popup close button (2026-11-11): moved to top-right; uncommitted, not browser-checked as a customer.**

**Pasiūlymai badge (2026-11-11): "Gauta" removed; only "Priimta…" shows once accepted; uncommitted, not browser-checked.**

**Pasiūlymai details popup (2026-11-11): quote cards on /paskyra open a popup with the full quote; `my_inquiries()` widened and applied; uncommitted, not browser-checked as a customer.**

**Inquiry-sent modal (2026-11-11): success dialog after the calculator form is sent; uncommitted, not browser-checked.**

**Estimate summary weights (2026-11-11): bold group headings and prices; uncommitted, not browser-checked.**

**Calculator form prefill (2026-11-11): signed-in customers get email / phone / name filled in; uncommitted, not browser-checked.**

**/paskyra tabs (2026-11-11, ADR-0061): Visi / Pirtis / Namukai / Keturračiai / Pasiūlymai built, uncommitted, not browser-checked. Migration `20261111165418_my_inquiries.sql` applied and verified.** Next: sign in as a customer and check each tab.

**/paskyra (2026-11-11): visible "Rezervacijos" heading removed from the reservations list; uncommitted, not browser-checked.**

**Menu account button (2026-11-11): "Mano paskyra" button under the big links in the hamburger menu; uncommitted, checked at 375 px.**

**Open-menu header (2026-11-11): nav links and close button use ink text on the coral panel; uncommitted, not browser-checked.**

**Calculator card controls row (2026-11-11): top border and padding removed; uncommitted, not browser-checked.**

**Inquiry-hold migration applied (2026-11-11) to the live project and verified; accepting an inquiry is untested end to end.** Next: accept a test calculator inquiry (cabin + sauna with start hour, program, extras), confirm `/rezervacija` shows them taken and Atlaisvinti frees them, regenerate `database.types.ts`.

**Calculator sauna extras (2026-11-11): Pirtininkas toggle removed, real priedai selectable per sauna and held on accept; uncommitted; the migration is applied.**

**Calculator sauna programs (2026-11-11): programs selectable per sauna and held on accept; uncommitted; the migration is applied.**

**Calculator real saunas (2026-11-11, ADR-0060): one card per active sauna with start hour; accepting an inquiry books them with the cabins; uncommitted; migration applied.**

**Calculator card controls (2026-11-11): stepper and button inline; uncommitted, not browser-checked.**

**Calculator WAKE cards (2026-11-11): both now have descriptions to match Pirtis / Keturračiai; uncommitted, not browser-checked.**

**Accept calculator inquiries (2026-11-11, ADR-0060): code built on `main`, uncommitted, not browser-checked; migration applied.** Until the owner applies it to the live project, the accept button fails. Next: apply the migration (verify the project ref), regenerate `database.types.ts`, accept a test inquiry, then check `/rezervacija` shows those cabins as taken and Atlaisvinti frees them.

**Namukai admin (2026-11-11, ADR-0059): built on `main`, uncommitted, public pages checked at 375 px, `/admin/namukai` not browser-checked (needs owner login).** Owner manages cabin sizes / camper pitches; public booking and the calculator now read `stay_types`. Next: sign in as owner, add / edit / hide a type, confirm it shows on `/rezervacija?veikla=nakvyne`; place one test stay booking; check the calculator drawer cabin cards.

**Food tab hover (2026-11-11): active tab in `food-section.tsx` keeps `text-dust` on hover; uncommitted, not browser-checked.**

**Apžvalga rework (2026-11-11): built on `main`, uncommitted, not browser-checked.** `/admin` is now only the Pardavimai section with the category tabs, three stat cards (coupons excluded from revenue) and the table; rows open drawers or pages. Next: sign in and check 375 / 768 / 1024 px; confirm the coupon rule.

**Design docs (2026-11-10): `obsidian/frontend/design-brief.md` and a root `DESIGN.md` (zero-slop-design plugin, draft, lint valid) written; docs only, no code changed.** Decisions: four Termina weights; admin dark mode exists (ADR-0008). `review-design-md` done and its defects fixed (lint valid). Decided: coral buttons take dark text (`#171317`); The coral `Cta` now uses `text-on-rust` (new `--on-rust` token, uncommitted, not browser-checked); every other ink-on-coral surface now uses it too (menu panel, ticker, hero sticker, all-in band, TOP badge, coral hovers); only the booking-tabs count badge (`text-foam`) is left. Weights note in `design-system.md` fixed. Drift check on `/` (1280 px): 6 of 8 values match; band text fixed in `DESIGN.md`. The running dev server on :3000 serves CSS from before `--on-rust` (coral buttons show dust text there until it restarts). Design checks in place (`pnpm design:check`, 0 errors; CI not wired, needs approval); focus rings are full opacity and coral-ink on light surfaces (5.1:1); focus on ink bands is unmeasured and input borders are unverified. Big Shoulders removed (ADR-0057); the coming-soon wordmark is unchecked visually. Next: restart `pnpm dev`, browser-check the coral surfaces at 375 / 768 / 1024 px, decide the booking-tabs badge, then `/zero-slop-design:review-design-drift` and browser-check.

**Staff SMS recipients (2026-11-10, ADR-0056): built on `main`, uncommitted, not browser-checked; migration `20261110140000_notification_recipients.sql` applied by the owner and verified on the live DB (RLS on, anon cannot execute `staff_notify_phones`, service role can).** `/admin/pranesimai` (owner-only) manages phone numbers and their topics; staff SMS use them and fall back to `STAFF_NOTIFY_PHONE` until the list has an active number. Next: browser-check at 375 / 768 / 1024 px, send one test booking.

**Quad tour departures (2026-11-10, ADR-0055): migration applied to the live DB and verified, types regenerated; code built on `main`, uncommitted, not browser-checked.** The storefront offers no tour dates until departures are added per tour type in the Turai tab. Next: add departures, browser-check /keturraciu-nuoma, /rezervacija and the admin, one Stripe test booking.

**/pirtis Tipas from admin saunas (2026-11-10): built on `main`, uncommitted, not clicked through.** The booking widget lists the active saunas plus a sessions chip instead of hard-coded types.

**Kalendorius page (2026-11-10): built on `main`, uncommitted, not browser-checked.** `/admin/kalendorius` shows events (seansai, žygiai, renginiai) as cards with seats taken, beside bookings (sauna, stays, quad rentals), in one month grid with type filters and a day agenda; an event opens `EventSheet` with its own tickets and confirm/reject actions. Diena / Savaitė / Mėnuo tabs switch the layout. Right-clicking a day offers new booking / seansas / renginys on that day. Linked from the sidebar and Apžvalga. Next: browser pass at 375 / 768 / 1024 px as staff.

**Sauna sessions tab (2026-11-10): built on `main`, uncommitted, not browser-checked.** `/admin/pirtis` Programos card has Programos / Seansai tabs; sessions are created there (`SaunaSessionsList`, `EventDialog presetCategory`).

**Hourly quad rental on `/keturraciu-nuoma` (2026-11-10): built on `feat/quad-tour-products`, browser-checked to the checkout dialog on live data, not pushed.** Switch between guided tours and "Nuoma valandomis" (the admin Parkas fleet); `/rezervacija`'s quad tab still shows only tours.

**Payable quad tours (2026-11-10, ADR-0053): built end to end on branch `feat/quad-tour-products` (database part is LIVE; code committed locally, not pushed).** The quad tour flow now books and pays through the shared checkout dialog; browser-checked to the dialog, never submitted (the local `.env.local` has the live Stripe key). Live database now has `quad_tour_routes` / `quad_tour_accessories` / `create_quad_tour_rental` (applied with `supabase db query --linked`; never `db push`). Admin cards for routes, gear and the cancellation line are in /admin/keturraciai -> Parkas (not browser-checked). The booking-confirmed screen padding is fixed for inline panels. Still to do: push + PR, an admin browser pass, and one real paid test booking against Stripe test mode.

**Klientai "Rolė" tab (2026-11-09, ADR-0051): merged (PR #16), not browser-checked.** Owner-only tab on `/admin/klientai/[id]` to make a customer an admin (Savininkas) or give them a permissions role; the customer is matched to a staff login by email, or a login is created with a one-time temporary password. Needs a browser pass as owner (customer with/without email, with/without an existing login) at 375 / 768 / 1024 px.

**Service pages merged (2026-11-09): reviewed, builds clean, not browser-checked.** The `codex/service-pages-and-site-feedback` branch (public `/pirtis` and other activity pages via `app/[service]/page.tsx`) was reviewed and merged. Six owner follow-ups are listed in the top `session-log.md` entry: coupon single-use copy vs partial balances, hard-coded quad prices on `/keturraciu-nuoma`, the new `RESERVATION_PHONE`, the in-code sauna rename, unverified reviews, and the removed Miegas/Boardsports contacts.

**Price unit moved inside the input; a few more row titles bumped to Medium (2026-11-09): built, uncommitted.** From two more screenshots (Renginiai table, Kainodara's Erdvės price rows): new `UnitAmountInput` (`components/admin/unit-amount-input.tsx`) puts the unit text (€, €/asm., min. sąsk. €, …) inside the amount field itself instead of as a separate line under the label, used by `PriceGroupForm` and `SaunaRatesFields`. Also caught a few more `font-normal` title spots the first sweep missed: `EventsView`'s event/ticket row titles, and the customer-name line atop `BookingSheet`/`InquirySheet`/`CouponSheet`/`RentalSheet`. `tsc`, full-repo `eslint` and `next build` clean. **Not yet re-screenshotted.**

**"Laimėta"/"Prarasta" inquiry statuses removed (2026-11-09, ADR-0047): live on Supabase, uncommitted.** The owner asked to drop the won/lost filter chips from `/admin/uzklausos`; checked live data first (every inquiry was `nauja`, zero used either value), then narrowed the `inquiry_status` Postgres enum itself rather than only hiding the chips — `InquirySheet`'s status dropdown shares `INQUIRY_STATUS` with the chips, so a UI-only hide would've left the statuses settable with no way to filter back. Migration `20261109142104_drop_inquiry_won_lost.sql` applied live via the Supabase MCP; `InquiryStatus`/`INQUIRY_STATUS`/`INQUIRY_TONE`/`setInquiryStatus` narrowed to match; `database.types.ts` regenerated. `tsc`, full-repo `eslint` and `next build` clean. **Not yet browser-checked.**

**Admin-wide `font-medium` pass on row titles (2026-11-09): built, uncommitted.** Follow-up to the Termina weight fix below — from two more screenshots (Pirtis Programos, Kainodara Erdvės/Maitinimas), swept every `text-sm font-normal` item-title spot in `components/admin/` (~19 files: price/sauna-rate row labels, program/sauna/upsell/quad-type/coupon-product/plan card item names, Overview's row titles and KPI labels, rider documents/activity rows, three fieldset legends, three sheet subsection headers) to `font-medium`, leaving meta/secondary text (prices, dates, counts) at `font-normal`. `tsc`, full-repo `eslint` and `next build` clean. **Not yet re-screenshotted.**

**Termina Medium/SemiBold added (2026-11-09): built, uncommitted.** The admin UI only ever had Regular (400) and Bold (700) Termina to work with — `app/layout.tsx`'s `localFont` call only listed those two `.otf` files, and `design-system.md`/`globals.css` both had stale comments claiming that's all that exists. The owner actually has the full family licensed locally (`~/Desktop/termina/`: Thin/ExtraLight/Light/Regular/Medium/Demi/Bold/Heavy/Black). Added `app/fonts/Termina-Medium.otf` (500) and `Termina-SemiBold.otf` (600, from `Termina-Demi.otf`) as two more `localFont` weights — `font-medium`/`font-semibold` now render real faces everywhere, not a Regular/Bold stand-in. Applied `font-medium` to `StaysStrip`/`QuadsStrip`'s resource labels (the exact spot the owner flagged from a screenshot of the new Kalendorius tab) so date/label/count read as three distinct weights instead of flat. `tsc`, full-repo `eslint` and `next build` clean. **Not yet re-screenshotted** to confirm it actually reads better now. The other five weights (Thin/ExtraLight/Light/Heavy/Black) are sitting in `~/Desktop/termina/` unused — only added what was asked for.

**Pirtis/Namukai/Keturračiai grouped into expandable sidebar domains (2026-11-09, ADR-0046): built, uncommitted, not browser-checked (localhost still 431s, see Environment).** Follow-up to ADR-0044's flattening — the owner felt it still wasn't clear where Pirtis/Namukai/Keturračiai's calendar vs. settings lived, sketched a sitemap, and confirmed via `/plan`: a nested/expandable sidebar, keep the one shared Rezervacijos calendar (no per-resource grid), Valdymas = each resource's existing settings page. `admin-nav.ts`'s `ADMIN_NAV` is now `(AdminNavItem | AdminNavDomain)[]`; Pirtis/Namukai both expand to a "Kalendorius" child pointing at `/admin/rezervacijos?view=kalendorius`, each also a "Valdymas" child (`/admin/pirtis`, `/admin/kainos`); Keturračiai expands to "Nuoma / Žygiai" (`/admin/keturraciai`) and "Valdymas" (`/admin/keturraciai?tab=parkas`, `QuadsView` now reads `?tab=`). New `flattenNav`/`isActiveHref` helpers; `AppSidebar` renders domains with a hand-added `components/ui/collapsible.tsx` + the sidebar's existing unused `SidebarMenuSub` primitives. `KlientaiView`'s activity chips now sync to `?activity=`; each domain's settings page got a small "Žr. klientus →" link. Re-read `admin-nav.ts`/`permissions.ts` fresh before editing since ADR-0045's Instruktorius work was landing in the same files concurrently — no collision, ADR bumped to 0046. `tsc --noEmit`, full-repo `eslint` and `next build` all clean. **Needs:** a staff browser pass (expand/collapse, auto-expand on the active route, deep links land on the right tab, mobile flat list, Klientai chips reflect `?activity=`) at 375/768/1024 px — blocked on the same `localhost:3001` HTTP 431 issue (stale dev cookies) that's blocked every browser check this session; asked the owner to clear site data for `localhost` there.

**Instruktorius — bracelet check-in/out scanning (2026-11-08, ADR-0045): built end to end, live on Supabase, uncommitted, not browser-checked.** New `/admin/instruktorius` page for instructor staff: scan a rider's bracelet (the same `ScanTarget`/`useCardScanner` infra as Apyrankės) to toggle them in or out of the water, and see a live "Šiuo metu vandenyje" list of everyone currently out with a ticking elapsed time (new `useElapsed()` hook). New `instruktorius` permission (own nav row under Pardavimai, deliberately separate from `apyrankes` so an instructor role can't also sell plans/edit the catalogue). New server action `scanRiderSession` (`app/admin/actions.ts`) resolves the scanned card through `rider_cards`, then opens a session if the rider has none running or closes the open one if they do. Migration `supabase/migrations/20261107221748_instructor_sessions.sql` (new `rider_sessions` table, the `instruktorius` permission id, its RLS policies) **applied directly to the live "Vanduo" project** via the Supabase MCP, after the owner's explicit go-ahead. `lib/supabase/database.types.ts` regenerated for real (the `create_inquiry.p_date` hand-edit reapplied, per ADR-0042's convention). Security advisor showed no new findings beyond the existing baseline. `tsc --noEmit`, `eslint` and `next build` all clean. **Needs:** assign the `instruktorius` permission to a role (Darbuotojai), then a real browser pass (scan → check-in, scan again → check-out + duration, confirm the live list ticks) at 375/768/1024 px.

**Admin IA flattened per the owner's punch list (2026-11-07, ADR-0044): built, uncommitted, not browser-checked (localhost 431 cookie issue, see Environment).** Sidebar regrouped (`admin-nav.ts`): Klientai group now has a heading, Nuolaidos moved next to Kuponai in Pardavimai, mobile primary tabs now Apžvalga/Rezervacijos/Klientai (was .../Užimtumas). Apžvalga's "Laukia patvirtinimo" now sums pending bookings/coupons/quads/new inquiries (`useNavCounts`' `pendingAll`), also badging the Apžvalga row. Apyrankės → Naudotojai merged into `KlientaiView`/`CustomerPage` (one list, one profile; old `/admin/apyrankes?tab=nariai` and `/admin/apyrankes/[id]` redirect there; `riders-tab.tsx`/`rider-page.tsx` deleted). `/admin/uzimtumas` merged into Rezervacijos as a "Kalendorius" tab (`BookingCalendarTab`, `?view=kalendorius`) plus a new `QuadsStrip` (daily rented quads vs. fleet); old URL redirects, `availability-view.tsx` deleted. `requirePermission` now accepts an array of permissions for these merged pages, so Apyrankės-only/Užimtumas-only roles keep the access they had. `tsc --noEmit`, full-repo `eslint` and `next build` all clean. **Followed by:** the owner's sketched reorganization landed as ADR-0046 (see Current focus) — Pirtis/Namukai/Keturračiai are now expandable domains in the sidebar built on top of this flattening, not a further flattening of it.

**Riders query was silently capped at 1000 rows, newest ones never loaded (2026-11-07): found and fixed, uncommitted.** A new self-registered rider wasn't showing up anywhere in `/admin` (not Apyrankės → Naudotojai, not Klientai) even after a hard refresh — not a staleness issue. `loadAdminData`'s `riders` query (`lib/admin/repository.ts:97`) ordered `created_at` ascending with no `.limit()`/`.range()`; Supabase's REST API caps every response at 1000 rows regardless of table size, and `riders` is 8,957 rows (ADR-0041's Grabby import). Confirmed directly against the live API: `order=created_at.asc` returns rows from 2022 with `Content-Range: 0-999/8957`; `order=created_at.desc` returns today's rows. So the admin dashboard had been silently loading only the **oldest** 1000 riders this whole time — every rider created since partway through the Grabby-import era, including every `/registracija` self-registration, was simply never in the dataset staff could search, full stop, no matter how they refreshed or what they typed. Fixed by flipping to `.order("created_at", { ascending: false })`, and `riders-tab.tsx`'s Naudotojai list now also explicitly sorts newest-first (`.toSorted` on `createdAt`) rather than trusting the incoming order. Also, while looking at a self-registered rider's profile, enlarged the header photo from a 40px circle to a 90×120px (3:4) rounded-lg portrait (`rider-page.tsx`) — a selfie cropped to a tiny circle was unreadable. `tsc`/eslint clean. **This is a stopgap, not the real fix** — bulk-loading all of `riders` into the client store doesn't scale past ~1000 rows either direction; the actual fix is server-side search/pagination for Klientai and Apyrankės's Naudotojai tab, not loading the whole table once at page load (see ADR-0041's addendum). Worth planning as its own piece of work once the current registration feature is settled.

**Public self-registration at /registracija (2026-11-07): built end to end, live on Supabase, uncommitted.** New public route (ADR-0043): a 3-step wizard (`components/registration/registration-flow.tsx`) — contacts (`ContactStep`, RHF + `registrationSchema`) → a required profile photo (`CameraCapture`: live `getUserMedia` selfie with retake, or a file-picker fallback for no-camera devices) → both rule documents (`lib/park-rules.ts`, the owner's full pasted text, verbatim) in a scrollable panel with a consent line and a plain-canvas `SignaturePad` (no library) → `registerRider` (`app/actions/registration.ts`). No SMS/phone verification by the owner's choice — plain Zod validation plus the same honeypot-field convention as the other public forms. Migration `20261107205756_public_rider_registration.sql` **applied directly to the live "Vanduo" project** via the Supabase MCP (owner's explicit go-ahead): `riders.self_registered boolean`, a new `rider_waivers` table, a new private `rider-waivers` Storage bucket (signature PNGs), and two `security definer` RPCs granted to `anon` only (`register_rider_public`, `finalize_rider_registration_public`) — the public write goes RPC → Storage upload (two narrowly-scoped anon insert-only policies) → RPC, never a raw table or bucket write, matching the existing public-write contract (ADR-0010). `/admin/apyrankes` → Naudotojai and `/admin/klientai` show an "Internetu" badge on self-registered riders; the shared `RiderProfileTab` shows a "Taisyklės pasirašytos …" line linking to the signature via a signed URL. `database.types.ts` was regenerated and the project's documented `create_inquiry.p_date` hand-edit (nullable, differs from the generator — see ADR-0042) was reapplied, same as every prior regeneration. `tsc --noEmit`, full-repo `eslint --max-warnings 0` and `next build` all clean. **Owner browser-tested it twice and found two real bugs, both fixed live.** First: the `public rider photo upload` Storage policy's `EXISTS` subquery wrote a bare `name`, resolved by Postgres to `riders.name` (the rider's own first-name column, not the uploaded path) — fixed in `20261107211034`, but didn't actually solve it, since every test rider after that still had no photo _or_ signature. Second, the real blocker: `anon` has no `SELECT` grant on `riders`/`rider_waivers` at all — confirmed by running the check as `anon` and getting `permission denied for table riders`, not an RLS denial — so both upload policies' `EXISTS` subqueries could never see the row no matter how they were written, and had been broken for both files from the very start. Fixed in `20261107212126_fix_rider_upload_privileges.sql`: two new `security definer` helper functions (`rider_awaiting_photo`, `rider_waiver_awaiting_signature`, same pattern as `private.has_permission`) that the two Storage policies call instead of querying the tables directly; verified both return the right answer under `set local role anon`. Also hardened `CameraCapture` while debugging: "Padaryti nuotrauką" now waits for `onLoadedMetadata` before enabling (an instant-too-early capture could silently produce a 0×0 blank photo), a failed capture shows an inline error instead of doing nothing, and the captured frame is now mirrored to match the selfie-view preview. Several test riders from before these fixes (`Rys Gv`, `Rysard Gv` ×5) still have no photo/signature — harmless leftovers, not cleaned up. **Still needs:** one more register-end-to-end pass to confirm the photo and signature now actually land, confirm the rider shows up in Apyrankės/Klientai with the badge, then run Pardavimas → "Esamas naudotojas" end to end to prove the loop the owner asked for closes, at 375/768/1024 px.

**Pardavimas (Apyrankės sales) rebuilt as a per-item cart (2026-11-07): built, uncommitted.** Third iteration of `SalesTab`/`RidePlanPicker` today, replacing the plain "pick one plan, pick one recipient" form: `RidePlanPicker` cards now always **add** a cart line on click (`counts`/`onAdd`, a small badge shows how many times each plan is in the cart) instead of toggling a shared multi-select — the same plan type can go to two different customers in one session. Each cart line is its own `CartItem` (`id`, `planId`, `status: "pending" | "sold"`, `rider`, `cardNumber`) and gets its own "Priskirti klientui" button, opening a `Dialog` with three phases: **pick** (existing rider via `RiderSelect` — selecting one sells that single line immediately with `updateRiderPlan`; or a new guest via `createRider`), **scan** (`ScanTarget` + `bindRiderCard`, or "Praleisti apyrankė" to skip), **done** (confirmation, closes back to the cart). Two follow-ups since: a new guest is now a single "Priskirti kaip naują svečią" button with no name/surname fields (placeholder `Svečias` + random 4-char tag, since the DB requires non-empty `name`/`surname` — rename later from the rider's profile), and `RiderSelect` gained a scan-to-find toggle (tap it, then tap a bracelet; resolves against `riderCards` and selects the matching rider, or shows "nepriskirta" if it has no owner). `tsc --noEmit` and `eslint` (touched files) clean. Not yet browser-checked (same `localhost` limitation noted elsewhere in this file).

**Admin UI polish batch (2026-11-07): uncommitted, not browser-checked.** Several small, independent UI changes landed in the same session, all `tsc`/eslint clean: (1) `AdminPage` (`components/admin/admin-page.tsx`) lost its `mx-auto max-w-7xl` cap — every `/admin/*` screen now fills the full available width instead of centering at 1280px; (2) `/admin/apzvalga` (`Overview`) gained a second KPI row for apyrankės (bracelets bound, active abonementai, total riders, today's bracelet-plan sales); (3) `/admin/klientai` (`KlientaiView`) gained Apyrankės/Namukai/Keturračiai chip filters (multi-select, OR'd), computed client-side from `purchases`/`bookings`/`quadRentals` already in `useAdmin()`; (4) `RiderSelect` (`components/admin/apyrankes/rider-select.tsx`), used by Pardavimas → "Esamas naudotojas", was rebuilt as a `Popover`-based searchable combobox (filter by name/phone, capped at 50 results) since it was previously a plain `Select` rendering all ~8,940 `riders` unfiltered. Note: `sales-tab.tsx` (restyled into a two-column layout as part of this batch, see below) was independently reworked by someone/something else mid-session into a multi-plan-per-sale flow with a scan dialog — that rework is outside what this session authored and should be reviewed before committing. **Resolved:** that was this conversation's own agent, acting on two follow-up requests from the owner in the same session (an in-popup scan-to-assign step, then a per-item customer instead of one customer for the whole sale) — see the cart-based rework entry below; not a rogue edit, no need to revert.

**Collapsed sidebar icon centering fix (2026-11-07): uncommitted.** Follow-up to the label-leak fix below: once labels were hidden, the icons themselves showed flush left instead of centered — `SidebarMenuButton`'s `lg` size variant (`components/ui/sidebar.tsx`) zeroes padding in icon-collapsed mode with no `justify-center` to compensate. Added `group-data-[collapsible=icon]:justify-center` to the shared base class (all sizes, not just `lg`). `tsc`/eslint clean, not yet browser-checked.

**Collapsed sidebar label leak fix (2026-11-07): uncommitted.** The icon-only desktop sidebar (`components/admin/app-sidebar.tsx`) was showing a sliver of each nav item's first label letter poking out next to the icon — the label `<span>`s for nav items and "Į svetainę" were missing `group-data-[collapsible=icon]:hidden` (the header/staff-footer spans already had it). Added it to both. `tsc`/eslint clean, not yet browser-checked.

**Užimtumas calendar: click-to-create, right-click menu, bulk select (2026-11-07): built, uncommitted.** `SaunaGrid` free-cell interaction changed: click now opens `NewBookingDialog` prefilled with that sauna/date/hour (was: toggle closed/open); right-click opens a new `ContextMenu` primitive (`components/ui/context-menu.tsx`) with new-booking/select-cell/close-reopen, and a booked cell's menu has "Redaguoti rezervaciją". Selecting cells (via the menu, then plain clicks) shows a small bulk toolbar to close or reopen the selection — implemented by calling the existing single-cell `toggleBlock` once per selected cell, no new server action. `NewBookingDialog` gained an optional `initial` prefill prop; other call sites (header, bookings list) are unaffected. `tsc`/eslint clean. The Chrome browser tool can't reach this machine's `localhost` (confirmed: `navigate` succeeds but `screenshot`/`read_page` error "Frame with ID 0 is showing error page" even against the project's own dev server on :3001) — only curl-verified that `/admin/uzimtumas` compiles and 307-redirects to `/admin/prisijungti` when signed out. Needs a real staff browser pass.

**Užimtumas section order swap (2026-11-07): uncommitted.** `components/admin/availability/availability-view.tsx` now renders "Nameliai ir kemperiai" (cabin/camper occupancy strip) above the sauna calendar grid, not below — per the owner's request from a screenshot. Not yet checked in a browser.

**Shared `TabsList` height fix (2026-11-07): uncommitted.** `components/ui/tabs.tsx` horizontal `TabsList` now sizes to content (`h-auto`, was fixed `h-11`) and `bg-muted` is on the base class instead of only the `default` variant. This is site-wide (shadcn primitive, used by every `Tabs`), and makes the earlier apyrankes `overflow-y-hidden` workaround on its three horizontally-scrolling `TabsList`s moot — worth removing next time those files are touched, since the pill no longer has a fixed height for content to overflow against. Not yet checked in a browser.

**Klientai — Grabby-parity roadmap, phase 1 (2026-11-07): built end to end, uncommitted.** Compared `app.begrabby.com/dashboard` (the owner's other wake-park admin) against `/admin` and agreed a 6-phase roadmap per ADR-0040's sitemap: Klientai → Analitika → Priežiūra → Operatorius → Kasa (POS) → Nuoma equipment inventory (plan at `~/.claude/plans/purring-greeting-nygaard.md`). Discovered mid-plan that `riders` is already Grabby-imported contacts (ADR-0041, found uncommitted and undocumented), which flipped the original "new `customers` table" plan to reusing `riders` as the one identity anchor instead (ADR-0042). Migration `supabase/migrations/20261107193757_klientai.sql` applied directly to the live "Vanduo" project via the Supabase MCP (owner's explicit go-ahead, after Claude Code's auto-mode production-deploy classifier blocked the first attempt): new `klientai` permission, **additive** RLS on `riders`/`rider_comments`/`rider_documents`/`purchases` + the `rider-photos`/`rider-documents` buckets (existing `apyrankes` policies untouched), nullable `rider_id` on `bookings`/`quad_rentals`/`event_tickets`/`coupons` with read-only `klientai` policies, backfill linking all 12 pre-existing rows to a rider (2 new ones created). While this ran, the real Grabby CSV import (ADR-0041) finished independently, bringing `riders` to 8,945 (8,940 with `grabby_id`) — confirmed unrelated to this migration. **App layer built**: `klientai` entry in `lib/admin/permissions.ts`; `riderId` added to `Booking`/`QuadRental`/`TourTicket`/`Coupon` (`lib/admin/types.ts`, mapped in `mappers.ts`); nine rider actions in `app/admin/actions.ts` now accept either `apyrankes` or `klientai`; new standalone nav item + `AdminNavGroup` (`admin-nav.ts`); extracted `RiderProfileTab`/`RiderDocumentsTab`/`RiderCommentsTab` into a shared `components/admin/rider-profile-tabs.tsx` (used by both `RiderPage` and the new `CustomerPage`, avoiding a second ~150-line copy); new `/admin/klientai` (`KlientaiView`, paginated 25/page like `riders-tab.tsx`, since `riders` is now 8,945 rows) and `/admin/klientai/[id]` (`CustomerPage`: Profilis / Veikla — a unified timeline of purchases, bookings, quad rentals, event tickets and coupons / Dokumentai / Komentarai). `tsc --noEmit`, full-repo `eslint --max-warnings 0` and `next build` all clean. **Not checked in a real browser** (no staff login available in-session) — only verified via curl against the owner's already-running dev server that both routes compile and 307-redirect to `/admin/prisijungti` when signed out.

**Apyrankės — bracelet pass scanning (2026-11-07): built end to end, live on Supabase, PR #14 open.** New `/admin/apyrankes` staff screen (ported from a separate `pass-scanner` prototype, ADR-0038) behind a new `apyrankes` page permission: **Skenavimas** (tap a USB IC/RFID bracelet, resolve rider + plan from data already in `useAdmin()`), **Pardavimas** (pick a plan from a 4-column card grid grouped by category tabs — `RidePlanPicker` — assign to an existing rider or a new guest, bind their bracelet), **Naudotojai** (search, rebind, open a rider's page), **Planai** (CRUD catalogue, grouped into category tabs matching the till: Plaukimas / Įranga / Abonementai / Pramogos / Apgyvendinimas / Parduotuvė / Dubenėlyje). Two migrations **applied directly to the live "Vanduo" project** via the Supabase MCP: `20261107174515_bracelet_passes` (`ride_plans`, `riders`, `rider_cards`) and `20261107180329_rider_profiles` (rider contact fields + avatar, `purchases` sales log, `rider_comments`, `rider_documents`, two private Storage buckets `rider-photos`/`rider-documents` served via signed URLs, ADR-0039). `ride_plans` was reseeded with the real 13-item "Plaukimas" price list from the owner's screenshot, replacing the four placeholder plans. Rider detail is a full page `/admin/apyrankes/[id]` (`RiderPage`, same pattern as `/admin/pirtis/[id]`), not a drawer — Profilis / Pardavimai / Aktyvios paslaugos / Abonementai / Dokumentai / Komentarai + remove-rider. The admin sidebar was regrouped per the owner's dashboard-merge sitemap (ADR-0040): Apžvalga is now its own ungrouped item, and Rezervacijos/Užimtumas/Keturračiai/Kuponai/Apyrankės/Užklausos moved into a new "Pardavimai" section. `tsc`, full-repo `eslint` and `next build` are all clean throughout. **Not checked in the browser** (no staff login available in-session) — only confirmed via curl that the routes compile and correctly redirect to `/admin/prisijungti` when unauthenticated. `next.config.ts` `allowedDevOrigins` also got a second LAN IP (`127.210.108.239`) for cross-origin HMR. Pushed on branch `feat/apyrankes-bracelet-passes`, [PR #14](https://github.com/dzekuza/vanduomarse-redesign/pull/14) open against `main`. One small fix since the PR's last push, not yet committed: `overflow-y-hidden` added to the three horizontally-scrolling `TabsList`s so the fixed-height pill never shows a vertical scrollbar.

**Favicon (2026-11-05): new badge icons, uncommitted.** `app/favicon.ico`, `app/icon.png`, `app/apple-icon.png` from the owner's badge image; checked on the dev server (linked in the head, served while gated).

**Coming-soon gate (2026-11-05): live on production (commit `76c2c78`).** `SITE_GATE=1` and `SITE_GATE_CODE` are set in Vercel; `www.vanduomarse.lt` public pages return 503 with the code field, `/admin`, robots, sitemap and the webhook answer. The owner has not yet tried a real code on production. `/apie-marsa` removed. `SITE_GATE=1` makes every public page show `/netrukus` (503); `/admin`, `/api` and assets stay open; `SITE_GATE_CODE` adds a preview-code field (cookie for 30 days) (ADR-0037). Tested locally with the gate on: public paths 503, admin 200, wrong code error, right code opens `/rezervacija`, httpOnly cookie, bad cookie still gated; gate off: site normal, `/netrukus` → `/`. Gate page checked at 375 / 768 / 1024 (code field only at 1024). To switch on: add `SITE_GATE=1` and a long `SITE_GATE_CODE` in Vercel, commit, redeploy.

**Custom domain (2026-11-05): live.** `vanduomarse.lt` 308-redirects to `https://www.vanduomarse.lt` (Vercel), which serves the app. `SITE_URL` is the www host (owner updated `.env.local` and Vercel); the Stripe webhook is now `https://www.vanduomarse.lt/api/stripe/webhook` (five events, enabled; the vercel.app endpoint is gone) with its `whsec_` set. Added `lib/site.ts`, `metadataBase`, `app/robots.ts` and `app/sitemap.ts` (uncommitted). Still to do: Supabase Auth → URL Configuration (Site URL + redirect URLs to the www host); submit the sitemap in Search Console after deploy; `EMBED_ALLOWED_ORIGINS` only if a WordPress site still frames the widgets. `vanduomarse-redesign.vercel.app` still serves 200 (duplicate content, but the WordPress plugin updater depends on it, ADR-0014).

**Discount codes (2026-11-05): merged into `main` (PR #13).** "Nuolaidos kodas" in the /rezervacija checkout and `/admin/nuolaidos` (ADR-0036). Migrations `20261104190000`, `20261104191000` and `20261105150000_discount_codes` are applied to the live project. Not yet checked: `/admin/nuolaidos` in the browser at 375 / 768 / 1024 px (needs a staff sign-in), and one checkout with a real code.

**SMS sender name (2026-11-05): set up, delivery not yet confirmed.** Twilio account is Full/active. Two Messaging Services: `Vanduo Marse - pranešimai` (notifications, `MG8775…`) and `Vanduo Marse - prisijungimo kodai` (verification, `MGd815…`), both with alpha sender `VanduoMarse` and no phone number in the pool. `TWILIO_FROM_NUMBER=VanduoMarse` locally; the Vercel Twilio vars were updated and production redeployed afterwards. The last Twilio message (16:24) failed with error 21212 because its From was the alpha sender's own SID (`AI…`), not the name or a service SID. Supabase → Auth → Phone → Twilio must use the codes service SID `MGd815…` (not checkable from here). No test SMS sent since.

**Stripe (2026-11-05): configured, not yet exercised.** `.env.local` has a clean live key (`sk_live_`, Stripe API answers 200) and a `whsec_` secret; Vercel now has `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `SITE_URL` (redeploy so production picks them up). The webhook endpoint `https://www.vanduomarse.lt/api/stripe/webhook` is registered in Stripe with the five events and enabled. It is the park's **live** account (also used by Wakesys), so a checkout test charges a real card (refund it in Stripe) unless a sandbox key is used. Locally, webhooks need `stripe listen --forward-to localhost:3000/api/stripe/webhook` and its `whsec_`. No checkout has been run.

**Booking email notifications (Resend) are merged into `main` (PR #12, 2026-11-05); Resend sending works.** Migration `20261105120000_notify_account_email` (confirmed account email for confirm/cancel and payment emails) is applied to the live project. Note: a fresh type generation drops `graphql_public` and makes `create_inquiry.p_date` required, which breaks `createInquiry`; the committed types file was kept. A test email from `rezervacijos@vanduomarse.lt` was accepted (HTTP 200) on 2026-11-05 with the keys in `.env.local`; booking emails through the app are not tried yet. Every SMS event now also emails: the customer on request received, confirmed/cancelled and payment received, but only to an account-confirmed address (anonymous phone-code forms get SMS only; calculator inquiries notify staff only); staff on new request, paid and double charge at the service's inbox (sauna + quads → renginiai@, stays → miegas@, other → `STAFF_NOTIFY_EMAIL`; new and paid also copied to marketingas@) (ADR-0028: `lib/notify.ts` → `lib/email/notify.ts` + `lib/sms/notify.ts`). `tsc` and eslint are clean; deploy needs migration `20261105120000` (already applied). To switch on: add `RESEND_API_KEY`, `NOTIFY_FROM_EMAIL` (verified Resend domain), `STAFF_NOTIFY_EMAIL` and `SITE_URL` to `.env.local` and Vercel, then file one test booking with `EMAIL_IN_DEV=1` (dev logs emails otherwise). The same Resend domain can be the custom SMTP for Supabase Auth email codes.

**PR #10 (accounts, payments, Mano rezervacijos) was merged into `main` on 2026-11-04; all four migrations are applied to the live project.** The email notifications followed in PR #12 (`feat/email-notifications`), merged 2026-11-05. The payment-hardening migration `20261104180000_payment_session_guards` was applied through the Supabase MCP (ledger aligned, functions and privileges verified, generated types unchanged). Stripe is configured and the webhook registered (see the Stripe paragraph above); what remains is a checkout test (paid, abandoned, refunded, double-session).

**Account page renamed "Mano rezervacijos"; the full account path works.** Sign-in, name and a real reservation (PM-1068, 6 Nov 10:00–13:00, 200 €, pending, linked to the account, no payment because the running dev server started before the Stripe keys were added) were done in the browser and the reservation shows on the page through RLS. Restart `pnpm dev` (and redeploy Vercel) so `STRIPE_*` takes effect and the button becomes "Mokėti". PM-1068 is a test booking: cancel it in `/admin` or let the 48 h expiry take it. The code-step button fix is reasoned and linted but not yet seen in the browser (needs a sent code).

**Account page `/paskyra` added; sign-in works for a new account, test-OTP override and Twilio delivery still need attention.** `/paskyra` (signed out: code sign-in; signed in: profile, name, own reservations with payment status, sign out) is built, migration `20261104170000_customer_own_requests` is applied (ledger aligned) and `tsc`/eslint are clean. A new account was created for `+37067312315` through the checkout step (Supabase log: `user_signedup`), but: Supabase's test-number override (`37067312315=000000`) was not active at 16:29 (a real SMS was attempted both times), and the US sender `+1 74…521` delivered once and failed twice with `30003` to that number (Trial account too). So the returning-account sign-in and the signed-in view of `/paskyra` are not exercised yet.

**Account login at checkout (ADR-0027) replaces the phone gate on `/rezervacija`; migrations applied 2026-11-04, Supabase Auth setup and real-code test still open.** The page has no gate; after the plan a "Prisijungimas" step signs in or creates an account with a phone or email code (Supabase Auth), then review and payment. Code is in and `tsc`/eslint are clean; the new step renders and rejects bad input locally. Both migrations (`20261104150000_customer_accounts`, `20261104160000_stripe_payments`) are **applied to the live project** and `lib/supabase/database.types.ts` is regenerated from it. Not tested end to end: in Supabase → Authentication set up the Phone provider (working Twilio sender; trial/US-sender limits still apply), edit the Magic Link and Confirm signup email templates to include `{{ .Token }}`, and add custom SMTP (Resend). Then test one real email code and one phone code, a new account and a returning one, through payment.

**Stripe payment on `/rezervacija` (ADR-0026) is built but off.** Code is in (`lib/stripe.ts`, `lib/payments.ts`, `lib/file-request.ts`, `app/actions/payments.ts`, `app/api/stripe/webhook/route.ts`, `lib/stripe-events.ts`, `/rezervacija/mokejimas`, admin payment badge) and typechecks and lints clean. Migration `20261104160000_stripe_payments` was tested in a rolled-back transaction on the live project (grouping, retry, idempotent completion, expiry, late payment, refund, cap and 48 h exemptions, privileges) but is **not applied**: run `supabase db push --linked`, then regenerate `lib/supabase/database.types.ts` (the payments types in it are hand-written until then). Keys, `SITE_URL` and the webhook endpoint are now set up (Stripe paragraph above); only the test remains. Not yet exercised: a real Checkout round trip, the webhook against Stripe, the admin badge with real payments.

Sauna programs for `/rezervacija` (Bendra, Moterų, Vyrų, Visa šeima, Pirtis tik jūsų kompanijai, Privati su programa), ADR-0022. The migration (`20261103180450_sauna_programs`) is **applied to the live database**, types are regenerated, and the admin editor (`/admin/pirtis` "Programos", program picker on Renginiai) and the `/rezervacija` Pirtis-tab cards are built. Not yet exercised: admin screens (needs staff login), the session path (no program sessions exist yet) and real submits.

`/skaiciuokle` was restyled to the same design (shared `BookingHeader`, two-column with sticky estimate) is three chapters (Proga ir vieta, Skoniai ir veiksmas, Pasiliekam Marse with sauna / quads / stay choices feeding the estimate), has an event date that sets the day type, and now starts with nothing preselected (venue, day and catering are null until chosen; the estimate is empty and the inquiry button waits for a venue and a day); the home calculator drawer shares its restyled components and still needs a visual check.

`/rezervacija` itself (ADR-0021) is built, styled to the client's booking-design reference (`.theme-reservation`: shared brand coral and slate teal, hairline borders, white-wash panels) and browser-checked at 375, 1280 and 1440 px: a two-column layout (title, tabs, date, steps on the left; sticky plan overview on the right from the top): activity tabs (Pirtis / Nakvynė / Keturračiai) on top (Toliau on the selection step opens a "we also have quads / sauna..." popup (each activity offered once per day) when other activities are free; no step bar or icon legend; the selection step has no heading, status line or "Seansai" label of its own; the Pirtis tab is one timetable of the day's seansai, merging program types and start times; each tab shows its choices without any "add" click and without help copy above them; "Pašalinti iš plano" sits below the options), then the date picker (strip or month calendar via a switch, cells with availability icons) and the guests stepper, the side panel listing the plan as an ordered timeline (sauna and quad times can't overlap: hours the other holds show as busy), then a 3-step form (Pasirinkimas with per-activity start times, Kontaktai, Peržiūra) beside a sticky plan panel. A real submit (SMS-verified phone) is not yet tested.

## Done recently

- Klientai migration written (not applied) and the Grabby-parity roadmap agreed (2026-11-07, see Current focus).
- Apyrankės (bracelet pass scanning) built and its two migrations applied live; sidebar regrouped into "Pardavimai" (2026-11-07, see Current focus).
- `/rezervacija` restyled to the live-site layout, start time per activity, availability icons on days (2026-11-03).
- Migration `20261103180450_sauna_programs.sql` applied to the live project (table, RLS, RPCs, seed); "we also have..." popup after the seansas selection.
- Dev server allowed from the Tailscale host (`allowedDevOrigins`).

## In progress

- Sidebar domains (Pirtis/Namukai/Keturračiai, ADR-0046, see Current focus): uncommitted, needs a staff browser pass — expand/collapse, auto-expand on the active route, Kalendorius/Valdymas children land on the right tab, mobile bottom nav/"Daugiau" show a flat list with no domain parent row, Klientai's activity chips reflect `?activity=` from the new "Žr. klientus" links — at 375/768/1024 px.
- Admin IA flattening (see Current focus, ADR-0044): uncommitted, needs a staff browser pass — Apžvalga's new pending-count badge, Klientai list showing plan badge + bracelet assign (old Naudotojai), both old URLs (`/admin/uzimtumas`, `/admin/apyrankes/[id]`, `/admin/apyrankes?tab=nariai`) redirecting correctly, Rezervacijos' new Kalendorius tab (sauna grid, stays, new quads strip) — at 375/768/1024 px.
- Riders query 1000-row cap fix (see Current focus): code change only (`lib/admin/repository.ts`), uncommitted, `tsc`/eslint clean. Needs a staff browser pass confirming a brand-new rider (self-registered or staff-created) now actually appears in Apyrankės → Naudotojai and Klientai.
- Public self-registration (/registracija, ADR-0043, see Current focus): migration live, photo-upload policy bug found by the owner's own test and fixed live, `tsc`/eslint/`next build` clean, uncommitted. Needs one more register pass to confirm the photo now lands, scroll both rule texts, signature pad, submit, confirm the new rider appears with the "Internetu" badge and the Pardavimas end-to-end loop closes, at 375/768/1024 px.
- Admin UI polish batch (AdminPage full-width, Apžvalga apyrankės KPIs, Klientai activity filters, searchable RiderSelect): uncommitted, needs a staff browser pass at 375/768/1024 px.
- Pardavimas cart rework (see Current focus): uncommitted, needs a staff browser pass — add the same plan twice to two different customers, pick an existing rider (sells + opens scan immediately), create a nameless guest with the one-button flow, scan a real bracelet to both bind one and to find/select an existing rider via `RiderSelect`'s scan toggle, skip a scan, confirm the cart line shows the right customer/card afterward, at 375/768/1024 px.
- Rezervacijos Kalendorius tab interaction (was the standalone Užimtumas page, now merged — see Current focus): uncommitted; needs a staff browser pass (left-click creates a booking with the right sauna/date/hour prefilled, right-click menu on free and booked cells, multi-select then bulk close/reopen, booking creation actually succeeds and reflects on the grid, quads strip shows sane numbers) at 375/768/1024 px — unverified beyond curl/tsc/eslint/build.
- Tabs height fix: uncommitted; check it doesn't regress any `Tabs` usage (admin nav tabs, apyrankes category tabs, public pages) at 375/768/1024 px, then consider dropping the now-unneeded `overflow-y-hidden` on the three apyrankes `TabsList`s.
- Klientai (ADR-0042): migration applied and app layer built (see Current focus), `tsc`/eslint/`next build` clean, uncommitted. Needs a staff browser check (search, open a profile, edit contact info, Veikla timeline, documents, comments, delete) at 375/768/1024 px, then commit.
- Apyrankės: PR #14 open; one small tabs-overflow fix made after the push is not yet committed. Still needs a staff browser check (no credentials available this session) — scan a real bracelet, sell a plan end to end, upload a rider photo/document, confirm signed URLs resolve, check 375/768/1024 px.

- Account login at checkout (ADR-0027), uncommitted: `app/actions/customer.ts`, `lib/customer*.ts`, `lib/request-identity.ts`, `components/reservation/account-step.tsx`, `reservation-flow.tsx`/`review-step.tsx` changes, `proxy.ts`, migration `20261104150000`. The `ReservationGate` component was deleted. Waiting on: Supabase Auth phone provider + email code template + custom SMTP, the Stripe webhook endpoint, then a real code test.
- Stripe payments (ADR-0026): code done and uncommitted (`lib/stripe.ts`, `lib/payments.ts`, `lib/file-request.ts`, `lib/stripe-events.ts`, `app/actions/payments.ts`, `app/api/stripe/webhook/`, `app/rezervacija/mokejimas/`, admin payment badge/note, migration `20261104160000`). Waiting on: migration push, regenerated types, Stripe sandbox keys + webhook. Checkout sessions use the SDK's own retry idempotency (no hand-made key, which would clash with the changing expiry on a retry).
- Nothing half-done. Uncommitted: `app/rezervacija/`, `components/reservation/`, `lib/reservation.ts`, `components/booking/day-picker.tsx`, the migration, `lib/supabase/database.types.ts`, vault notes.
- Migration ledger is in sync with the live project (2026-11-04): `20261030100000`, `20261030120000`, `20261104100000` were repaired as applied (objects already existed); `20261103213000`, `20261104130000` (stay units) and `20261104140000` (mixed quad rentals) were pushed.

## Next up

- Server-side search/pagination for `riders` (Klientai, Apyrankės → Naudotojai): the 1000-row ordering fix above is a stopgap, not a real fix — bulk-loading all 8,957+ riders into the client store doesn't scale either direction. Worth its own piece of work: a query per search/page instead of one bulk load at admin page open.
- Registration (/registracija): a real browser pass (see In progress), then commit. Consider telling the owner the honeypot/no-OTP trade-off out loud before this goes live publicly, since anyone with the URL can currently create a rider row.
- Klientai: staff sign-in and a browser pass, then commit. After it ships: Analitika, Priežiūra, Operatorius, Kasa (POS), Nuoma equipment inventory, in that order (roadmap in the plan file).
- Apyrankės: staff sign-in and a full browser pass (scan, sell, rebind, upload photo/document, delete rider) on PR #14, then commit and push the tabs-overflow fix. The other till categories (Įranga, Abonementai, Pramogos, Apgyvendinimas, Parduotuvė, Dubenėlyje) are empty — fill them from `/admin/apyrankes` → Planai when the owner has the pricing.
- Gate (ADR-0037): owner adds `SITE_GATE=1` and a long `SITE_GATE_CODE` in Vercel; commit and deploy; check `https://www.vanduomarse.lt` shows `/netrukus` and the code lets a browser in. Open the site later by removing `SITE_GATE` and redeploying.
- Domain: Supabase Auth Site URL and redirect URLs to `https://www.vanduomarse.lt`; submit the sitemap in Search Console once the site is open.

0. Set up Supabase Auth (see Current focus), and test a real email code and phone code (new and returning account) through payment. Also pending: the "projects page" request (tab overflow, remove the personal block with its switch), which is not in this repo; ask which app.
1. Apply `20261104160000_stripe_payments` (`supabase db push --linked`), regenerate `lib/supabase/database.types.ts`, set `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`, run test payments (paid, abandoned, refunded); then consider an admin refund button.
2. Staff: open `/admin/pirtis` to check the programs and prices, then create sessions in Renginiai (category Pirtis, pick the program, date, time, seats).
3. Test real bookings with a verified phone; menu/header link, `/embed/rezervacija`; submit `https://www.vanduomarse.lt/sitemap.xml` in Search Console.

## Blockers & open questions

- The new RPCs are applied but not yet exercised with a real booking (Docker not running, so no local test); the first real call will be a live test booking.
- The six seeded prices are the client design's figures; the client should confirm them.
- Coupons are not accepted on `/rezervacija` (single-service codes); needs a decision.
- A failure after the first request leaves a partial result with retry; staff see separate requests.

## Environment

- **Run:** `pnpm dev` (http://localhost:3000)
- **Deploy:** Vercel
- **Known issues:** `pnpm lint` over the whole repo is flooded by `.claude/worktrees/`; lint specific paths. Local `pnpm build` fails (also on `76c2c78`, without the icons) with `Can't resolve '@vercel/turbopack-next/internal/font/google/font'` from the Big Shoulders `next/font/google` import; Vercel builds fine. `pnpm dev` works.

> UI consistency pass (2026-11-04): Termina body + role text steps applied; /rezervacija browser-checked at phone width; booking, coupons, events and admin still unchecked.
