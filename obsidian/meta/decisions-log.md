---
tags: [meta, decision]
updated: 2026-12-28
---

# Decisions Log (ADRs)

Architecture Decision Records. Each entry captures a choice, its context, and its
consequences. Use [[templates/adr-note]] for new entries. Newest first.

---

## ADR-0217 — Each pirtininkas has a public page

**Date:** 2026-12-29. **Status:** Accepted.

**Context:** the owner wants the name of a pirtininkas to lead to everything about them; it was a popup on /pirtis only.

**Decision:** `/pirtininkai/[slug]`, the slug made from the name (`saunaMasterSlug`, no database column). Only active masters; 404 while /pirtis is hidden; listed in the sitemap. Reviews come from `public_sauna_master_reviews` (site-approved, 4 stars and up, newest 20).

**Consequences:** renaming a pirtininkas changes the address; two identical names would share one. Showing every review needs a new migration.

## ADR-0216 — Private sauna hire is chosen in a popup from a free/full calendar

**Date:** 2026-12-29. **Status:** Accepted.

**Context:** the panel asked for sauna, length, pirtininkas (with photos) and group size before a date, and the day cells counted free hours per sauna. The saunas share one attendant and changing room (migration `one_sauna_at_a_time`), so a booking in one closes the other.

**Decision:** "Privati pirtis" shows the month calendar straight away; a day is "Laisva" when either sauna has a free start (`freeStarts`, counting the other sauna's bookings), else "Pilna". A free day opens `PrivateSaunaDialog`: sauna, start, length (only lengths that fit from that start). The wood-fired sauna (`pirtis-marse`) always includes the pirtininkas, the panoramic one by choice; the price uses the cheapest active master (`standardMaster`), the person is agreed later. Group size is not asked.

**Consequences:** the pick still feeds the same hourly plan (`saunaId`, `startHour`, `hours`, `masterId`, people 1), so checkout and admin are unchanged. The plan summary names the cheapest master, which can mislead until the summary says "pirtininkas" only. The popup's rules are in the component, not yet unit-tested. Superseded in part (later the same day): the popup no longer asks for or prices a pirtininkas or extras ("Vietoje" note instead); the sentence below describes the earlier version. Update (same day): "Rezervuoti" in the popup confirms the pick and then runs the flow's `onReserve` (next step, the checkout popup); extras are chosen in it with a party size of 1, since group size is not asked. Later (owner): group size is asked in the popup after the start time (slider under the length).

---

## ADR-0215 — Klientai loads all riders and pages through the whole Omnisend list

**Date:** 2026-12-28. **Status:** Accepted.

**Context:** the Visi tab stopped at 1000 (the API's per-response cap, the stopgap from ADR-0041's import), so the other tabs' counts were computed from a part of the customers. The Omnisend tab showed only website-form signups (about a hundred) while the account holds over 14,000 contacts.

**Decision:** `readRiders` reads `riders` in parallel pages of 1000 (count from the first page, ordered by `created_at`, `id`). The Omnisend tab gets two views: every contact, fetched one page of 100 at a time, and the previous website-form list. Both go through owner-only server actions (`app/admin/omnisend-actions.ts`), so a searched e-mail stays out of URLs. Search is by exact e-mail, the only kind Omnisend's API has.

**Consequences:** every admin load now carries all riders, so it is heavier; server-side search and paging for riders is still the proper fix. The contact view has no total: Omnisend's list endpoint returns none.

## ADR-0214 — Klientai is split into service tabs and holds the subscribers

**Date:** 2026-12-28 · **Status:** accepted

**Context.** The owner wants one clients page with tabs per service. Klientai had multi-select activity chips, and newsletter subscribers sat on their own owner-only page.

**Decision.** `/admin/klientai` has tabs in `?skiltis=`: Visi, Pirtis, Nameliai, Wake, Keturračiai and Omnisend. Membership is computed in `lib/admin/customer-segments.ts` from data already in the admin store; cancelled orders do not count. Omnisend is read by the page only for an active owner and only on that tab. `/admin/prenumeratoriai` redirects there.

**Consequences.** The Omnisend tab lists website signups, not `riders`, so it has its own columns and no bulk actions. Two services can no longer be OR'd together.

## ADR-0213 — Referral links pay the sharer in points

**Date** 2026-12-28. **Context.** The owner wants customers to share a link and get points when a friend buys.

**Decision.** A signed-in customer takes a link on /paskyra (Taškai): `/kvietimas/<code>` sets the `mm_ref` cookie for 30 days and opens /rezervacija. The server puts the sharer on the unpaid payment or plan order (`attach_referral`); database triggers pay `loyalty_settings.referral_points_per_euro` (default 5, owner-editable, 0 = off) per euro of cash when it is paid. Only a new customer's first purchase counts (no other paid online order, nothing bought at the till), once per invited customer, never the sharer's own phone or e-mail. A refund takes the points back in proportion, capped at the balance. The friend gets only their normal points.

**Consequences.** Gift coupons, anonymous plan passes (`plan_passes`; a registered rider's plan order does count), staff payment links and cash earn no invitation points. A friend who switches device or clears cookies is not credited. A sharer who uses a second phone and e-mail can still invite themselves (it costs a real paid order). The privacy page names the cookie. A customer matched only by a second phone cannot get a link.

## ADR-0212 — The overview lists every cancelled order

**Date** 2026-12-28. **Context.** The Pardavimai list hid orders cancelled by staff or by an expired payment (ADR-0181 kept only the customer's own cancellations), so the owner had to open each event or booking to see them.

**Decision.** The list's default state is "visos". A cancelled row has the "Atšaukta" badge (also on phones) and a struck-through, muted sum.

**Consequences.** Money and count stats are unchanged: they count valid sales only. The CSV export now includes cancelled rows, marked in "Būsena". Abandoned checkouts appear too.

## ADR-0211 — Only the server files event tickets

**Date** 2026-12-28. **Context.** `create_event_ticket` and `create_program_ticket` were executable with the public key, so a direct call could hold a seat without the site's payment gate; `register_for_event` accepted a priced event.

**Decision.** The two ticket functions run for the service role only and take `p_user`; the server actions call them after proving who the visitor is. `register_for_event` refuses a priced event itself. Two migrations: the first works with old and new code, the second (revoke) runs after the deploy.

**Consequences.** The database's verified-phone trigger does not enforce anything for the service role; the server's `requester` check is the proof. The per-contact pending limits still apply. With online payments on, a priced sauna session is filed unpaid only when a discount code covers it; with them off, the old unpaid request returns. Quad-tour tickets (`create_tour_ticket`), private sauna, cabin and quad bookings can still be filed unpaid with the public key.

## ADR-0210 — A priced group training is paid online, like a sauna session

**Date** 2026-12-28. **Context.** The training sign-up filed an unpaid ticket for any price ("the team will contact you about payment"), so a 45 € training could be booked and hold a seat without paying.

**Decision.** With online payments on, a priced training with a seat limit is filed only by the reservation checkout (`eventTicket` request: sign-in, `startReservationCheckout`, Stripe, 30 min seat hold). `createEventTicket` refuses a priced ticket that is not awaiting payment, and `registerForEvent` refuses any priced event. Free trainings keep the old sign-up.

**Consequences.** Discount codes and gift coupons do not apply to trainings. Points do not apply in this dialog. A priced training without a seat limit cannot be booked online. With online payments off a seat-limited training falls back to the old unpaid request; one without a limit still cannot be booked. The paid path is a server-only function (`lib/event-ticket.ts`), so a browser cannot claim it; the database functions are unchanged. The `/embed/pirtis` and home-drawer session forms send a priced session to `/rezervacija`.

## ADR-0209 — A gift coupon is a way of paying a reservation at checkout

**Date** 2026-12-28. **Context.** The checkout's only code field was for discount codes, so a paid gift coupon was rejected as "not found"; sessions, programs and quads had no coupon input at all.

**Decision.** The same field takes a discount code or a gift coupon (one per checkout). Like points (ADR-0122), the coupon pays part of the payment: `payments.amount` stays the card money, `coupon_discount` holds the coupon's part, requests keep gross totals. `redeem_coupon_on_payment` (service role) takes the balance for the lines of the coupon's service, leaves a card charge of 0 or at least 0.50 €, and confirms the requests itself when nothing is left to pay. An expired or failed payment returns the money; cancelling a paid request returns its share to the coupon, whoever cancels.

**Consequences.** Staff cancelling without a refund still returns the coupon share (deduct it again in `/admin/kuponai`). With online payments off a coupon cannot be used in this checkout. `kabelis` coupons are not redeemable here. A coupon-paid order sends no `Purchase` event: the money was counted when the coupon was bought.

## ADR-0208 — Articles take their topic from the slug and may show the site's own photos

- **Date:** 2026-12-25
- **Context:** the client called the articles bare: one text column, no photos after the cover, no way to book, an abrupt end. The dashboard sends only title, excerpt and body.
- **Decision:** `lib/article-topic.ts` maps the slug to a service (label, photos, call to action), with a general fallback, so no new column or editor field is needed. `sanitizeArticleHtml` also keeps images under `/landing/` and `/quads/`. The first section titled "…klausimai…" or "D. U. K." (up to the next h2) is pulled out of the body by `lib/article-faq.ts` and shown as an accordion with FAQPage JSON-LD.
- **Consequences:** a slug without a known word gets the general call to action. Moving a photo in `public/landing` or `public/quads` can break an article. A hidden service page is never linked. A section with anything before its first question, or fewer than two questions, stays in the text.

---

## ADR-0207 — Saunas have seasons like cabins, and a season opens its dates for booking

- **Date:** 2026-12-23
- **Context:** cabins have seasons with their own prices, saunas had one price table and could be booked only 60 days ahead on the site (120 in the database). The owner wants to open February to June, with the same or different prices.
- **Decision:** `sauna_seasons` holds date ranges per sauna, each with a full weekday and Fri-Sun price table. The rules are the cabins' (ADR-0126, ADR-0132) and live in `lib/seasons.ts`: nested seasons allowed, crossing refused, the shortest one prices the day. A season also opens its dates: without a set date the last bookable day is 60 days ahead or the end of the last season, whichever is later, at most 350 days. `saunas.last_bookable_on` overrides it, so staff can open dates at base prices or close them earlier. The database enforces price and last day in the booking functions; staff bookings have no limit.
- **Consequences:** a season's end date extends the calendar, so a season created far ahead also opens the days before it, at base prices. A length priced only in a season is offered all year in the list but bookable only on season days. `last_bookable_on` is inclusive, while the cabins' `bookable_until` is exclusive. The database's own floor stays 120 days, the site's is 60. ADR-0206 is on the gift-card branch.

---

## ADR-0205 — The community photo wall: fixed canvas, members pick the spot, staff approve

- **Date:** 2026-12-23
- **Context:** the owner wants a full-width page where every member can post a photo, in different sizes, on a grid of 120 x 64 small blocks. Anyone with a phone or e-mail can make an account, and the page shows people, children included.
- **Decision:** a wall is 120 x 64 cells as wide as the screen; photos have five sizes and start on every 8th cell, so they pack without unusable gaps. A photo keeps its place for good. The member picks size and spot; the spot is held at once, the photo is public only after approval (`klientai` staff, the same people who approve reviews). The next wall opens when the last is 75% full. Rules live in the database: an exclusion constraint makes overlaps impossible, and rows are written only through `place_community_photo` (max 3 per account) and `approve_community_photo`. `user_id` is not a readable column. Files go to the public `community-photos` bucket under random names, only to the path of an own waiting row, so a photo cannot be swapped after review. The browser re-encodes every photo, which drops GPS and other metadata, and there is no fallback to the original.
- **Consequences:** a waiting photo's file can be opened by someone who has its exact random address (only the member and staff get it). Sizes and limits are in both `lib/community-wall.ts` and the migration: change both. On screens under 960 px the wall pans sideways inside its own frame (an exception to "only date strips scroll sideways"), because 120 cells on a phone would be too small to tap. Grid placement uses literal Tailwind class names (`wall-classes.ts`) instead of inline styles.

---

## ADR-0201 — Articles can be published from the SEO dashboard through a signed webhook

- **Context:** SEO agents and Rysard write blog posts in seo.gvozdovic.com. Until now they had to be copied into `/admin/straipsniai` by hand.
- **Decision:** `POST /api/seo/publish` accepts the dashboard's signed delivery (HMAC-SHA256 over `timestamp.body` with `SEO_PUBLISH_SECRET`, 5-minute window). `post.publish` calls the service-role-only function `publish_article_from_seo`, which upserts `articles` by slug (published, date kept once set); the route sanitises the HTML with `sanitizeArticleHtml` (h1 becomes h2, h4-h6 become h3) and answers `{ "url": … }`. `ping` only checks the wiring. The route never writes the table directly, in line with the scoped-function rule for the service-role client.
- **Consequences:** a publish with the slug of an owner-written article overwrites its text. External images in the body and the cover are dropped (the sanitiser keeps only our own bucket; cover upload is not part of v1). Tables become plain text. The dashboard marks the post Published only after it loads the returned URL and finds the title, so the coming-soon gate (`SITE_GATE`) makes a publish report "not live" until the gate is off.

---

## ADR-0204 — Admin analytics reads Google Analytics and Search Console server-side through one service account

- **Status:** Accepted (built; not yet run against live Google data).
- **Date:** 2026-12-21
- **Context:** the owner wants an analytics page in /admin with Google Analytics, Search Console "and other" sources. GA4 already runs on the public site behind the cookie banner (ADR-0085), but only for visitors who accepted it, and nothing could be read back into the admin. The admin rules say screens read Supabase data through `useAdmin()`; this data is not in Supabase.
- **Decision:** `/admin/analitika` is an owner-only server component (`requirePermission("owner")`), so it needs no new `staff_roles` permission or migration. `lib/analytics/` calls the GA4 Data API (`batchRunReports`) and the Search Console `searchAnalytics.query` with `fetch`, authenticated by one Google service account whose JWT is signed with `node:crypto`, or, when Google will not accept a service account as a user in Analytics and Search Console (it did not for this owner), by an owner's OAuth refresh token (`GOOGLE_OAUTH_*`, same `fetch` flow, used when all three are set) (no SDK, like the Meta and Omnisend integrations). Read-only scopes; answers are cached for 15 minutes with `next.revalidate`. Every source returns a `SourceResult` (`ok` / `not-configured` / `error`), so a missing or failing source shows its setup hint or error and the others still render. The window is 7, 28 or 90 days (`?dienos=`) and each KPI card is compared with the window right before it (charts and top lists show the chosen window only); Search Console's window ends three days back because its data lags and counts days in Pacific Time. Days with no activity are filled in as zeros so the daily charts keep true calendar spacing. The chart is a small SVG, no chart library.
- **Consequences:** works with no env vars (each block says what to add). GA numbers undercount real traffic because only consenting visitors are measured; the page says so. Adding another source (Meta Ads, Omnisend, Stripe revenue) means one more `lib/analytics/<source>.ts` returning `SourceResult` and one more section; the Meta Pixel and Omnisend need their own read tokens and were left out. Because the page is owner-only and external, it bypasses `useAdmin()` on purpose.
## ADR-0203 — The Instruktorius has the calendar, limited to their own lessons

- **Decision:** `CalendarView` has an instructor mode (`useInstructor().restricted`), parallel to the Pirtininkas one (ADR-0186/0191): only `akademija` events they lead, no bookings, quad rentals, external blocks or sauna busy hours; day actions limited to a new lesson. Lesson sheets hide the booking list and "Pridėti rezervaciją", because an instructor cannot read or add tickets.
- **Why:** the owner wants the same calendar a Pirtininkas has. Data was already limited by RLS (ADR-0202); the mode only shapes the screen.
- **Consequences:** no migration. Seats taken still show on the lesson (`sold`), but not who booked.

## ADR-0202 — An Instruktorius runs their own group lessons (own dashboard on /admin/wake)

- **Decision:** a role with the `instruktorius` permission and no `apyrankes`, `renginiai`, `keturraciai` or `pirtis` (`isInstructorOnly`, `lib/admin/permissions.ts`) sees `InstructorDashboard` on `/admin/wake` instead of an empty page with a scan popup: tabs Skenavimas, Treniruotės, Istorija (`?skiltis=`). They create, edit, duplicate, publish and delete only lessons (events of category `akademija`) led by the instructor record linked to their login (`lesson_instructors.user_id`). No new permission id.
- **Why:** the Pirtininkas already has a "Mano seansai" screen (ADR-0186/0189); instructors had only the scan dialog.
- **How:** server actions (`saveEvent`, `deleteEvent`, `setEventPublished`, `setEventHeld`) accept `instruktorius`, force the own instructor and no space, and refuse other lessons. Migration `20261219011801_instruktorius_own_lessons.sql` (applied) adds `private.own_instructor_id()` and additive RLS on `events` (akademija, own instructor, no space) and on the own `lesson_instructors` row. Tested in a rolled-back transaction: sees only their own lesson, cannot insert or change another instructor's.
- **Consequences:** an instructor whose record has no login (e.g. "Testas") sees a note to ask the owner and cannot create lessons. Tickets, bookings and the calendar stay out of reach. Not checked: the screen signed in as an instructor (no instructor login exists yet).

## ADR-0198 — Wake is one admin page with tabs (final: Plaukimas, Įranga, Skenavimas dialog)

- **Decision:** `/admin/wake` holds Vandenlentės, Pamokos and Skenavimas as tabs (section in `?skiltis=`); the sidebar has one "Wake" link instead of a dropdown. Old routes redirect.
- **Why:** three sibling pages for one activity meant extra clicks and a dropdown; a role with only the scanning permission still lands on the same page and sees just its tab.
- **Trade-off:** Vandenlentės has its own inner tabs (nested tabs; both wrap on phones).

## ADR-0197 — Pamokos: lessons are `akademija` events with an instructor

- 2026-12-18 **Decision:** /admin/pamokos (sidebar under Vandenlentės, permission `apyrankes`) creates vandenlenčių pamokos the way /admin/pirtis creates sessions: a lesson is an `events` row of category `akademija` (title, date, time, length, price, places, visibility), made in the shared `EventDialog` locked to that category. Its instructor is a row of the new `lesson_instructors` table (`events.instructor_id`, set null on delete, only for `akademija`), managed in the "Instruktoriai" tab. Tabs: Pamokos, Istorija (duplicate), Instruktoriai.
- **Why:** `akademija` events already feed the public Marso akademija page, so published lessons show there with no new public code. A separate lessons table would have duplicated tickets, capacity and publish logic.
- **Update (2026-12-18):** "Naujas instruktorius" creates a staff login too: `createLessonInstructor` (owner-only) calls `createStaff` (temporary password, shown once, role defaults to "Instruktorius") and inserts the record with `lesson_instructors.user_id` (unique, → `staff`, set null on delete; migration `20261218161021`, applied). Non-owners cannot add instructors (logins stay owner-only) but can still edit them. Records made before this (e.g. "Testas") have no login and show "Be paskyros".
- **Consequences:** `apyrankes` staff get read/write on `akademija` events (no event space) via RLS; `renginiai` still manages them too. The public page does not show the instructor yet.

---

## ADR-0196 — The saunas are used one at a time

- **Date:** 2026-12-18 · **Status:** migration `20261218140000_one_sauna_at_a_time.sql` applied live 2026-12-18 (project ref checked).
- **Context:** the panoramic electric and the wood-fired sauna share one attendant, so only one can run at a time. The overlap rules were per sauna, so both could be booked for the same hour (22 Dec: PM-1110 17:00-20:00 and PM-1098 18:00-21:00, which the calendar showed as two bare "Pirtis" cards).
- **Decision:** a private booking or published session in either sauna closes both for private bookings. Database: trigger `bookings_one_sauna_at_a_time` (`private.enforce_one_sauna_at_a_time`, error 23P01, hint `sauna_other`; takes an all-saunas advisory lock per day), `enforce_session_clear` and `guard_sauna_session` no longer filter by sauna, and `sauna_taken()` gives every sauna the booked and session hours of all of them (its own staff-closed hours stay per sauna). A trigger rather than a wider exclusion constraint, because two live bookings already overlap across saunas (22 and 23 Dec) and a constraint would be refused; those rows stay, only new bookings and changes to a slot or status are checked. The per-sauna constraint stays. Client: `saunaAvailability` (`lib/admin/occupancy.ts`), the AI agent's `takenSaunaHours` and `saunaTaken` in `lib/reservation.ts` use the same rule. The staff booking form picks one sauna (`SaunaMultiPicker` `single`, no "Visos pirtys"); the session dialog still offers several saunas.
- **Consequences:** staff can no longer book both saunas for one group (PM-1108 / PM-1109 style); `create_staff_sauna_bookings` and the group code in `new-booking-dialog.tsx` stay but are unreachable and will fail on the trigger. An event inquiry accepted with two saunas at the same start hour is refused by the same trigger. Two sessions in different saunas are still allowed. Not done: sauna names on the calendar cards (two same-time cards still read "Pirtis").

## ADR-0195 — "Pirtininkai" section on /pirtis

- **Context:** customers could see a pirtininkas only inside a session's popup; the page had no place to meet them or read what guests said.
- **Decision:** after "Galerija" on /pirtis a "Pirtininkai" section (and tab) lists every listed (`active`) pirtininkas: photo, name, rating and a short description, with "Rodyti daugiau" opening a dialog with the full description and their reviews. Reviews come from `public.public_sauna_master_reviews()` (anon-safe): the same staff approval as the page reviews (`show_on_site`, 4 stars or more, ADR-0166), only tickets of sauna sessions that pirtininkas led, first name and initial, newest 20 with total and average over all approved. Migration `20261218125601`, applied.
- **Consequences:** private bookings and reviews without a session link are not counted for a pirtininkas; the name shown is the profile name (name and surname as typed); a pirtininkas with no photo shows a plain square.

## ADR-0194 — "Dažnumas": a new sauna session can repeat

- **Context:** staff created every weekly or daily session by hand or by duplicating.
- **Decision:** the new-session dialog (not editing) has a "Dažnumas" select: Nekartoti, Kasdien, Kas savaitę (with "Kartoti iki") or Pasirinkti datas (days ticked in a calendar). Logic in `lib/session-repeat.ts` (`repeatDays`, at most 60 extra copies). On save the session is created, then one `saveEvent` per extra day with a new id, so every copy goes through the same checks (own-session rules for a Pirtininkas, sauna overlap). Days that fail (for example a taken hour) are listed in a toast and do not stop the others.
- **Consequences:** copies are independent sessions; there is no series to edit or delete together. Several saves run one after another, so a long series takes a moment.

## ADR-0193 — Owners can enter a staff member's account (impersonation)

- **Context:** the owner wants to see and test the dashboard exactly as a Pirtininkas or any other staff member does.
- **Decision:** /admin/darbuotojai rows (not yourself, not switched off, not another owner) have "Atidaryti kaip". The server action `startImpersonation` (owner only) parks the owner's tokens and the entered person's id in the httpOnly, sameSite=strict cookie `vm-impersonator` (1 h), makes a one-time magic-link token with the service key (nothing is e-mailed) and signs the browser in as that person with `verifyOtp`. A rust banner on every admin page shows "Peržiūrite kaip …" with "Grįžti į savo paskyrą", which restores the owner through `setSession` and drops the cookie, only while the browser is still signed in as the entered person (otherwise it signs out); signing out also drops the cookie. Both steps do a full page load, because the admin store is seeded once per load. Starts and stops are written to the server log only.
- **Consequences:** while inside, actions are done as that person with their permissions and their RLS; there is no database audit trail (add one if needed); an expired owner session sends the owner to the login page; the user's own sign-in link and password are untouched.

## ADR-0192 — A Pirtininkas can switch off SMS and e-mail about their own sessions

- **Context:** ADR-0183 tells the creator of a sauna session about each booking on it by SMS, e-mail and bell, with no way to opt out. The existing owner topics (`pirtis`) cover all sauna bookings, not one person's.
- **Decision:** `staff.notify_own_sessions` (default true), set on /admin/profilis through `save_own_profile(p_notify)`; `notifySessionCreator` skips SMS and e-mail when it is off and still writes the bell row. Owners keep using /admin/pranesimai.
- **Consequences:** it covers bookings on sessions the person created, not private bookings (a private booking does not record a pirtininkas).

## ADR-0191 — A Pirtininkas uses the standard calendar

- **Context:** ADR-0188 gave a Pirtininkas an hourly sideways strip of days, which looked unlike the calendar everyone else uses.
- **Decision:** `/admin/kalendorius` renders `CalendarView` for every role. For a Pirtininkas it holds sauna sessions plus private bookings as anonymous busy entries (`saunaBusyEntries`), hides type filters and the space button, adds "Naujas seansas", limits the day menu to a new session (`DayActionsProvider`) and opens only their own sessions. `PirtisCalendar`, `PirtisDayColumn`, `useDayStrip` and `lib/admin/day-strip.ts` are removed; this supersedes the strip layout of ADR-0188 (the right-click / long-press start of a session stays, now on days).
- **Consequences:** no hour-level grid for a Pirtininkas any more; the sauna page keeps session details.

## ADR-0190 — Mano profilis: a Pirtininkas edits their own profile and reads their own reviews

- **Context:** profiles, photos and reviews were owner-only (`save_staff_profile`, staff-photos policies) or `klientai`-only, so a Pirtininkas could not keep their own name, description, photo or phone up to date and never saw what customers said.
- **Decision:** new page `/admin/profilis` ("Mano profilis", permission `pirtis`, so owners see it too). The form edits only the caller's own row through `public.save_own_profile` (name, description, SMS number, and `sauna_masters.active` of their linked record) and `public.set_own_photo`; storage policies let `pirtis` staff upload photos and delete only photos no profile or master record uses (`private.photo_in_use`). Reviews come from `public.my_sauna_reviews()`: answered reviews of tickets sold for sessions led by the caller's pirtininkas record, first name only, no contact details. Price and shortest session stay read-only (the owner sets them). Migration `20261218122305_pirtininkas_own_profile.sql`, applied live.
- **Consequences:** reviews of private sauna bookings are not included: a booking does not record which pirtininkas was chosen. Reviews need a linked pirtininkas record, so a Pirtininkas the owner has not linked sees the page without sessions or reviews and a note.

## ADR-0189 — A Pirtininkas runs their own sessions and changes no sauna settings

- **Context:** a role with the `pirtis` page and no booking access (a Pirtininkas, ADR-0186) could open the whole sauna page: saunas, rates, extras, programs, every pirtininkas, every session.
- **Decision:** such a person sees "Mano seansai" only: sessions led by their own pirtininkas record (linked in `sauna_master_staff`), created with that record fixed. Sauna settings are owner and `pirtis`-with-booking only. The app enforces it (`usePirtininkas`, `saunaCatalogClient`, `ownSessionProblem`) and so does the database: `private.is_pirtininkas()` (same rule as `hasSaunaCalendarOnly`), `private.manages_saunas()` on the write policies of saunas, upsells, upsell links, programs, masters, `sauna_settings` and the `sauna-photos` bucket, and `private.may_edit_sauna_session(master_id)` on the `pirtis` events policies. Migration `20261218121912_pirtininkas_rls.sql`, applied live and checked in a rolled-back transaction as a Pirtininkas and an owner.
- **Consequences:** a Pirtininkas without a linked pirtininkas record cannot create sessions until the owner fills in their profile. Reads are unchanged: the calendar still shows every sauna's sessions and private bookings (no names) so they can see occupancy.

## ADR-0188 — The Pirtininkas calendar is a sideways-scrolled strip of days

- **Date:** 2026-12-17 · **Status:** pushed to main 2026-12-17
- **Context:** the calendar drew one week (one day on phones), so it could only be moved with the arrows, and a session could only be created on Pirtys. The owner wants to scroll sideways and add from a cell.
- **Decision:** a native horizontal scroller with fixed-width day columns and sticky hour labels (2 days on phones, 4 or 7 by container width); `useDayStrip` renders 4 weeks back and 8 ahead and adds 4 weeks near either end. One `ContextMenu` around the grid reads the cell's `data-day` / `data-hour` (right-click, long-press on touch); "Naujas seansas" in the toolbar is the visible way. Both open `EventDialog` with the day, time and shown sauna prefilled (`presetTime`, `presetSaunaId`). On a privately booked hour the menu item is disabled (ADR-0185).
- **Update (same day, owner):** all saunas show by default ("Visos pirtys"), each day split into a lane per active sauna, so day columns are wider (1, 2 or 3 per screen); picking one sauna gives the narrow columns. A cell carries its sauna (`data-sauna`), which the menu and dialog use.
- **Consequences:** columns added while scrolling stay rendered until the page is left. Private bookings older than a week are still not shown (ADR-0186).

---

## ADR-0187 — Removing a discount code hides it

- **Date:** 2026-12-17 · **Status:** migration `20261217100000_discount_codes_removable.sql` applied live; app change pushed to main 2026-12-17
- **Context:** the owner could not remove old codes. Any code with a live use was refused (ADR-0036), which was 6 of the 7 live codes, and a hard delete would unlink past requests (`on delete set null`).
- **Decision:** `discount_codes.deleted_at`. "Ištrinti" switches the code off and stamps it, used or not. The list, the staff booking path and `private.apply_discount_code` skip removed rows. The unique index on `code` covers live rows only, so the same text can be created again.
- **Consequences:** past requests keep `discount_code`, `discount_amount` and the link. A code created again with the same text starts with zero uses. There is no restore button.

---

## ADR-0186 — The Pirtininkas calendar reads a customer-free function

- **Date:** 2026-12-15 · **Status:** migration `20261215100000_pirtis_calendar_bookings.sql` applied live
- **Context:** the owner wants a Pirtininkas (role with only `pirtis`) to see sauna availability in a calendar: sauna sessions and private bookings, nothing else. Bookings hold customer contact data and need `rezervacijos` to read.
- **Decision:** no new policy on `bookings`. `public.pirtis_calendar_bookings()` (security definer, `pirtis` only, authenticated) returns id, sauna, date, start hour, hours and status of live private sauna bookings from a week ago on. Sessions are already readable (ADR-0182). `/admin/kalendorius` shows `PirtisCalendar` to a role with `pirtis` and no `rezervacijos` / `uzimtumas` (`hasSaunaCalendarOnly`), and `firstAllowedHref` sends such a role there instead of to Pirtys.
- **Consequences:** the Pirtininkas sees when the sauna is taken, never who by or for how much. Staff closures (`sauna_blocks`) and the pre-session buffer are not shown. Roles with booking access keep the full calendar.

## ADR-0186 — Söhne through a plain `@font-face`, preview page only

- **Context:** the owner wants Söhne Buch for text and h2-h5 on the calendar preview; popovers and dropdowns render in a portal outside the page wrapper, so a `next/font` variable set on the page never reached them.
- **Decision:** `@font-face "Sohne"` in `app/globals.css` with the file in `public/fonts/`; only the preview's trial block asks for it, so other pages never download it. Body copy 16 px, small print 14 px.
- **Consequences:** only the regular weight exists, so bold is synthesized until Söhne bold files are added; the file's licence must cover web use.

## ADR-0185 — Hidden sauna sessions cannot overlap private bookings

- **Date:** 2026-12-14 · **Status:** migration `20261214095445_hidden_sessions_respect_private_bookings.sql` applied live 2026-12-14.
- **Context:** only published sessions were checked against private bookings, and the admin form starts a new session as hidden, so staff could save one over a booking.
- **Decision:** `events_published_sauna_slot` fires for every sauna session. Publishing always checks again, since a private booking can still be made while a session is hidden. The window stays the session plus the hour before (ADR-0162).
- **Consequences:** hidden sessions still do not block private bookings.

## ADR-0184 — Star-only reviews can be shown

- **Date:** 2026-12-11 · **Status:** migration `20261211100000_reviews_without_comment.sql` applied live; live since 2026-12-11 (PR #220). Changes ADR-0166's "with a comment" rule.
- **Context:** the owner wants ratings without a comment on the service pages too.
- **Decision:** any 4-5 star answered review can be switched on in /admin/atsiliepimai. Without a comment the page card is stars, name and date; the JSON-LD review has no `reviewBody`.
- **Consequences:** staff still switch each one on; the page shows the newest 6.

## ADR-0183 — A pirtininkas is told about bookings on their own sauna sessions

- **Date:** 2026-12-10 · **Status:** migration `20261210180000_session_creator_notifications.sql` applied live; live since 2026-12-10 (PR #219)
- **Context:** the owner wants whoever created a seansas to hear about its bookings, by SMS, e-mail and bell, with the guest's name and phone.
- **Decision:** a trigger records the creator in `event_creators` (not on `events`, which anon reads). `lib/session-notify.ts` sends on a new, paid or customer-cancelled ticket to an active, non-owner creator with `pirtis`. The owner types their number in the staff profile (`staff.phone`). The bell row carries `staff_id`, so only that person sees it.
- **Consequences:** sessions created before this have no creator and notify nobody. A staff cancellation is not announced. A booking paid online brings two messages (new, then paid). Each is one or more paid SMS.

## ADR-0185 — Lenis for eased scrolling, preview page only

- **Context:** the owner wanted smooth mouse-wheel scrolling on the cabin calendar preview; the site only had native glide for anchor links.
- **Decision:** add `lenis` and a `SmoothScroll` component rendered by that page alone; `allowNestedScroll` keeps dialogs and popovers native, reduced motion turns it off.
- **Consequences:** one new dependency; site-wide rollout is a separate choice.

## ADR-0200 — Article bodies are sanitised HTML from a Tiptap editor

- **Decision:** the article editor is Tiptap (StarterKit + Image + YouTube, no collaboration). The body is stored as HTML in `articles.body`. `sanitizeArticleHtml` (sanitize-html, server only) runs on save and again before render: allowed tags only, links over http(s)/mailto/tel with `rel="noopener noreferrer"`, images only from our `page-photos` bucket, iframes only YouTube (privacy mode), no scripts or inline styles. Replaces ADR-0199's plain-text body; plain-text rows still render.
- **Why:** owners asked for lists, bold, images and video; Tiptap is headless, so the toolbar uses our own buttons and tokens. Sanitising on both ends keeps stored HTML safe even if a row is written outside the editor.
- **Not included:** uploaded video files (the bucket only allows images), tables, text colours. Add when asked.

## ADR-0199 — Articles are an owner-only blog with plain-text bodies

- **Decision:** `articles` table (slug, title, excerpt, body, cover, published, published_at); owners manage it at `/admin/straipsniai`, anyone reads published rows (RLS: `published and published_at <= now()`). Body is plain text, a blank line is a new paragraph; no Markdown/HTML so nothing needs sanitising. Covers go in the `page-photos` bucket under `straipsniai/`.
- **Deviation:** the admin screen gets its rows from a Server Component and calls server actions directly (then `router.refresh()`), not through `useAdmin()`: articles are owner-only, a single list, and need no live updates, so growing the global store was not worth it.
- **Next:** rich text or Markdown if the owner asks; a link in the footer/menu once there are articles.

## ADR-0182 — Pirtis staff manage sauna sessions

- **Date:** 2026-12-10 · **Status:** migration `20261210160000_pirtis_sauna_sessions.sql` applied live; app change live since 2026-12-10 (PR #217)
- **Context:** a sauna session is an `events` row, which only `renginiai` (or `keturraciai` for tours) could write, so a Pirtininkas role with only `pirtis` could open /admin/pirtis but not save a seansas.
- **Decision:** `pirtis` gets RLS read/write on events of category `pirtis`, and passes the event server actions (save, delete, publish, held places). Not ticket creation or the ticket list.
- **Consequences:** pirtis staff cannot see who is signed up for a session, and cannot touch other events. Their writes need an empty `space_id` (`20261210170000`), so a session cannot block an event space.

## ADR-0181 — Customer cancellations stay visible in the admin

- **Date:** 2026-12-10 · **Status:** live since 2026-12-10 (PR #215); migration `20261210130000_cancelled_by_customer.sql` applied live
- **Context:** a booking the customer cancelled on /paskyra dropped out of the admin overview and calendar, the same as a staff cancellation (owner: it should stay, shown as cancelled by the user).
- **Decision:** `cancelled_by_customer` on `bookings`, `quad_rentals` and `event_tickets`, set by `cancelMyRequest`. Those rows stay in the overview's default Pardavimai list and on the calendar, labelled "Atšaukė klientas"; they hold no slot and count no revenue. Staff cancellations are unchanged.
- **Consequences:** older cancellations were filled in only where the bell still had the row (60 days). Staff can still remove a cancelled request for good.

## ADR-0180 — The site greets new subscribers and tells the owner

- **Date:** 2026-12-10 · **Status:** live since 2026-12-10 (PR #215); migration `20261210120000_newsletter_welcome.sql` applied live
- **Context:** the owner wants a thank-you e-mail for every new subscriber and an admin notification with the address. Omnisend's "Welcome Email" automation is disabled, and pop-up signups never reach the site.
- **Decision:** the site sends the thank-you through Resend and writes an owner-only bell row (`prenumerata`). The footer action does it right away; `/api/cron/newsletter-welcome` (every 5 minutes) finds the signups of the last 24 hours in Omnisend. `newsletter_welcomes` (address hash) makes it once per address. At most 60 e-mails an hour, because the footer form is public; past that the address stays unclaimed and a later cron run greets it. Someone already subscribed is not greeted again.
- **Consequences:** pop-up subscribers are greeted within about 5 minutes. A failed e-mail is logged, not retried. Over the limit, a signup older than 24 hours by the time there is room is not greeted. The address hash is keyed (`PHONE_VERIFICATION_SECRET`); the bell row holds the address itself, which the owner asked to see. If the Omnisend welcome automation is switched on again, people get two e-mails.

## ADR-0179 — Website signups in the admin are read live from Omnisend

- **Date:** 2026-12-10 · **Status:** live since 2026-12-10 (PR #215)
- **Context:** the owner wants to see who subscribed through the footer form and the pop-ups. Omnisend is the only record of them (ADR-0154, ADR-0156); it also holds about 12,000 imported contacts, which the owner left out.
- **Decision:** `/admin/prenumeratoriai` (owner only) reads the contacts tagged `source: website footer` or `source: form` on each visit and dates them by their website consent. No table, no migration. The page checks the owner role itself and fails closed, because no database rule protects this data. Omnisend's `status=subscribed` filter is not used: it returned 287 of about 12,000.
- **Consequences:** always current, but the page depends on Omnisend and `OMNISEND_API_KEY` (Contacts read). A contact whose tags are removed in Omnisend drops off the list.

## ADR-0178 — Space and food choices in CIONGO packages

- **Decision (owner, 2026-12-07):** food can be switched off (the whole food line goes). Packages without their own dome offer a "Papildoma erdvė" switch (off by default) that opens the spaces: the sauna's room is free; the glazed terrace, dome, restaurant and "Corona" cost the event calculator's rent (`SPACES`), plus any shortfall to that space's minimum food-and-drinks bill, as the calculator does. The calculator's 100-350 € team fee is not added.
- **How:** `CiongoChoice.noFood` / `venue`, `ciongoVenue`, `CIONGO_VENUE_IDS`. Food lines are named for food only ("Vakarienė", "Maistas ir gėrimai").

## ADR-0177 — CIONGO package quads no longer priced from the Mini / Midi / Maxi tours

- **Decision (owner, 2026-12-07):** the Mini, Midi and Maxi tours are being removed, and packages do not use them. A quad costs 80 € with PVM, 72 € each from 10 quads (`CIONGO_QUADS` in `lib/ciongo-packages.ts`, which also holds 5-15 quads, 2 guide quads from 11, 2 hours). This replaces the "live tour route" price of ADR-0142; changing it is a code change.
- **Not yet done:** the tour code, admin screen and `quad_tour_routes` table are still there (the routes are switched off in the database, so the public site shows no tours).

## ADR-0176 — A flat-price sauna master in CIONGO packages

- **Decision (owner, 2026-12-07):** packages charge 200 € for a sauna master, whoever leads, because the person is not known yet (before: the cheapest active master's price, folded into the wood-fired sauna line). The panoramic sauna offers it as a choice; the wood-fired sauna always includes it. Hourly hire on /pirtis is unchanged (each master's own price).
- **How:** `CIONGO_MASTER_PRICE`, `CiongoChoice.master`, `ciongoWithMaster`; `CiongoPriceSources.masterPrice` removed. The inquiry carries `master` and "Su pirtininku".

## ADR-0175 — The CIONGO package "Tipas" folds to the chosen package

- **Decision (owner, 2026-12-07):** after a CIONGO package is chosen, the other packages are hidden and "Keisti" on the heading line clears the choice and opens the list again. Only this step: ADR-0148 (all options stay in view) holds for every other booking step.
- **How:** "Keisti" sets the package to null; `ChoiceStep` only gained an `action` slot on the heading line.

## ADR-0174 — Pirtininkai come from staff accounts with a profile

- **Context (owner, 2026-12-04):** pirtininkai were typed in by hand at `/admin/pirtis`; the owner wants to give admin users a photo and description, create a "Pirtininkas" role and have the sauna pages offer those users.
- **Decision:** `staff` gets `bio` and `photo_path` (public bucket `staff-photos`, random file names). A role is marked `staff_roles.is_sauna_master` ("Pirtininkų rolė"); the name of the role does not matter. `sauna_masters` stays the public, bookable record, so `events.sauna_master_id`, `p_master_id`, `masterId` and "Pirtininkas: <name>" booking lines are unchanged. The staff-only table `sauna_master_staff` links a record to an account (not a column on `sauna_masters`, which anon reads). While linked, triggers copy name, description and photo from the profile and keep the record switched off unless the account is active and in a pirtininkai role. The owner saves the profile through `save_staff_profile` (security invoker, owner only): price, shortest session, visibility, and once, the hand-typed record the person takes over, or a new one. `/admin/pirtis` can still edit a linked record's price, hours and visibility; it can no longer add records.
- **Moving the old records:** nothing is migrated automatically: the four hand-typed records have no login e-mail. They stay offered, marked "Be paskyros", until the owner creates each person's account and takes the record over in the profile. Their ids, sessions and bookings are kept.
- **Consequences:** a pirtininkas who is switched off, loses the role or is removed disappears from booking but stays on record (a linked record cannot be deleted; removing the account unlinks it). Switching back on does not re-list: the owner turns "Rodyti rezervacijoje" on again. Public pages get only name, description, photo, price and shortest session; e-mails, roles and account ids stay behind staff RLS. Linking cannot be undone in the UI. Only owners edit profiles; staff cannot edit their own. No per-pirtininkas calendar (as in ADR-0067).

---
## ADR-0173 — No cash or pay-on-site choice for visitors (replaces ADR-0035 and ADR-0092)

- **Decision (owner, 2026-12-03):** remove the pay-by-cash option from the public site.
- **How:** the checkout dialog has no "Mokėjimas" choice, the cash receipt and the add-a-phone prompt are gone, `payOnSite` is removed from the public schemas and actions, `lib/cash-confirm.ts` is deleted. A migration revokes `confirm_cash_request`, so a signed-in customer cannot self-confirm through the API.
- **Consequences:** with Stripe on, a visitor pays by card at submit. Requests are still filed unpaid when Stripe is off, when a discount code covers the whole total (staff confirm; before, cash could confirm it at once), and by the forms that never took payment. Totals under 0,50 € can no longer be booked online with cash. Staff cash handling in `/admin` and the app is unchanged; bookings already confirmed as cash stay as they are.
- **Order:** deploy first, then apply `20261203170000`. Applied earlier, the live site would still offer cash and say "Patvirtinta" while the booking stays pending.

---
## ADR-0172 — Pet fee on stay bookings

- **Decision (owner, 2026-12-03):** a visitor coming with a pet ticks "Atvyksiu su augintiniu" and 20 € is added to the order.
- **How:** `stay_types.pet_fee` (0 = not offered; set to 20 on cabin types; camper pitches are always 0, enforced by a check constraint), `bookings.pet_fee` records the charge, both stay RPCs take `p_pet`. The database prices it; `stayPetFee()` in `lib/cabin.ts` mirrors it. The booking note gets "Su augintiniu +20 €" so staff see it.
- **Rules:** flat per booking (not per night, cabin or pet). Added before discount codes and coupons, so they apply to it too. Staff phone bookings and calculator inquiries do not add it.

---
## ADR-0171 — Gift coupon checks are limited per visitor

- **Decision (owner, 2026-12-03):** `checkCoupon` calls `check_coupon_limited` (service role, hashed IP). Ten misses in 10 minutes refuse every further check from that visitor until the oldest ages out; correct codes are not counted. Misses are kept in `private.coupon_check_misses` and rows older than a day are pruned lazily, when a later miss comes in (no scheduled job).
- **Two migrations:** `20261203120000_coupon_check_limit.sql` only adds (applied live 2026-12-03). `20261203130000_coupon_check_closed_to_anon.sql` takes `check_coupon` away from anon and authenticated; apply it only after the code is deployed.
- **Still open:** the booking RPCs (`create_sauna_booking`, `create_stay_booking`, …) are callable with the public key and answer `coupon_invalid` before the phone check refuses the insert, so they can still test codes without a limit. Codes carry 60 bits, so guessing is not practical; closing it means moving those calls behind the server or reordering the checks.

## ADR-0170 — Cloudflare Turnstile on the login-code forms

- **Decision (owner, 2026-12-03):** `LoginForm` (`/paskyra`, checkout, every booking gate) asks Cloudflare Turnstile before a code is sent. `sendLoginCode` and `requestPhoneCode` verify the one-time token on the server (`lib/turnstile.ts`). The site stays on Vercel with its DNS unchanged; no Cloudflare proxy.
- **Switch:** on only when both `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set. When on, a missing or refused token, or an unreachable Cloudflare, sends nothing.
- **Not Supabase's CAPTCHA setting:** it would require a token from every auth call, including the staff app (`mobile/`), which has no widget. So a script calling Supabase Auth directly with the public key is not stopped yet. To close that: add captcha to the staff app and staff login, pass `captchaToken` to Supabase instead of verifying it in `sendLoginCode` (a token works once), then enable the setting.

## ADR-0169 — Black Friday page and campaign code paths removed

- **Decision (owner, 2026-12-02):** the Black Friday offer ended, so `/registracija/wake/black-friday`, the header "Black Friday" link, `BlackFridayHero`, the artwork, the campaign-only discount check (`lib/wake-campaign.ts`) and the `blackFriday` option of the registration page are deleted. The old URL redirects (308) to `/registracija?abonementas=<WAKE season pass>`. `WAKE_SEASON_PASS_ID` lives in `lib/wake-season-pass.ts`.
- **Price:** the season pass is 750 EUR in `ride_plans` (live row, no change needed); with no campaign code it shows 750 EUR everywhere, 375 EUR as the first of two parts.
- **Left as history:** the `WAKEBLACKFRIDAY2026` row in `discount_codes` (expired 2026-12-01) and the old migrations; any other code still works through the normal "Nuolaidos kodas" field.

## ADR-0168 — /rezervacija opens on "Pirties seansas", with the day strip and the month calendar

- **Decision (owner, 2026-12-02):** when there are sauna sessions to join, /rezervacija opens with "Pirties seansas" already chosen and its form open (before: nothing chosen, ADR-0147). Without sessions, or with a link that names another type, behaviour is unchanged. The sauna date step shows the "Juosta / Kalendorius" switch again (opening on the month calendar) instead of calendar only.
- **Why:** the visitor sees the free sessions at once; the strip stays for those who prefer it.

## ADR-0167 — Tap to Pay on iPhone for staff-entered requests

**Context.** Staff take bookings by phone or on site and today either send a payment link or tick "Sumokėta" (cash / card) by hand. The owner wants customers to pay by tapping a card or phone on a staff iPhone in the app (Stripe Terminal, Tap to Pay on iPhone; supported in Lithuania, EUR).

**Decision.** Only staff-entered (`telefonu` / `vietoje`), unpaid, not cancelled requests can be charged, the same rule as the payment link. The server (`lib/tap-to-pay.ts`, via `POST /api/admin/mobile-action`, actions `terminalSetup` and `startTapPayment`) does two things: hands out a Terminal connection token plus the Location (`STRIPE_TERMINAL_LOCATION_ID`), and creates a card-present PaymentIntent for the request's existing staff payment (`start_staff_payment`, amount from the database, metadata `payment_id` + `source: tap_to_pay`). The app (`mobile/src/components/tap-to-pay-flow.tsx`) connects with `easyConnect`, collects and confirms. The Stripe webhook marks it paid on `payment_intent.succeeded` for tagged intents only (`onTapPaid` in `lib/stripe-events.ts`) through the same `complete_payment` + notification tail as a Checkout payment (`settlePayment`); `payments.stripe_session_id` holds `tap_<intent id>` because no Checkout Session exists. No migration. Meta / Omnisend are not told (the sale has no Checkout Session); in-person sales are not online conversions.

**Consequences.** The native module is not in Expo Go: the button renders only in a dev or store build on iOS (`tapToPaySupported`) and the SDK is required lazily. Real taps need the Apple entitlement `com.apple.developer.proximity-reader.payment.acceptance` (development first, then distribution) and a Terminal Location; neither exists yet, so `app.json` carries only the config plugin (location and Bluetooth strings) and the entitlement is added when Apple approves. Test with Stripe test keys and `EXPO_PUBLIC_TAP_TO_PAY_SIMULATED=1` (simulated reader). `payment_intent.succeeded` must be added to the Stripe webhook events. An open payment link of the same request is not expired: a customer paying it as well is caught by the existing duplicate-payment check (`needs_review`). Not done: Android, free-amount sales, events outside staff-entered requests, a retry that cancels an abandoned PaymentIntent.

---

## ADR-0165 addendum (2026-12-02) — the visit must have ended

A request is claimed only when the visit's end date is before today (Vilnius) and at most two days back; the cron's first in-window run (10:00 Vilnius) therefore sends it the next morning. The end is the checkout day for a stay, start + hours for a sauna booking or quad rental, and for an event ticket the date of start + duration (was the start date). Migration `20261202160000_review_request_event_end.sql`.

---

## ADR-0166 — Approved reviews on the public service pages

**Context.** The owner wants collected reviews (ADR-0165) shown on the page of their service: sauna on `/pirtis`, stays on `/nakvyne`, quads on `/keturraciu-nuoma`, events on the celebration pages.

**Decision.** `reviews.service` already says which page a review belongs to, so no mapping column was added; `PAGE_REVIEW_SERVICE` (`lib/review-public.ts`) maps slugs (`pirtis`, `nakvyne`, `keturraciu-nuoma`, and `sventes` / `vestuves` / `gimtadieniai` / `imoniu-renginiai` → `renginys`). Display is opt-in: new column `show_on_site` (default false), switched on by staff with "Rodyti svetainėje" in `/admin/atsiliepimai` through `set_review_visibility` (page permission `klientai`), and a check constraint allows it only for a 4–5 star review with a comment. The public reads two anon-callable functions, `public_reviews` and `public_review_summary`, which return only rating, comment, first name + last initial (`private.review_display_name`), visit date and counts; never contacts, references, tokens or ids. The section sits inside the existing "Atsiliepimai" block above the curated Google / Booking summaries and is absent without approved reviews. The Service JSON-LD gets `aggregateRating` and `review` only from those same approved, visible reviews. Pages are ISR (5 min), so an approval shows within 5 minutes.

**Consequences.** Migration `20261202120000_public_reviews.sql` applied live. Nothing shows until staff approve a review. Changing the rule is a change in one place each: threshold `PUBLIC_REVIEW_MIN_RATING` + the SQL check, approval-first vs auto-show (flip the default and the functions' filter), name format (`review_display_name`). `/renginiai` (the events feed), `/vandenlentes` and `/restoranas` have no review source and show none. Follow-up `20261202130000_review_display_name_whitespace.sql (security review): the display name splits once on any whitespace, so a tab or line break in a name cannot expose it in full.

---

## ADR-0165 — Review request the morning after a visit

**Context.** The owner wanted customers asked for a review after they visit. Customers are identified by an SMS-verified phone or a signed-in account's confirmed e-mail (ADR-0027/0028); the typed e-mail of an anonymous booking is never trusted.

**Decision.** Hourly Vercel Cron `/api/cron/review-requests` (`CRON_SECRET`, acts only 10:00–20:00 Vilnius, so the first run of the day sends and later runs retry). It calls the service-role RPC `claim_review_requests`, which picks visits that ended yesterday (or the day before, if a run was missed) and inserts one `reviews` row each; `unique (source, source_id)` makes it once per booking. Qualifying: bookings (sauna, cabin, camper; ends on the check-out day), event tickets (incl. `PR-` sessions and free registrations, `KZ-` tours) and quad rentals, with status `patvirtinta` or `ivykdyta` only (never `laukia` unpaid, never `atsaukta`). Pay-on-site confirmed bookings count. Contact: the row's phone (SMS, as for confirmations) and the account's confirmed e-mail (`account_notify_email`), both channels when both exist. A contact is asked at most once per 30 days across bookings and never after opting out (`review_opt_outs`, set by "Nebenoriu gauti tokių žinučių" on the review page; keyed by phone digits and e-mail). A failed send is retried up to 3 times, 45 minutes apart. The link `/atsiliepimas/<token>` (token = two UUIDs, 64 hex; no login; noindex) shows a star rating (1–5) and an optional comment (≤ 1000), saved once through the anon RPC `submit_review`. Reviews live in our own `reviews` table (RLS: staff with `klientai` read; all writes through security definer functions) and show in `/admin/atsiliepimai`. Optional `GOOGLE_REVIEW_URL`: a 4–5 star answer is then offered the Google review button; unset, nothing is shown.

**Consequences.** Migration `20261202100000_review_requests.sql` applied live (read-only dry run of `claim_review_requests` inside a rolled-back block found 6 sauna visits for yesterday). Sends nothing until the app is deployed with `CRON_SECRET`, Twilio and Resend set. The first run after deploy may ask for visits of the last two days. Staff-entered bookings with only a phone get the SMS (same rule as confirmations); extending to other channels is a change in the claim function. A review is not public on the site yet; showing them is a later decision.


**Addendum (short link and visit details).** The owner wanted the SMS to say what and when, and the link shorter. `claim_review_requests` now also returns `starts_on`, `visit_time` and `visit_title` (sauna: its name + start hour; stay: the stay type label; ticket: the event title + start time; quads: "Keturračių nuoma" + start hour), stored on the row so a retry sends the same text. `reviews.code` is a 9-character code from a 31-symbol alphabet without look-alikes (about 44 bits, backfilled, unique, shape-checked); the SMS link is `https://vanduomarse.lt/a/<code>` (`vanduomarse.lt` 308-redirects to www and keeps the path), the e-mail keeps the long 64-hex link, and both open the same review page. `review_by_token`, `submit_review` and `opt_out_review` accept either key, so single-use and opt-out are unchanged. Guessing a code is not practical (about 2.6 × 10^13 codes against a few thousand rows, and a hit shows only first name, visit and the single-use form); no extra rate limit was added. Security-review follow-up `20261202150000_review_code_expiry.sql`: the short code resolves only for 30 days after the request row is created (the long token does not expire); no rate limit, longer code or server-only lookup, as anon RPCs cannot keep state and the exposure per hit is a first name and a single-use form. SMS text: `Vanduo Marse: aciu uz apsilankyma! <title> <MM-DD> <HH:MM>. Ivertinkite (30 s): <link>`, ASCII, cut to stay within 160 characters. Migration `20261202140000_review_short_link_and_visit.sql` applied live.
---

## ADR-0164 — A free registration is confirmed to the visitor like a booking

**Context.** After ADR-0163 a free registration is a confirmed ticket, but the form still said "gavome. Susisieksime telefonu arba el. paštu" and `registerForEvent` sent the "request received" text with no reference (the RPC returned only the id), so the visitor got no usable confirmation.

**Decision.** `register_for_event` returns `(id, reference)`. The action reads the event, then calls `notify(service, …, reference, summary, "request", confirmed = true)`: staff are alerted and the visitor gets the confirmation SMS / e-mail with the reference (e-mail only for an account's confirmed address). The form shows "Registracija … patvirtinta. Nr. PR-…".

**Consequences.** The migration (drop and create, same limits and grants) was applied live before the app change was deployed, or the reference would be missing. Not tested with a real SMS.

---

## ADR-0163 — Free registrations are event tickets, not inquiries

**Context.** ADR-0158 let visitors register for sauna sessions and events without a seat limit through `register_for_event`, which saved an inquiry (source `renginys`). Staff saw them in /admin/uzklausos, but the calendar, the session's "asm." count and the booking sheet only read `event_tickets`, so six open-day registrations were invisible in Kalendorius (owner report).

**Decision.** `register_for_event` inserts a confirmed `event_tickets` row (total 0, status `patvirtinta`, source `svetaine`), the same shape as a paid ticket. `events.sold` is kept by the existing trigger; the capacity trigger ignores events with a null capacity. Pending `renginys` inquiries for upcoming unlimited events are copied into tickets and set to `susisiekta`.

**Consequences.** Supersedes the last paragraph of ADR-0158. Registrations no longer reach Užklausos; the optional message is dropped. The phone / account gate is unchanged (the `event_tickets` trigger). Migration `20261201150000_free_registration_as_ticket.sql`, applied live by the owner in the SQL editor. Follow-up `20261201160000_free_registration_limits.sql` (applied live by the owner) restores the abuse caps the inquiry path had: 100 free registrations per hour, 5 per contact per 24 hours, name 2–120 characters.

---

## ADR-0162 — The hour before every sauna session is closed to private bookings

**Context.** The owner asked why the panoramic sauna was free on 6 Dec 2026 while the wood-fired one was full. The open-day session (12:00–22:00, both saunas, no seat limit) closed both saunas from 12:00 only. With 10:00 opening, the panoramic sauna's 2-hour minimum still fitted 10:00–12:00, ending exactly when the session began, with no time to prepare. Bookings already keep a turnaround hour on both sides of each other, and a session with places keeps the hour after it. Nothing kept an hour before a session.

**Decision.** Every published sauna session, with or without places, keeps its saunas closed to private bookings for 60 minutes before it starts (`SESSION_LEAD_MINUTES`). The hour after is unchanged: only sessions with places get it. `private.sauna_session_slots.blocks` now starts an hour earlier, so `sauna_taken` shows that hour taken and `enforce_session_clear` refuses a booking in it. `private.guard_sauna_session` refuses to publish a session that would start within an hour of a booking's end. The app mirrors it: `sessionBlockedHours(…, leadMinutes)`, `saunaTaken` on the booking page and `sessionBlocks` for the staff chooser, form and Kalendorius. A lead that starts before midnight lands on the previous day.

**Consequences.** On 6 Dec both saunas are now taken from 11:00, so neither has a private slot that day ("Pilna"). Every session costs one more private hour in its saunas. No existing booking was inside a new lead hour when the migration ran (checked live). A session already published next to a booking is not re-checked; the guard applies when sessions are published or edited.

---

## ADR-0161 — Public calendar and calculator read hired event spaces through an anon-safe RPC

**Context.** The owner saw 11 Dec 2026 free on the /sventes calendar although staff had hired the dome and the restaurant that day. The calendar read only published events and `private_event_dates`; `space_bookings` holds customer names, phones and prices and is readable by staff only.

**Decision.** `public.booked_space_dates(p_from, p_to)` (security definer, granted to anon) returns only `(booked_date, space_id)` for live hires (`status <> 'atsaukta'`) and events with a `space_id`, from today up to 400 days ahead. A space is taken on day D when the hire overlaps D 08:00 to D+1 00:00, so a party ending at 02:00 does not take the next day; a whole-park hire returns every space. The public side groups spaces into the calculator's venues (`lib/booked-spaces.ts`): a venue is taken when any of its spaces is (Kupolas is one dome, whichever variant was hired; `kupolas-corona` takes Kupolas and Corona), and the whole park is taken as soon as anything is. A day is fully booked when all four venues are. The /sventes calendar shows "Užimta" with the taken venues, or "Visa diena užimta" without the price button; the calculator disables taken venues and drops them when the date changes.

**Consequences.** Calendar and calculator follow staff hires within the page's 5-minute revalidation. An inquiry for a taken venue is still possible only by editing state by hand; the server does not re-check it (staff confirm every inquiry). Days with some venues still free are not "full": 11 Dec shows "Užimta" with terasa and Corona open.

---

## ADR-0160 — Every booking gate uses the account login form (phone or email)

**Context.** The phone gate (`PhoneGate`) had its own number and code steps, unlike the account login (`LoginForm`: "Telefonu / El. paštu" tabs, one-time-code boxes). The owner wants every confirmation form to be that same component, with email or phone.

**Decision.** `PhoneGate` renders `LoginForm` (the number/code steps `PhoneNumberStep` / `PhoneCodeStep` are removed), with two ways through:
- **Phone:** `LoginForm phoneAsToken` confirms the number with the site's own SMS code (`requestPhoneCode` / `confirmPhoneCode`) and stores the signed phone token, as before. It works for anyone at once and inside third-party iframes.
- **Email, or an account already signed in:** an account sign-in (Supabase Auth one-time code). The gate passes the account to `ContactFields` (`useGateAccount`), which shows its confirmed contacts read-only (`AccountContactFields`, "Keisti" signs out) and files the request with `viaAccount`. `requester()` then reads the phone and email from the session.

`createEventTicket`, `createTourTicket` and `registerForEvent` now use `requester()` like the other booking actions. Inside an iframe (the /embed widgets) the gate offers the phone only, because the account cookie is blocked there. The database already accepts an account's own contacts for bookings, quad rentals and event tickets. Migration `20261130150000_event_registration_via_account.sql` extends that to event registrations (inquiries with source `renginys`).

**Consequences.** The migration is applied live (2026-11-30). An account without a confirmed phone books with its email only (the database accepts only the account's own contacts). Supersedes the gate part of ADR-0159; `EventRegister` still carries the gate and its `embedded` (no nested form) mode.

---

## ADR-0159 — Event registration always carries its own phone gate

**Context.** PR #188 put the free registration form (`EventRegister`) on the sauna booking panel for sessions without a seat limit, but without the `PhoneGate` that /renginiai wraps around it. `register_for_event` needs a verified phone (`verifiedPhone`), so a visitor could fill the form, press "Registruotis" and only then read that the number must be confirmed, with no code field or login to do it (owner report).

**Decision.** `EventRegister` renders the phone gate itself (number → SMS code → form), so every caller gets it; /renginiai's `EventRow` no longer wraps it. Inside the reservation form (`embedded`) the gate's steps and the registration render without `<form>` elements through the new `EmbeddableForm` (a `role="group"` whose button and Enter key submit only that step), and the step title is compact (`StepLabel compact`) to fit the narrow panel. A signed-in customer account does not skip the gate, the same as on /renginiai: the server action reads the gate's token, not the account session.

**Consequences.** Same SMS rules as every other public booking (no test skip, ADR-0157). The verification is shared by the tab, so a visitor verified once does not see the gate again. Letting a signed-in account register without the gate would be a separate change to `registerForEvent`.

---

## ADR-0158 — Sauna sessions without a seat limit take a free registration on the booking panel

**Context.** The owner published two "PIRTYS MARSE! atvirų durų diena" sessions (6 and 7 Dec 2026, 12:00, 600 min, both saunas) with no seat limit and no price. The sauna booking read (`getSaunaPageData`) only took sessions with a capacity (`.not("capacity", "is", null)`), because a session ticket is sold per seat through checkout. So the panel on /pirtis and /rezervacija had no sessions and its "Tipas" step offered only "Privati pirtis"; the open days showed only on /renginiai ("Registruotis").

**Decision.** Published sauna sessions without a capacity are listed on the booking panel as `registration` sessions (`SaunaEventData.registration`, `SessionRow.registration`): rate "Nemokamai" (or the set price), "Vietos neribotos", calendar cells with the person icon and "∞" (`AvailabilityCount` `unlimited`). Choosing one, or opening its `?seansas=` link, shows the existing free registration form (`EventRegister`, `register_for_event`, saved as an inquiry for staff in /admin/uzklausos) instead of putting a ticket in the plan; `spotsLeft` stays 0, so the ticket checkout (`planSauna`) can never book it. Inside the reservation form `EventRegister` renders `embedded` (no nested `<form>`, Enter submits the registration only). The older embed panel (`SaunaReservation`, /embed/pirtis) keeps ticket sessions only.

**Consequences.** No database change: RLS already exposes published, listed events, and `register_for_event` already accepts only published events without a capacity. A session with a capacity behaves as before. Registrations land in /admin/uzklausos, not in the session's ticket count (`events.sold`), so the admin list's "Registracijų: N asm." for these sessions keeps counting tickets only, as on /renginiai.

---

## ADR-0157 — The phone gate has no skip: every public booking needs the SMS code

**Context.** ADR-0023 added `PHONE_VERIFICATION_SKIP=1`, a server flag that showed "Praleisti telefono patvirtinimą (tik testavimui)" on the phone gate and let anyone book without an SMS code. The flag stayed set in Vercel Production and Preview, so the live booking page still offered the test button (owner: "remove testing, should be live").

**Decision.** Remove the skip completely: the button in `PhoneNumberStep`, the `phoneSkipAvailable` and `skipPhoneVerification` server actions, `phoneSkipEnabled()` in `lib/sms/twilio.ts`, and the flag from `.env.example`. A visitor is verified only by `requestPhoneCode` → Twilio SMS → `confirmPhoneCode`. The `next dev` shortcut (fixed code `000000` confirmed by the form, no SMS unless `SMS_IN_DEV=1`) stays: it depends on `NODE_ENV === "development"`, which no build has.

**Consequences.** Setting `PHONE_VERIFICATION_SKIP` now does nothing; the owner should still delete it from Vercel so nobody assumes it works. The database function `record_skipped_phone` (migration `20261104100000`, service role only) is no longer called; it is left in place (dropping it would need a new migration and regenerated types) and can be dropped later. Supersedes ADR-0023.

---

## ADR-0156 — Footer newsletter signup is a site form that writes to Omnisend

- **Status:** Accepted 2026-11-30 (branch `feat/footer-newsletter`).
- **Date:** 2026-11-30
- **Context:** the owner wants a "Sužinok pirmas." newsletter block in the footer, in Omnisend. An Omnisend embedded form renders only where Omnisend's script runs, which on this site is after marketing consent (ADR-0154): visitors who choose "Tik būtini" would see an empty footer.
- **Decision (owner's choice):** the block is the site's own form (`NewsletterSignup`, `components/newsletter/`, React Hook Form + Zod `newsletterSchema`) on the water-teal band above `SiteFooter`. The server action `subscribeToNewsletter` (`app/actions/newsletter.ts`) normalises the e-mail and calls `subscribeContact` (`lib/omnisend-contact.ts`), which upserts the contact through `POST /api/contacts` with the e-mail channel `subscribed`, a consent record (source "vanduomarse.lt poraštės naujienlaiškio forma", time, IP, user agent) and the tags `newsletter` and `source: website footer`. The consent checkbox is required; a hidden honeypot field drops bot submissions quietly. Shared Omnisend client config moved to `lib/omnisend.ts`.
- **Consequences:** the form works for every visitor and needs no Omnisend script or cookie. `OMNISEND_API_KEY` now also needs Contacts **write** (checked on the local key: the API answered a validation error, not a permission error). Omnisend's welcome automation, if enabled, fires for these contacts (`sendWelcomeMessage` defaults to true). Without the key, or if Omnisend refuses, the visitor sees "Nepavyko užsiprenumeruoti…". The signup does not appear in Omnisend's form reports (it is an API contact, filterable by the tag).

---

## ADR-0155 — Omnisend popups are styled in Termina from the site stylesheet

- **Status:** Accepted 2026-11-30 (branch `feat/omnisend-popup-design`).
- **Date:** 2026-11-30
- **Context:** the owner wants the "Pirtis 10%" Omnisend popup to match the brand design, in Termina. Omnisend's form builder only accepts fonts from its own list (no Termina, no custom font upload through the API) and has no per-device font sizes. Its forms render straight into the page (no iframe), and the site already loads Termina through `next/font` as `--font-termina`.
- **Decision:** `app/globals.css` sets `font-family: var(--font-termina)` on every element whose class starts with `omnisend-form-`, using `html body` plus `!important` to outrank Omnisend's own `!important` class rules. The same block hides the consent block's description row (Omnisend requires it to publish; the form shows its own "Privatumo informacija" link), squares the close button with the `--line-on-ink` hairline, and on phones (< 40rem) trims the side padding, sets body copy and field labels to 0.875rem, the consent text to 0.75rem and the headline (the text block holding a coloured span) to 1.75rem. Layout, colours and copy stay in Omnisend (form `6b0d77d4ff4f6c9041ffb193`: 1000 px wide, 31 % coral side image `public/email/pirtis-10-popup/side-panel-v4.png` drawn in Termina). Avoid `:is()` and `:not(:has())` in that block: the CSS build silently drops the whole media rule.
- **Consequences:** every Omnisend form shown on the site uses Termina with no Omnisend change; previews inside Omnisend's editor still show Montserrat. The rules depend on Omnisend's class names (`omnisend-form-…`, `-description-container`, `-close-action`, `-section-`, `-text-`); if Omnisend renames them, the popup falls back to its own styling (still usable). Collapsible "Nuolaidos sąlygos" from the design is not possible (Omnisend text blocks reject `<details>`), so the conditions are a short line under the divider.

---

## ADR-0154 — Omnisend loads after marketing consent

- **Status:** Accepted 2026-11-30 (PR #184). Needs `NEXT_PUBLIC_OMNISEND_BRAND_ID` in Vercel to take effect.
- **Date:** 2026-11-30
- **Context:** the owner built a sauna signup popup in Omnisend ("Pirtis 10%", form `6b0d77d4ff4f6c9041ffb193`) and enabled it. Omnisend popups only appear where Omnisend's launcher script runs, and since the redesign went live on www.vanduomarse.lt no page loads it. The launcher sets cookies (`omnisendSessionID`, `soundest*`) and records page views tied to the contact, so it is a marketing tracker under the ePrivacy rules the banner already enforces (ADR-0085).
- **Decision:** a new `Omnisend` tracker (`components/consent/trackers.tsx`) mounts from `ConsentManager` only when the visitor allowed marketing and `NEXT_PUBLIC_OMNISEND_BRAND_ID` (24 hex characters) is set. It pushes `brandID` and `$pageViewed`, loads `https://omnisnippet1.com/inshop/launcher-v2.js`, and sends `$pageViewed` on each App Router route change, like the Meta Pixel. The marketing category names Omnisend, its cookies are cleared when marketing is not allowed, and `CONSENT_VERSION` goes from 2 to 3 so every visitor is asked again with the new list. `/admin` and `/embed` stay untracked.
- **Consequences:** only visitors who accept marketing cookies see Omnisend popups (fewer signups than an ungated script, but lawful). Every visitor sees the cookie banner once more after the deploy. Popups and their targeting are managed in Omnisend with no code change. Alternative rejected: loading the launcher for everyone with consent asked inside the form, because the script sets its cookies before any form is shown.

---

## ADR-0153 — Sirvoy blocks keep the Sirvoy booking number

- **Status:** Accepted 2026-11-30. Migration `20261130120000_external_block_booking_no.sql` applied to the live "Vanduo" project via the Supabase MCP; all 112 live blocks backfilled by one sync run.
- **Date:** 2026-11-30
- **Context:** the owner saw six "Booking.com" houses on 31 Dec they believed were cancelled (Sirvoy booking 26850 was cancelled). The admin showed only the room and nights, so there was no way to match a calendar row to a Sirvoy booking. Checking the raw feeds showed the sync was healthy: 26850 was already gone, and the 31 Dec rooms belong to other active Sirvoy bookings (26857, 26858, 26859, 26860, 26862). Sirvoy's room iCal has no cancelled events (no `STATUS`); a cancelled booking simply leaves the feed.
- **Decision:** Sirvoy writes `SUMMARY:Booking <number>` on every event. `parseIcalBlocks` reads it (`bookingNo`, digits only), the sync passes `booking_no`, and the new nullable `external_blocks.booking_no` (check `^[0-9]{1,12}$`) stores it; `sync_external_blocks` re-created with the same signature and grants. The admin calendar titles a block "Sirvoy #26860 · Namelis 2 asmenims" (detail "Kambarys 4 · 1 n."), replacing the misleading "Booking.com" label (Sirvoy also holds front-desk bookings).
- **Consequences:** until this code is deployed, the Vercel cron (old code) sends no number and clears `booking_no` every 15 minutes; it fills again on the first sync after deploy. A closure or an event with another summary has no number and shows "Sirvoy". No guest data is read or stored.

---

## ADR-0152 — Link-only sauna sessions: published, left out of public listings, opened by id

- **Status:** Accepted 2026-11-29. Migration `20261129150000_unlisted_sauna_sessions.sql` applied to the live "Vanduo" project by the owner (SQL editor). Verified with the anon key: `events.unlisted` readable, anon sees 0 unlisted rows, `shared_sauna_session` answers. `database.types.ts` is hand-edited to match (no Supabase connector for this project in that session); regenerate it next time one is connected.
- **Date:** 2026-11-29
- **Context:** the owner: "when I create a new seansas, set it as private (not publicly visible) and share the link with friends so they can join/book." The existing "Privatus renginys" (`calendar_private`, ADR-0070) is an unpublished calendar block with no tickets, so it cannot be booked.
- **Decision:**
  - **New column `events.unlisted`.** A link-only session is `published = true, unlisted = true`, so everything that makes a session work is unchanged: it blocks its saunas (`sauna_taken`, the publish guard and the booking triggers read `published`), and the ticket RPCs (`create_event_ticket`, `create_program_ticket`, the Stripe reservation path) are security definer and check `published`, so friends book it exactly like a public session.
  - **Hidden by RLS, not by app filters.** `anon read published events` and `renginiai events read` now require `published and not unlisted` for anyone without an events permission, so every public listing (/pirtis, /rezervacija, /renginiai, /api/availability, /kainos, embeds) drops it without code changes, and the REST API cannot enumerate it. Staff with `renginiai` / `keturraciai` / `apzvalga` still see everything.
  - **The link is the event's uuid.** `/rezervacija?veikla=pirtis&seansas=<id>` (`saunaSessionShareHref`). `getSaunaPageData(window, sharedSessionId)` calls the new `public.shared_sauna_session(p_id)` (security definer, published + unlisted + `pirtis` + capacity set + not past) and adds the row to that visitor's sessions, so the existing `seansas` handling opens it. No public read exposes event ids (`sauna_taken` returns hours only), so the uuid works as the secret; a separate token was not needed.
  - **Admin:** `EventDialog` Matomumas has "Tik su nuoroda (draugams)" for sauna sessions (`EventVisibilityField`); it requires a seat limit. Saving shows a toast with "Kopijuoti nuorodą"; reopening shows the address with a copy button (`SessionShareLink`). Lists show a "Tik su nuoroda" badge and a "Kopijuoti nuorodą" menu item. The publish switch keeps the mode (hiding and re-publishing a link-only session leaves it link-only).
- **Consequences:** apply the migration before deploying (the save action writes `unlisted`; before the migration the public page just logs the missing RPC and shows no shared session). Only /rezervacija opens a shared session: /pirtis reads cached public data, so a link pointed there finds nothing; the admin always copies the /rezervacija address. Anyone the link is forwarded to can book; to stop it, switch the session to Juodraštis or delete it (a new link means a duplicate, which gets a new id). The shared session also appears in that visitor's session list and calendar on /rezervacija, which is intended.

---

## ADR-0151 — A sauna session can use several saunas; staff can book several saunas at once

- **Status:** Proposed (draft PR from `feat/multi-sauna-sessions`; migration `20261129120000_multi_sauna_sessions.sql` NOT applied).
- **Date:** 2026-11-29
- **Context:** the owner: "make sure I can create a booking or a seansas with both sauna types, e.g. a seansas whose activity is in both or all saunas; now it allows only one." A session's sauna was only its `place` text (one sauna name, optionally "Sauna · attendant"), and every rule that keeps sessions and private bookings apart assumed the session ran in the main sauna (`pirtis-marse`): the database (`enforce_sauna_block_free`, `sauna_taken`, the publish guard, and the live-only `enforce_session_clear` from migration `session_blocks_private_sauna`, from the never-merged branch `feat/session-blocks-private-sauna` whose ADR number was later reused), the public booking page (`saunaTaken`), the staff grid and the agent tools (`SESSION_SAUNA_ID`). The staff form booked one sauna per reservation.
- **Decision:**
  - **Storage: `events.sauna_ids text[]`, not a join table.** It fits the codebase (saunas already keep `features` / `photos` as arrays, events are read with `select *` everywhere, the admin store holds whole rows) and needs no extra query or RLS. Validity is a trigger (`events_sauna_ids`, `private.normalize_event_sauna_ids`): blanks and repeats dropped, every id must be a sauna (23503 `sauna_missing`), other categories always `{}`. A session written without ids (an older app, `materialize_sauna_events()` templates) gets them from its place name (`private.saunas_named`, "A + B · attendant" understood), else `pirtis-marse`, the old rule. A sauna's id change or deletion follows into the arrays (`saunas_follow_events`). Existing sessions are backfilled the same way.
  - **`place` stays the readable label** ("Malkinė pirtis + Suomiška sauna", `saunaSessionLabel`), so every existing display keeps working; an old attendant suffix is kept while no master is chosen; over 80 characters it becomes "First ir dar N".
  - **Every selected sauna is blocked.** `private.sauna_session_slots` returns one row per (session, sauna) with the session slot and the blocked window (slot + 60 min for a session with places). `enforce_sauna_block_free` (no private booking during a published session), `enforce_session_clear` (no booking during a session with places or the hour after; recreated here so it finally has a file), `sauna_taken` (now also lists that hour after, which the database already refused) and the publish guard (`private.guard_sauna_session`, also when saunas are added to a published session) all work per sauna. The app mirrors it: `sessionSaunaIds` / `sessionBlockedHours` (`lib/sauna-events.ts`), `saunaTaken` on the booking page, `sessionBlocks` / `saunaAvailability` / `saunaSessionAt(…, inSauna)` (`lib/admin/occupancy.ts`) for the staff chooser, the booking form, the Kalendorius grid and the agent tools. Ids first; name matching only for an old row without ids.
  - **Seats stay one shared count**; a multi-sauna session is one event, so it is listed once everywhere (calendar, lists, /rezervacija, /renginiai) with its saunas named; ticket purchase is unchanged.
  - **Staff booking of several saunas:** the form's sauna field is a multi-select (`SaunaMultiPicker`, "Visos pirtys"); starts and lengths offered are those free in every ticked sauna. One sauna keeps the old path (`createBooking`). Several go through `createSaunaBookings` → `public.create_staff_sauna_bookings(jsonb)`, one `bookings` row per sauna inserted with its extras in one transaction (security invoker, RLS `rezervacijos`, explicit permission check), so a conflict in any sauna leaves none. Pricing is server-side with the existing helpers (`quoteSaunaGroup` in `lib/admin/sauna-group-booking.ts`: `sessionPrice` per sauna, the party split as evenly as the saunas allow, a picked extra charged once on the first sauna that offers it, "Visa diena" to each sauna's own closing). "Kita kaina" and a discount code apply to the whole reservation and are split across the rows in proportion to their prices (`splitTotal`, exact cents); the code is stored once, on the first row, with the whole discount, so it counts as one use. "Nesumokėta" puts all rows into one staff payment (`start_staff_payment` with all references; `openStaffPayment` / `requestStaffPayment` take several), one link by e-mail and SMS; if the link fails, all rows are removed again.
- **Consequences:** apply the migration before deploying the code (the code also works on the old schema: it reads ids when present and falls back to names, but the database keeps blocking only the main sauna until the migration runs). The live session placed "Suomiska sauna" (no diacritics) matches no sauna name and is backfilled to `pirtis-marse`, exactly as it is treated today; the owner should open it once and tick the right saunas. The public grid now also hides the hour after a session (the database refused it already). Resending the link from one row of a grouped unpaid reservation returns the group's open payment; after the link expires, a resend starts a payment for that row only (as for any grouped staff payment). Not done: editing an existing private booking to more saunas (staff cancel and create again), and the mobile admin app (it shows the label and does not check sessions).

---

## ADR-0143 — Paid orders are sent to Omnisend from the Stripe webhook
## ADR-0149: No long dashes in site text

- **Status:** Accepted (owner, 2026-11-29).
- **Context:** the copy used "–" both as a sentence dash and in ranges ("17:00–19:30", "I–IV"); the owner wants none: "niekur nenaudojam ilgų brūkšnių, čia visame puslapyje galioja".
- **Decision:** no "–" or "—" in any text a visitor or staff member reads (UI, SEO copy, errors, messages, database text). Sentences are rewritten with a comma, colon or a new sentence; ranges, generated or written, use a short hyphen. Code comments, developer-only errors and the admin agent's system prompt are out of scope. The SMS normaliser keeps turning any stray long dash into "-".
- **Consequences:** about 190 strings changed in `app/`, `components/` and `lib/`. The generated session time "17:00-19:30" and everything that splits it now use "-". Migration `20261129120000_no_long_dashes.sql` fixes one `spaces.blurb` and the `private.space_window_taken` clash message (the owner runs it in the SQL editor).

---

## ADR-0148 — Choice steps keep every option in view (the fold and "Keisti" are dropped)

- **Status:** Accepted (owner, 2026-11-28). Supersedes ADR-0146.
- **Date:** 2026-11-28
- **Context:** ADR-0146 folded a one-of-several booking step onto the picked option, with a "Keisti" toggle to reopen the list: first on the quads page, then on every booking panel. Seeing it on the sauna "Tipas" (folded to "Privati pirtis" with "Keisti"), the owner asked to drop it everywhere and keep things as they were before ("nedarom niekur to keisti, paliekam kaip buvo prieš tai").
- **Decision:** every `ChoiceStep` shows all its options at all times, the chosen one highlighted (`aria-pressed`). Nothing folds, there is no "Keisti" / "Uždaryti" toggle, and a pick moves neither focus nor the page. Kept from ADR-0146: the shared `ChoiceStep` markup, and later steps stay hidden until the earlier choice is made. On /rezervacija the "Ką rezervuoji?" row shows every type, also when a link names one, with the info button at the end of the row as before.
- **Consequences:** comparing options costs no extra tap, but a panel is longer after a pick (the CIONGO "Tipas" keeps its seven tiles above the next step). `ChoiceStep` loses `selectedKey`, `pickSignal` and `initiallyFolded` and gains `aside` (the end-of-row slot). `CiongoPackageProvider` no longer counts picks, and the CIONGO info popup picks its package as it closes.

---

## ADR-0147 — One booking per visit; booking buttons act where the visitor is

- **Status:** Accepted (owner, 2026-11-28). Phase 1 implemented the same day (see the changelog and `obsidian/frontend/ux-audit-2026-11-28.md`).
- **Date:** 2026-11-28
- **Context:** `/rezervacija` lets a visitor combine a sauna, a cabin and a quad tour into one "Dienos planas" before a single
  checkout. Service pages book one activity in their own panel. The two therefore look and word things differently (the same
  sauna price is "Galutinė" on /pirtis and "Preliminari" in the plan). The header "Rezervuok" also leaves a service page for
  `/rezervacija`. The owner wants the site dead simple and without logical jumps.
- **Decision:** a visit books exactly one thing (a sauna session, a private sauna, a cabin stay, a CIONGO package, a wake
  order…). Choosing another activity on `/rezervacija` starts that booking fresh. There is no combined plan, no "included" dots
  and no "Dienos planas". "Rezervuoti" and "Siųsti užklausą" open the checkout or the request form in place (panel or dialog)
  and never send the visitor to another page first. On a service page the header "Rezervuok" leads to that page's own
  booking panel.
- **Revised (owner, same day):** the header "Rezervuok" always leads to the general `/rezervacija` again. Scrolling to the service page's own panel looked dead on desktop, where that panel is always on screen. Only on /rezervacija itself does it bring the booking card into view, so the choice isn't lost. The in-panel buttons (cards, schedule) still act in place.
- **Phase 2 (same day):**
  - /rezervacija's Nakvynė tab uses `StayServiceBooking` like /nakvyne (type first).
  - The old dates-first list is removed: `ActivitiesStep`, `StayOptions`, `SaunaOptions`, `SessionList`, `SaunaFilters`, `SaunaHourlyOptions`, `MasterPicker`, `QuadTourCard` and the `WhenStep` component.
- **Phase 4 (same day), celebrations follow the same pattern as bookings:**
  - Each celebration page (/sventes, /vestuves, /gimtadieniai, /imoniu-renginiai) prices in its own panel. /skaiciuokle is the general calculator ("Šventės skaičiuoklė" in the nav), as /rezervacija is for bookings.
  - Every "get a price" button reads "Skaičiuoti šventės kainą" and leads to `/sventes#rezervuoti`.
  - The /sventes calendar hands a picked day to the calculator.
  - Celebrations and the CIONGO packages link to each other (hidden pages excluded).
- **Consequences:** `ReservationFlow` can drop the multi-activity `picks` bookkeeping (and the cross-activity time clashes it
  guards against), and `PlanPanel` can show the one booking's lines with a single total. Service pages and `/rezervacija`
  can share one summary. A guest who wants a sauna and a cabin books twice. The checkout and the server actions still accept
  several lines, which does no harm.

---

## ADR-0146 — A long choice list folds into the chosen item once picked

- **Status:** Superseded by ADR-0148 (owner, 2026-11-28): nothing folds any more.
- **Date:** 2026-11-28
- **Context:** the /keturraciu-nuoma booking panel opens with seven package tiles (about a full phone screen). After a pick the visitor could not tell anything had happened. Scrolling down to the next step ("Žmonių") was tried, but the owner found it landed "ne ten": a long jump on phones that hid what was picked, and an inner scroll of the sticky panel on desktop.
- **Decision:** once picked, the list shows only the chosen tile, at full width, with a "Keisti" toggle top-right (`aria-expanded` / `aria-controls`) that reopens the whole list. The next step then sits directly under the choice. Focus stays on the chosen tile. The page scrolls only when the fold leaves the step heading above the screen. Entry points from elsewhere ("Rinktis" on cards and in the info popup) end in the same folded state.
- **Consequences:** the panel reads as a step-by-step form with the choice always visible, and needs no long scrolls. It costs one tap ("Keisti") to compare packages again.
- **Extended site-wide (2026-11-28, owner: "darom visame puslapyje tokį patį UX sprendimą"):** every one-of-several booking step uses the shared `ChoiceStep` (`components/booking/choice-step.tsx`). That covers the CIONGO "Tipas" and "Pirtis", the sauna "Tipas", "Pirtis", "Trukmė" and "Pirtininkas", the cabin "Tipas", the /rezervacija stay "Paslauga" and the wake "Paslauga" and its options. Later steps are hidden, not greyed out, until the earlier choice is made ("nesimato nieko kito, kol nepaspaudi"). This replaces the sauna panel's `StepLock` overlays and red "Pirmiausia pasirinkite …" hints, since nothing can be tapped too early now. A preselected default (2 val., Be pirtininko, the package's sauna) stays open until the visitor picks in that step. The /rezervacija activity chips stay an open row: they switch forms, they are not a choice that folds.

---

## ADR-0145 — The sauna schedule hands a picked day to the booking form by remounting it

- **Status:** Accepted.
- **Date:** 2026-11-28
- **Context:** on /pirtis the schedule (`SaunaServiceSchedule`) and the booking panel (`ReservationFlow` → `SaunaServiceBooking`) are separate client trees under `LiveActivityProvider`. The owner wants a day picked in the private-hire calendar to fill the form.
- **Decision:** a small context (`ScheduleRequestContext`, `components/services/schedule-request.tsx`) provided next to the live data holds the last request `{ day, venueId?, nonce }`. `BookingFlow` keys `ReservationFlow` by the nonce and passes the day, `initialSaunaMode: "private"` and `initialSaunaVenue` (set only when one sauna is free that day). The form's own state is not driven from outside; it starts again from these initial values.
- **Consequences:** simple and keeps `ReservationFlow` uncontrolled, but anything the visitor had already chosen in the form is reset when they pick a day in the calendar. The /rezervacija page is unaffected (no provider request).

---

## ADR-0144 — CIONGO's own bookings read from their public Odoo calendar (interim)

- **Status:** Accepted (interim, until CIONGO gives API access).
- **Date:** 2026-11-28
- **Context:** CIONGO's quads are booked on their site too, so a day can look free here while their quads are out. They have no feed for us yet; the owner chose to read their public booking calendar for now.
- **Decision:** `lib/data/ciongo.ts` POSTs to Odoo's public `/appointment/10/update_available_slots` (MIDI; the routes share the quads).
  - **Requests:** one per month covering our availability window and per group size 1…`max_resource_capacity` (11), cached with `fetch` `force-cache` + `revalidate` 1800 s (tag `ciongo-availability`), 5 s timeout.
  - **Parsing:** `lib/ciongo-availability.ts` (pure, tested) reads each day's `data-available-slots`. A day's free quads = the largest group it is still offered for; 0 when not offered at all. Days offered at the maximum are left out (not limiting, since Odoo can't show more).
  - **Fewer requests (same day):** each month is asked for 5 (a tour's minimum) and the maximum first, then 6–10 only where needed, at most 4 at a time. Days under 5 count as 0.
  - **Use:** `getQuadPageData` adds `partnerFree`; `quadTourSlots` caps each day's free quads by it, so every public tour picker and the CIONGO package calendar show "Pilna" when CIONGO is booked out.
  - **Failure:** any error → `null` → our own data only.
- **Consequences:**
  - **Load:** about 11 × months requests per 30 min on their site, only when our pages are rendered. First render after expiry is slower (~3–5 s in dev).
  - **Fragility:** it breaks silently (falls back) if CIONGO changes their Odoo setup or appointment id.
  - **Not covered:** the database booking function doesn't check it (staff confirm requests anyway); quad rentals by the hour aren't capped.
  - **Next:** replace with their Odoo API or an iCal feed when available.

---

## ADR-0143 — Quad tours need two days' notice; CIONGO calendar sync needs their Odoo access

- **Status:** Accepted (notice); sync proposed.
- **Date:** 2026-11-28
- **Context:** CIONGO brings its quads from Poderiškiai to the park, so a tour can't be booked for today or tomorrow. The owner also asked to mirror CIONGO's own bookings (their site, ciongo.lt, runs on Odoo: tours are shop products / Odoo Appointments, 20 quads shared with their own Poderiškiai tours) so our calendar shows when their quads are taken.
- **Decision:** the notice is one constant, `QUAD_TOUR_LEAD_DAYS` in `lib/quads.ts`, applied in `quadTourStarts` (all public tour pickers) and in `create_quad_tour_rental` for non-staff (migration `20261128120000`). Calendar sync is not built: it needs CIONGO's consent and an API user on their Odoo (XML-RPC / JSON-RPC, read-only on bookings), or an iCal / Google Calendar feed they publish. Reading their public calendar was first ruled out, then chosen by the owner as the interim (ADR-0144).
- **Consequences:** staff can still book a sooner day by hand. When CIONGO grants access, a scheduled server job can store their busy quads per day and hour in a new Supabase table read by `quadTourStarts`.
## ADR-0150 — Paid orders are sent to Omnisend from the Stripe webhook

- **Status:** Accepted (merged, PR #175).
- **Date:** 2026-11-27
- **Context:** the owner wants to see which email campaigns sell (first the WAKE Black Friday campaign). Omnisend credits revenue to a campaign only when it receives the order; the site is a custom store, so nothing reached Omnisend. GA4 already sees purchases with `utm_source=omnisend`, but only for visitors who accepted analytics cookies and reached the return page.
- **Decision:** `lib/omnisend-order.ts` (`reportOrderToOmnisend`) is called from the Stripe webhook beside the Meta report (`reportSale` in `lib/stripe-events.ts`). It reuses `verifyPurchase` from `lib/meta-purchase.ts` for the paid order and the buyer's e-mail, and sends a `placed order` v2 event with `origin: "api"` and `totalPrice` (required for Omnisend revenue reports). It sends only when the buyer's e-mail is already an Omnisend contact: a purchase never adds a non-subscriber to the email tool. No cookie consent is required: the buyer is the shop's own customer and existing contact, and the data goes to the shop's own email processor, not an ad network.
- **Consequences:** Omnisend reports show orders and revenue per campaign once `OMNISEND_API_KEY` is set in Vercel. A pass paid in parts counts its deposit (the money received), the same as Meta and GA. A buyer who pays with a different e-mail from the one they got the campaign on is not credited. Stripe retrying an already-handled coupon or plan event could send a second event (Omnisend does not de-duplicate live events); rare. Payments confirmed by staff rather than Stripe are not sent. The privacy policy should list Omnisend as a processor of order data.

---

## ADR-0142 — CIONGO packages are priced in one lib file and sent as inquiries

- **Status:** Accepted.
- **Date:** 2026-11-27
- **Context:** the owner wants the five packages of the CIONGO x Vanduo Marse offer sheet on the site, each with a choice between the Finnish sauna (3 h, 210 € Mon–Thu / 270 € Fri–Sun) and the wood-fired sauna with a sauna master (530 € / 600 €), selectable in the right-hand panel. Answers: a request to the team (not a booking), group of 5–15 people, on the quads page.
- **Decision:** `lib/ciongo-packages.ts` holds the packages (items, program, photos) and the sheet's own prices (food and dinner per person, dome, cabins 50–60 € per person, the wood-fired sauna with a master). Quads come from the live tour route (`quadTourUnitPrice`, so 80 € / 72 € from 10) and the Finnish sauna from its `saunas` row (3-hour price + extra-guest fee); I–IV vs V–VII follows `isWeekendDay` (Fri–Sun). The dome of package 5 is shown with PVM (500 € + 21 % = 605 €). /keturraciu-nuoma gets a "Paketai" section, and its booking panel offers only the packages (heading "Tipas"; the owner dropped the tour-only form there the same day — plain tours stay bookable on /rezervacija); both share `CiongoPackageProvider`. Sending uses `create_inquiry` through the new shared `QuoteRequestForm`, with `calculator_input.saunas` so staff can book the sauna from the request; quads, food and cabins are arranged by staff.
- **Consequences:** changing a sheet price is a code change in one file (no admin screen yet). Totals differ from the sheet only where it left PVM out (dome) or when the group is not 10. Nothing is held until staff confirm.
- **Amendment 2026-11-28:** 1 or 2 people ride a quad, so the panel counts people (route minimum up to 2 × `max_units`, i.e. 5–30) and quads (`ciongoQuadRange`: from ceil(people / 2), never under `min_units`, up to one per person, never over `max_units`) separately. Quads are priced per quad and per quad count (the group price from 10 quads); sauna, food and cabins per person. The sauna's `max_party` (20) is not enforced: above it a note says the team agrees sauna time. The same day the owner dropped "Vakarėlis su nakvyne" (four packages remain); `overnight: "included"` stays supported (used again by Draugų savaitgalis). Later that day: packages carry `basePeople` (the quoted group; Komandos vakaras 20) and `nights`, are sorted by price per person, and items may be `optional` (added through `CiongoChoice.extras`), which is how the build-your-own "Sudėk pats" works without a separate form; it is flagged `custom` and always listed last. After the page audit: `maxGuests` decouples guests from quad riders (people up to it, quads from the tour minimum); the sauna's extra-guest fee is counted only up to `maxParty` (a bigger group shares it in turns, agreed by the team); `sauna` sets a package's own sauna for its "nuo" price; `weekend` packages price the sauna at the Fri–Sun rate. The wood-fired sauna with a sauna master is no longer a sheet constant: it is the `saunas` 3-hour rate plus the cheapest active master (`masterPrice`), so CIONGO and /pirtis always agree. Big events ride in up to 3 runs (`runs`), each charged as its own tour; the group price is judged per run, because each run is a separate departure.

---

## ADR-0141 — One quad tour with a group price and guide quads taken from the fleet

- **Status:** Accepted.
- **Date:** 2026-11-27
- **Context:** the owner (CIONGO) wants one tour instead of Mini / Midi / Maxi: the Midi route at 80 € per quad, 72 € per quad from 10 quads, at most 15 quads per booking, and from 11 quads two guides who ride two more quads of the same fleet. Prices and limits must stay editable in the admin and re-priced by the database (ADR-0053).
- **Decision:** the rules are columns of `quad_tour_routes` (`max_units`, `group_from` + `group_price`, `guides_from` + `guide_units`), not code constants. The guides' quads are part of the rental's stock: `quad_rentals.units` = customer + guide quads (so availability, the capacity trigger and the allocations view need no change), `guide_units` records how many are the guides', `riders` = customer quads. `create_quad_tour_rental` checks `min_units`..`max_units`, takes customer + guide quads, and charges the group price to every quad once the group size is reached. Mini and Maxi stay as inactive rows (old bookings point at them). The UI uses `quadTourUnitPrice`, `quadTourGuideUnits`, `quadTourMaxUnits` (largest customer count that fits with its guides), `quadTourPriceLabel`, `quadTourUnitsNote` in `lib/quads.ts`.
- **Consequences:** a start with 12 free quads takes at most 10 customers (11 + 2 guides do not fit). Guide quads count as sold in a tour event's `sold` (`sync_tour_event_sold` sums `units`). The mapper falls back (max 15, no group price, no guides) until the migration runs, so the deployed app works either way; before the SQL runs the DB still prices 79 € and allows 20.
## ADR-0140 — Sauna bookings are Meta `Schedule`, event enquiries stay `Lead`

- **Date:** 2026-11-27
- **Status:** accepted
- **Context:** the owner (for their ads) wants a celebration/event enquiry to count as a Meta `Lead` and a sauna booking as `Schedule`. Until now every request sent without online payment, sauna included, was `Lead`.
- **Decision:** `trackLead` sends Meta `Schedule` instead of `Lead` when the kind is `sauna` or `sauna_session` (`isScheduleKind` in `lib/analytics.ts`); every other kind (event enquiry from the calculator, stay, quads, event registration) stays `Lead`. A sauna booking paid online keeps its `Purchase` and also sends `Schedule` from the paid return page (`eventID` `schedule-<transactionId>`, so a reload counts once), with its Conversions API copy through `reportMetaEvent` (`Schedule` added to `CAPI_EVENTS`). Google Analytics is unchanged (`generate_lead` / `purchase`).
- **Consequences:** sauna bookings no longer show up as `Lead` in Meta. A /rezervacija plan that mixes a sauna with a stay or quads is reported as kind `reservation`, so it stays `Lead`. A paid sauna booking whose buyer closes the tab before the return page gets its server `Purchase` from the webhook but no `Schedule`.

---

## ADR-0139 — The WAKE season pass can be paid in two halves; the code is issued only when the balance is paid

- **Status:** Accepted (draft PR from `feat/wake-pass-part-payment`). Migration `20261127130000_plan_pass_part_payment.sql` NOT applied yet. Builds on ADR-0109 (plan passes) and reuses the link pattern of ADR-0112 / ADR-0113.
- **Date:** 2026-11-27
- **Context:** the Black Friday copy promises "mokėk dalimis". The owner decided: only the WAKE season pass bought online (`plan_passes`, plan `52e95927-…`, including the Black Friday page and "Perku draugui"); a 50/50 split of the final price after discount; no deadline for the second half, staff send the link from /admin; the code is issued only when everything is paid. Online passes were also missing from Apžvalga → Pardavimai.
- **Decision:** `plan_passes` gets `payment_plan` (`visa` / `dalimis`), `deposit_amount` = round(price / 2, 2), `balance_amount` = price − deposit (both ≥ 0,50 €, checked by a constraint and by `create_plan_pass`, which refuses `dalimis` for any other plan), the balance session / payment intent / paid time, and `deposit_refunded_at` / `balance_refunded_at`. New status `dalinai_apmoketa` ("Apmokėta dalis"): the deposit is in, no code, cannot be attached (`redeem_plan_pass` still wants `apmoketa`). The buy form offers "Visa suma" (default) or "Mokėti dalimis" with both amounts, only for the WAKE season pass while both halves reach 0,50 €; the action refuses it for other plans and treats a request without the field as a full payment. The deposit is a normal pass Checkout (`plan_pass_part: depozitas`); the webhook calls `complete_plan_pass_payment(..., p_balance => false)`, which moves the pass to `dalinai_apmoketa`, and the buyer gets a "pirmoji dalis" e-mail. Staff open the pass from the sales list (new `SaleTarget` kind `pass`, `PassSheet`) or from Apyrankės → Kodai and press "Siųsti likučio nuorodą" or "Kopijuoti nuorodą" (`getPassBalanceLink`, needs `apyrankes`, the page whose permission can read passes): `lib/plan-pass-balance.ts` reuses the pass's open balance Checkout Session or makes a new one of 23 h 55 min (`STAFF_LINK_MINUTES`), with `plan_pass_part: likutis`, remembered by `attach_plan_pass_balance_session` (expected-session guard against two staff renewing at once). The webhook routes that metadata to `p_balance => true`; the paid balance issues the code and goes down the same code e-mail path as a full payment. An expired deposit session cancels the pass as before; an expired balance session leaves it part-paid. Refunds are matched to either payment intent (`refund_plan_pass_payment` now returns `part` and `outcome`): a full-payment refund behaves as before; a deposit refund cancels an unattached pass (staff are told to refund the balance too if it was paid); a balance refund puts a paid, unattached pass back to `dalinai_apmoketa` (its code stops working until the balance is paid again); an attached pass is only reported, as before. Sales: online passes are listed under Vandenlentės; unpaid ones are left out, cancelled or refunded ones do not count, a part-paid one counts only the deposit (status "Apmokėta 300 € · Likutis 300 €"), a paid one the full price; the till purchase logged when a pass is attached is left out so the pass is counted once. Meta / GA: the purchase is reported once, with the deposit, worth the deposit (the money received); the balance is not reported again.
- **Consequences:** a split pass with no balance stays `dalinai_apmoketa` indefinitely; there is no reminder, SMS or deadline (the earlier idea of an April 17 reminder and keeping the deposit was not built). A signed-in member buying through `MemberPlanCheckout` (`rider_plan_orders`) cannot split; only the anonymous pass flow can. The sales list sees passes only for staff with `apyrankes` (RLS) and only the loaded window (every paid / part-paid one, the latest 300 attached or cancelled). A balance payment with a wrong amount is flagged to staff and its payment intent is remembered only until a correct balance arrives. Code deployed before the migration keeps working (new parameters have defaults, new result columns are appended), but the new code needs the migration before the "Mokėti dalimis" choice works.

---

## ADR-0138 — Google Tag Manager loads after consent and passes the choice through Consent Mode v2

- **Status:** Accepted.
- **Date:** 2026-11-27
- **Context:** the owner wants Google Tag Manager (`GTM-5KK2VHQS`) to manage tags without code changes. Since ADR-0085 no optional tracker loads before consent, and GA4 and the Meta Pixel are loaded directly.
- **Decision:** `NEXT_PUBLIC_GTM_ID` (validated `GTM-…`). `GoogleTagManager` mounts only when the visitor allowed analytics or marketing. Before gtm.js it pushes `gtag('consent','default', …)` with `analytics_storage` from the analytics choice and `ad_storage`, `ad_user_data`, `ad_personalization` from the marketing choice; a wider choice later is sent as `consent update` (withdrawing reloads the page, as before). GTM counts as both categories in the banner ("Google Tag Manager" under analytics, "Google žymos" under marketing); `_gcl_*` cookies are cleared with marketing. `CONSENT_VERSION` is 2, so everyone is asked again. No `<noscript>` iframe: without JavaScript there is no consent.
- **Consequences:** the container must not add a GA4 tag while `NEXT_PUBLIC_GA_MEASUREMENT_ID` loads GA directly (double counting); either keep GA in code or move it into GTM and unset the env variable. Tags that ignore Consent Mode still only run after some consent, never before. The site's own GA events still go through `gtag` into the same `dataLayer`, so GTM triggers can use them.

---

## ADR-0137 — Owners can switch a service page off

- **Date:** 2026-11-26
- **Status:** accepted
- **Context:** the owner wants to turn a service page (e.g. Keturračiai) off from /admin/puslapiai so it no longer shows on the home page or in the menu.
- **Decision:** a `hidden` column on `page_content` (migration `20261126170000_page_content_hidden.sql`, applied), not a key inside the `content` JSON, so it is not an "edit" and survives "Grąžinti numatytuosius". Saving an empty override now keeps a row that is still hidden; switching a page back on deletes a row that only carried the flag. Each tab in /admin/puslapiai has a "Rodomas svetainėje" switch (`PageVisibilityCard`) and hidden tabs carry a "Paslėpta" badge. Action `setPageHidden` (owner only) revalidates the whole site (`revalidatePath("/", "layout")`). A hidden page answers 404 and is left out of: the header nav and menu panel (`MainHeader` is now a server wrapper that reads `getHiddenServiceSlugs()` and passes the filtered links to `MainHeaderClient`), the home page activity tiles and filter counts, the footer, /kainos and the sitemap. Href helpers in `lib/hidden-pages.ts` (tested).
- **Consequences:** only the service page and links to it go. Booking the same activity in /rezervacija (e.g. the Keturračiai tab) is unaffected, and the hand-written CTAs on the home page that point at /sventes stay. Tile numbers ("02 / IŠSITAŠKYK") are fixed copy, so hiding one leaves a gap in the numbering.

---

## ADR-0136 — An event can be held in an event space and books it while it runs

- **Date:** 2026-11-26
- **Status:** accepted
- **Context:** the owner wants Erdvės to work like Pirtis: a pirtis has its seansai, an erdvė should have its renginiai. Create a renginys, pick the erdvė, and the space is booked for it. Until now an event only had a free-text `place`, and nothing stopped a hire in the same space at the same time.
- **Decision:** nullable `events.space_id` (FK `spaces`, on delete restrict; spaces are never deleted anyway). An event in a space needs `duration_minutes` (CHECK `events_space_needs_duration`); its window is start to start + duration. Two triggers (security definer, so they see every row whatever the staff member's own permissions): `events_space_free` refuses an event whose space is taken by a live hire or another space event, `space_bookings_events_free` refuses a hire that overlaps a space event. Same clash rule as hires: same space, or either side whole park; touching ends do not clash. Error 23P01, hint `space_taken`. The client checks the same rule on submit (`spaceTakenBy`, `eventWindow` in `lib/space-booking.ts`) and the hire dialog greys out spaces taken by events. `renginiai` staff may now read `spaces` (they pick one). No separate booking row is created for the event: the event itself occupies the space, so moving or deleting it frees the space with no second record to keep in step. /admin/erdves is laid out like /admin/pirtis: a card with tabs Renginiai (events with a space, "Naujas renginys" preselects the first active space) and Nuomos (hires, "Nauja nuoma"), and the spaces card on the side. The general event dialog also offers "Erdvė" for every non-sauna category. Migration `20261126160000_event_space.sql` (applied).
- **Consequences:** the calendar and Užimtumas still show space events as events, not as space occupancy. Tickets for a space event are sold as for any event (Nauja rezervacija → the event). An event without a space behaves exactly as before.

## ADR-0135 — Stay base prices stay required; they are the off-season price

- **Status:** Accepted.
- **Date:** 2026-11-26
- **Context:** the owner left the three base "Kaina € už naktį" fields empty when adding a winter season (26 Nov – 1 May) and got "Įveskite kainą". Two options: make the base prices optional when seasons cover the whole booking window, or keep them required with a clearer meaning.
- **Decision:** keep them required. The booking window moves every day and a season gap (or a night after the last season) must still have a price; `stay_types` price columns stay `not null`, and the database pricing (`private.stay_night_rate`) keeps its simple fallback. Instead the dialog calls them "Bazinė kaina € už naktį" with the hint "taikoma naktims, kurios nepatenka į jokį sezoną; jei sezonai dengia visą laikotarpį, įrašykite tą pačią kainą", the error reads "Bazinė kaina: įveskite kainą", and a new season starts pre-filled with the base prices.
- **Consequences:** no migration. A type always has a price for any night, so a missing season can never make a night free or unbookable. Revisit only if the owner keeps finding it confusing.

---

## ADR-0134 — Our cabin bookings go out to Sirvoy as one iCal feed per room

- **Status:** Accepted, built 2026-11-26; the owner still has to paste the 14 addresses into Sirvoy. Amends ADR-0102 ("no reverse feed").
- **Date:** 2026-11-26
- **Context:** "if a cabin is booked on our website, does Booking.com show it as taken?" No: ADR-0102 only reads Sirvoy's room feeds in. Sirvoy (the Booking.com channel manager) can import an iCal URL per room ("Enter iCal URL here", Pro plan), creates a "No Name" booking from each event and pushes the room's availability to Booking.com. Our bookings take "one unit of a type", Sirvoy imports per room.
- **Decision:** `GET /api/ical/room/<token>.ics` (64-hex secret per room, `external_calendar_exports`) lists our confirmed (`patvirtinta`, `ivykdyta`) stay bookings that were given that room, one all-day event per unit (UID `vm-<booking>-<unit>@vanduomarse.lt`, summary = booking reference only). `assign_stay_rooms()` gives each unit a room of its type that has no Sirvoy block and no other of our bookings on those nights, in booking-creation order, and keeps it there (Sirvoy cancels an imported booking whose room changes); a moved, cancelled or unconfirmed booking loses its room, a unit with no free room is left out. Echo: Sirvoy's export of room X then contains our booking too, so `private.external_units_on()` ignores a room's blocks on nights that room holds one of our bookings (counted once, through the booking). Blocks read in from Sirvoy are never exported. The route reads only through `stay_room_feed(token)` (service role); the owner sees the addresses at /admin/namukai → "Svetainės rezervacijos į „Sirvoy“" via `stay_room_export_links()` (owner check inside). Migrations `20261126140000_stay_room_export.sql`, `20261126150000_stay_room_feed_functions.sql` (applied).
- **Consequences:** pending (`laukia`) website requests are not exported until staff confirm them (they already hold our stock). Sirvoy polls about hourly, so a short double-booking window remains. If Sirvoy rejects the feed format ("Incompatible iCal formats will generate an error message"), nothing breaks here; the owner reports the message. A real Sirvoy booking that lands in a room after we assigned it but before Sirvoy imported ours is hidden from stock on those nights (an overbooking that exists anyway).

---

## ADR-0133 — Event spaces live in the database for staff hires

- **Status:** Accepted.
- **Date:** 2026-11-26
- **Context:** the owner wants "Erdvės" under Paslaugos with every space and its price, to add a hire and see it in the calendar. The spaces were the hardcoded `SPACES` in `lib/event-pricing.ts`, and `space_bookings.spaces` had a CHECK listing their eight ids.
- **Decision:** table `spaces` (id slug, label, blurb, max guests, `price_weekday`, `price_weekend` (null = not offered), `whole_park`, active, sort order), seeded with the same eight ids and the sheet's rent. RLS: read for `rezervacijos` / `uzimtumas` / `apzvalga` / `kainos`, insert / update for `rezervacijos` or `kainos`, no delete (switch off instead). The CHECK on `space_bookings.spaces` is replaced by trigger `space_bookings_spaces_known` (every id must exist in `spaces`). The staff hire dialog, the clash rule (`whole_park` instead of a hardcoded pair), the suggested price and the calendar read the table (`AdminData.spaces`, `lib/space-booking.ts` takes the list). Suggested rent: Mon–Thu hires starting before 17:00 use the weekday price, everything else the weekend price (the sheet's `dayTypeOf` rule; before, every hire was priced as an evening). The public price calculator keeps the sheet (`SPACES`, ranges, minimum spend) for now. Page `/admin/erdves` (permission `rezervacijos`, page guard also lets `kainos` in). Migration `20261126130000_spaces.sql` (applied).
- **Consequences:** a new space needs no migration. Changing a space's price in /admin/erdves does not change the calculator; merge the two when the calculator moves to the table.

---

## ADR-0132 — Stay seasons may nest; the shortest season prices a night

- **Status:** Accepted; migration `20261126110000_stay_season_nesting.sql` applied to the live DB on 2026-11-26.
- **Date:** 2026-11-26
- **Context:** the owner wants a higher Christmas price (24–26 Dec) inside a winter season (26 Nov – 1 May); both the form and the exclusion constraint `stay_type_seasons_no_overlap` refused it ("Sezonų datos persidengia").
- **Decision:** seasons may overlap only by nesting (one wholly inside another); identical ranges and ranges that cross are refused (`seasonsProblem()` in `lib/cabin.ts`, used by the form and the server action). A night takes the shortest season containing it, a tie goes to the later start: `seasonOn()` in `lib/cabin.ts` and `private.stay_night_rate()` (re-created in `20261126100000_stay_bookable_until.sql`, applied; identical results while overlaps are impossible). `20261126110000_stay_season_nesting.sql` drops the exclusion constraint and adds `unique (stay_type_id, starts_on, ends_on)`: NOT applied, waiting for the owner. Until then the database still rejects a nested season with 23P01 and `/admin/namukai` says so and suggests splitting the long season around the short one.
- **Consequences:** nothing else changes for non-overlapping seasons. Rolling back after nested seasons exist needs the overlapping rows removed first.

---

## ADR-0131 — Stay types have a "bookable until" date for the website

- **Status:** Accepted.
- **Date:** 2026-11-26
- **Context:** "from now until May people may book, from 1 May not at all" (cabins). PR #154 opened check-in 350 days ahead with no closing date.
- **Decision:** `stay_types.bookable_until date` (exclusive: no night on or after it; check-out on it is fine; null = no limit), edited as "Rezervuoti galima iki" in the stay type dialog. Public availability treats later nights as 0 free (`stayBookable()` inside `freeStayUnits()`), and the stay day list stops at the latest date when every type has one (`stayBookingDays()`); the server action `createStayBooking` refuses with a clear message (hint `stay_closed`), and trigger `bookings_stay_bookable_until` refuses website (`source = 'svetaine'`) inserts in the database too. Staff bookings are not limited. `save_stay_type` keeps the stored date when an older client does not send the key. Migration `20261126100000_stay_bookable_until.sql` (applied); both cabin types set to 2027-05-01 on 2026-11-26.
- **Consequences:** camper pitches have no date, so the /rezervacija Nakvynė strip still runs 350 days (cabins show 0 free after 30 Apr). To reopen summer, the owner clears or moves the date.

---

## ADR-0130 — Camps are an event type of the same calculator, priced by day and by meal

- **Status:** Accepted (rules from the owner, 2026-11-23; to be refined with real orders).
- **Date:** 2026-11-23
- **Context:** the park takes camps (not only for children): a stay of one or more days, with meals per person (Friday dinner 18 €, Saturday breakfast 15 € with drinks, lunch 15 €, dinner 18 €, Sunday breakfast 15 €) and the dome at about 100 € a day. The event calculator priced one-off events only.
- **Decision:** "Stovykla" is a preset of the existing calculator, not a separate tool. Since ADR-0125 the types live in `public.event_presets`; the camp is the row with id `stovykla` (migration `20261126120000_event_preset_stovykla.sql`, typical price 0-0, which the page hides) and the code keys the camp flow to that id. `EstimateInput.campDays` and `campMeals` (counts of breakfasts, lunches and dinners over the stay) apply only while `preset === "stovykla"`. A space may define `campRent` (per day; the dome, both variants); other spaces keep their event price. Meals are `CAMP_MEALS` x count x guests, counted toward the space's minimum bill. The meal section swaps the buffet slider for `CampMeals`. Cabins and nights, sauna, WAKE and quads reuse the existing sections.
- **Consequences:** prices stay in `lib/event-pricing.ts` (one place). Meals are counts, not dates, so a menu planned per calendar day is not modelled. Other spaces for camps (the "priespirtis", terraces, restaurant) still need their camp prices from the owner. Typical price per guest is absent for camps, so `EventPreset.perGuest` became nullable.

---

## ADR-0129 — The calculator quotes several spaces at once: rents add up, one minimum bill, one service fee

- **Status:** Accepted (owner agreed to the proposed rules, 2026-11-23).
- **Date:** 2026-11-23
- **Context:** the calculator offered eight single spaces, including the bundle "Kupolas + Corona". The owner wants four venues (Kupolas, Įstiklinta terasa, Lauko terasa su baseinu, Restoranas) that can be combined. The sheet's bundle price is exactly the sum of its parts (700 + 1 200 = 1 900 €), but its 1 500 € minimum bill is charged once.
- **Decision:** `EstimateInput.spaces: SpaceId[]`. Rents are summed line by line, the minimum food and drink bill is the highest of the chosen spaces, one service fee applies (the one with the highest maximum), one extra-hour rate. A venue's variants (Kupolas: Šventė / Seminaras; the park: Be WAKE / Su WAKE) are the priced `Space` entries; the whole park excludes the single venues. The `SPACES` sheet data is unchanged (`kupolas-corona` stays for the pricing pages). The inquiry still stores one text, the labels joined with " + ".
- **Consequences:** any other combination (e.g. terasa + restoranas) is priced by the same sum, which the sheet does not explicitly list; the owner should confirm those. Per-space availability per date is still not modelled (events carry a free-text place and only day-level private dates exist), so the calendar cannot show free and taken spaces yet; that needs an owner decision and a migration.

---

## ADR-0128 — The price calculator is a standalone page again, built on the shared calculator state

- **Status:** Accepted.
- **Date:** 2026-11-23
- **Context:** the calculator had been folded into `/sventes` (redirect, 2026-11-12), where it lives in a narrow side panel. The owner wants a full page to build on, with all choices on the left and the price on the right.
- **Decision:** `/skaiciuokle` renders `CalculatorPage` (client) over the same `useEventCalculator` hook, `CalculatorGroups` and `EstimateSummary` the panel uses; no pricing logic is duplicated. The redirect is removed; `/sventes` keeps its panel for now.
- **Consequences:** two surfaces share one state hook, so a price rule change lands in both. If the new page replaces the panel later, `CelebrationCalculator` and its `compact` paths can go. The page is the one to design further.

---

## ADR-0127 — The public header's inline nav starts at `xl`, not `lg`

- **Status:** Accepted.
- **Date:** 2026-11-23
- **Context:** the header now carries five links (one a dropdown with a caret), a user-icon account button, the "Rezervuok" CTA and the burger. At 1024 px that overflowed by about 157 px and cut the CTA off. Trimming gaps would have saved ~60 px at most.
- **Decision:** the inline nav starts at `xl` (1280 px); below it the burger menu carries every link (`NAV_LINKS` plus `ACCOUNT_LINK`). Two-column page layouts still start at `lg`. AGENTS.md rule 3 and the design brief say so.
- **Consequences:** tablets and small laptops (768-1279 px) use the burger menu. The account icon shows from `md` and the menu repeats it as an item. Adding a sixth nav link or a longer label needs a new width check at 1280 px.
## ADR-0126 — Cabin prices can change by date range (seasons); summer is bookable 350 days ahead

- **Status:** Accepted.
- **Date:** 2026-11-24
- **Context:** the owner wants different cabin prices from a given date (e.g. from 1 July: 20 € for 1 night, 10 € per night for 2, X for 3+), and the booking calendar stopped at 60 days (21 in the embed), so summer could not be booked at all. The database already accepts a check-in up to 365 days ahead.
- **Decision:** table `stay_type_seasons` (type, `starts_on`, `ends_on` inclusive, the three prices; an exclusion constraint forbids overlapping ranges of one type; public read, owner write). `stay_types` keeps the base prices, used for every night outside a season. Each night is priced from the season it falls in; the 1 / 2 / 3+ tier still comes from the whole stay's length (ADR-0123). One rule in two places: `stayPrice()` in `lib/cabin.ts` (now takes the check-in date) and `private.stay_price()` / `stay_night_rate()` in the database; `create_stay_booking_with_units` and `accept_inquiry_stays` were re-created from their live definition to call it. The cabin check-in window is `STAY_BOOKING_DAYS` = 350 (`stay_occupancy()` reads at most 370 days; the cabin read asks for 364: 350 check-in days plus `MAX_STAY_NIGHTS`); sauna and quads keep `RESERVATION_DAYS` = 60 because their availability is not loaded further.
- **Consequences:** a season is a fixed date range, not yearly: next summer needs a new range (a yearly repeat can be added later). A stay crossing a season boundary is priced night by night. Ranges are entered in the type dialog and saved with the type (one atomic RPC `save_stay_type` replaces the type and its seasons together, migration `20261124130000_save_stay_type.sql`). A new stay-pricing path must call `stayPrice(…, checkIn)` / `private.stay_price()`. Cabin availability is now ~380 days of rows per request, paged by `readAvailabilityRows`.

---
## ADR-0125 — Calculator event types live in the database

**Context:** "Renginio tipas" in the price calculator was a fixed `PRESETS` list in `lib/event-pricing.ts`; the owner could not change or add types.
**Decision:** table `event_presets` (id slug, label, per-guest price range, adults, kids, sort order, active), public read, write for the `kainos` permission, seeded with the old eight. The calculator gets them via `CalculatorCatalog.presets`; the static list is removed so prices have one source. Saving revalidates the public layout because the service pages are ISR.
**Consequences:** the type id is generated from the label on creation and never changes; `input.preset` is a plain string.

## ADR-0124 — Event spaces are booked through their own table, several at once

**Context:** the calendar could sell sauna, cabins, quads and event tickets, but the event spaces (erdvės, `lib/event-pricing.ts`) only existed as a price sheet and calculator quotes.
**Decision:** a staff-only `space_bookings` row is one hire: date, time window, `spaces text[]` (ids from the sheet), customer name / surname / phone, agreed price, status. Clash rule in `lib/space-booking.ts`: the same space, or either being the whole park, on overlapping times; checked by the action (no DB constraint, to keep the array rule in one place). The sheet price is only a suggestion; the agreed price is stored.
**Consequences:** no payment link or customer e-mail flow yet; shown in the calendar as a Renginiai entry. A DB exclusion constraint can be added if two staff racing becomes real.

## ADR-0123 — Cabins and camper pitches are priced by length of stay (1 / 2 / 3+ nights)

- **Status:** Accepted.
- **Date:** 2026-11-19
- **Context:** the owner wants a cheaper nightly rate for longer stays (e.g. 100 € for 1 night, 80 € per night for 2, 60 € per night for 3 or more). `stay_types` had one `price_per_night`.
- **Decision:** `stay_types` gets `price_per_night_2` and `price_per_night_3` (not null, backfilled with the old price); `price_per_night` stays the 1-night rate. The rate of the whole stay's length applies to every night (4 nights at 60 = 240 €), not a stepped rate. One rule in two places: `stayNightRate()` / `stayPrice()` in `lib/cabin.ts` and `private.stay_night_price()` in the database. `create_stay_booking_with_units` and `accept_inquiry_stays` (the only server-side stay pricing) were re-created from their live definition to call it. The `/admin/namukai` dialog has three price fields; public pages show "nuo 60 € / naktį" when tiers differ.
- **Consequences:** existing prices are unchanged until the owner edits a type. A new stay-pricing path must use `stayPrice()` / `private.stay_night_price()`, never `price_per_night * nights`. Staff bookings priced in the browser (`NewBookingDialog`, the AI agent's `create_booking`) use the same helper.

---
## ADR-0122 — Points are spent as a discount on a reservation payment; `payments.amount` stays the cash

- **Status:** Accepted (reservations; plan orders still pay in cash only).
- **Date:** 2026-11-19
- **Context:** phase 1 (ADR-0121) let customers earn points but not use them. Spending touches money: the Stripe amount, the amount check in `complete_payment`, refunds and the 0.50 EUR minimum charge.
- **Decision:** the customer ticks "Naudoti taškus" in the checkout dialog; the form sends only a boolean. After `start_payment` groups the requests, `redeem_points_on_payment` (not a change to `start_payment`) turns as many points as fit into euros off, lowers `payments.amount`, records points and rider on the payment and holds the points. Stripe gets the gross lines plus a one-off `amount_off` coupon ("Taškai"), so its total equals `payments.amount` and every later check keeps working. Expiry gives points back, a late payment takes them again, and a refund of cash returns the same share of points; a request's refund is capped at its cash share (`begin_request_refund`, `cashShare` in `lib/points.ts` for the admin and customer buttons). Earning is on cash, so spending points earns nothing back on the points part.
- **Consequences:** a failed redeem call only means the customer pays in cash. Plan orders and anonymous purchases (plan passes, gift coupons) do not accept points yet. With several customer records on one contact, the one holding the most points is used. The customer cancelling a paid request is refunded its cash share and gets its points share back through the refund trigger.

## ADR-0121 — Points / kreditai: a ledger per customer record, earned by trigger, granted by staff

- **Status:** Accepted (phase 1; spending is phase 2).
- **Date:** 2026-11-19
- **Context:** customers should collect points from paid purchases and plans, staff should be able to grant or remove them, and later spend them as a discount. There is no customer table: an account (Supabase Auth) is matched to `riders` (Klientai) by confirmed contact at read time.
- **Decision:** the balance lives on `riders` (`points_balance`) with an append-only `points_ledger`; one function (`private.apply_points`) changes both under a per-rider lock, so balances cannot go negative or double-credit (unique source key). Earning is a trigger on `payments` and `rider_plan_orders` (so the large `complete_payment` / `complete_plan_order_payment` functions stay untouched), only for real online payments that need no manual review. Staff adjust through `adjust_rider_points` with the `klientai` permission and a required reason; the owner sets the earn rate and point value in `loyalty_settings`. Customers read through `my_points()` (all riders matching the account's confirmed contact). Plan passes and gift coupons are anonymous and earn nothing.
- **Consequences:** a family sharing one phone number sees one balance per rider. A payment flagged `needs_review` earns nothing, even if staff later clear it (they can add points by hand). Refunds take earned points back by trigger (pro rata for a partial refund, all of a cancelled plan order, capped at what the customer still holds; migration `20261119140000_points_integrity.sql`), and `points_balance` cannot be written outside `apply_points`. Known limit: a partial refund of a plan order keeps its points, because `refund_plan_order_payment` only cancels an order on a full refund (the plan stays active and no refunded amount is stored); a pro-rata clawback would need a `refunded` column and a change to that money function, left for when partial plan refunds become common. Phase 2 will add spending at checkout (`payments.points_spent`, a Stripe `amount_off` coupon, cash-share refund caps) and the return of spent points on refunds.

## ADR-0120 — Pixel events say what was viewed, started and bought (sauna, session, stay, quad, event)

- **Status:** Accepted.
- **Date:** 2026-11-19
- **Context:** the Pixel was built for WAKE plans (ViewContent on the landing page, InitiateCheckout, Purchase). Saunas, sauna sessions and events had only a `Lead` on some forms, and every `/rezervacija` checkout and payment was reported as the same `reservation` category, so ad reports could not tell a sauna from a session or a stay.
- **Decision:** a visit to each service page, `/renginiai`, `/rezervacija` and a session's own link sends `ViewContent` (through `TrackViewItem`, consent-gated per tracker). `lib/analytics-kind.ts` derives the kind and item name from the chosen plans (single activity keeps its kind; a mix is `reservation`) and from a paid payment's requests, used by the reservation form's `Lead` / `InitiateCheckout` and by the paid return page's `Purchase`. The webhook's server `Purchase` computes the same category from the rows paid by the payment. Event ids and consent rules are unchanged.
- **Consequences:** sauna session tickets paid online read `event_registration` on `Purchase` (the payment view cannot tell a session ticket from another event ticket) while their checkout reads `sauna_session`. No new Meta event types or custom conversions were created; Events Manager configuration is separate.

## ADR-0119 — Admin Gemini AI Assistant integrated as a collapsible 3rd column with tool calling

- **Status:** Accepted.
- **Date:** 2026-11-19
- **Context:** staff navigating `/admin` need a fast way to query availability, look up customers or reservations, toggle sauna maintenance blocks, and create bookings on the fly without clicking through multiple menus or leaving the current screen.
- **Decision:** integrated Google Gemini (`@google/genai`, default model `gemini-2.5-flash`) as an embedded admin assistant. It is triggered by a `<Sparkle>` icon in `AdminHeader` or keyboard shortcut `Cmd+J`. Closed by default. On desktop (`xl`+ screens), it docks side-by-side as a ~380-420px 3rd column next to `<main>`, allowing staff to view the dashboard/calendar while chatting. On smaller screens (`< xl`), it opens as a full-height `Sheet`. Backend endpoint `/api/admin/agent/chat` enforces staff authentication (`currentStaff(supabase)`), and exposes scoped tools: `search_admin_data`, `get_availability`, `create_booking`, `update_booking_status`, `toggle_sauna_block`, `get_daily_summary`. Actions respect the staff member's permissions (`hasPermission(access, ...)`).
- **Consequences:** requires `GEMINI_API_KEY` in `.env.local` locally and as a server-side environment variable in the deployment (Vercel), or the chat route answers 500 (added to `.env.example`). Destructive/sensitive mutations use validated server actions (`createBooking`, `setBookingStatus`, `toggleBlock`). Supabase Realtime updates automatically refresh admin views when the agent creates or mutates records.
- **Approval gate (security review):** the chat route never runs `create_booking`, `update_booking_status` or `toggle_sauna_block` itself, because tool results carry customer-entered text that could steer the model. It returns them as `pendingActions`; the panel shows each with Patvirtinti / Atmesti, and only an approval executes it, with the staff member's own access. Each proposal is signed by the server (`lib/admin/agent/approval.ts`: staff id, tool, exact arguments, 15-minute expiry) and the approve request sends only that token, so the browser cannot approve edited or foreign actions; a token runs once per server instance (best effort). The route also caps the history (30 messages, 4000 characters each) and rate-limits to 20 calls a minute per staff member (best effort per instance). The transcript lives in memory only. The system prompt also tells the model to treat data as data.

---

## ADR-0118 — Public service pages are cached (ISR) and load live availability in the browser

- **Status:** Accepted.
- **Date:** 2026-11-19
- **Context:** an external speed audit found 16 of 18 public pages rendered per request (`private, no-store`, TTFB 0.3–1.2 s) with the function in `iad1`. The cause was `connection()` inside every loader in `lib/data/public.ts` and `lib/data/page-content.ts`, plus `searchParams` and `getCustomer()` (cookies) read in `app/[service]/page.tsx`.
- **Decision:** loaders no longer call `connection()`. `app/[service]/page.tsx` and `app/page.tsx` are ISR (`revalidate = 300`, `generateStaticParams` over `SERVICE_PAGES`). Live availability, the signed-in customer and `?seansas=` are read in the browser: `GET /api/availability?activity=pirtis|nakvyne|keturraciai` (`no-store`) feeds `LiveActivityProvider` / `LiveBooking` / `LiveSchedule` (`components/services/live-activity.tsx`), which start from the cached snapshot and swap in fresh data on load and when the tab regains focus. `ReservationFlow` adopts a customer that arrives after first render. `/renginiai` and `/kainos` call `connection()` themselves and stay per-request. Also: `vercel.json` `regions: ["fra1"]`; image quality 75 only, `images.minimumCacheTTL` 30 days, one-week `Cache-Control` on `/landing`, `/brand`, `/quads`, `/og`; `prefetch={false}` on nav/footer/CTA links; the doubled "| Vanduo Marse" removed from page titles.
- **Consequences:** copy and price edits made in `/admin` reach the public pages within 5 minutes (not instantly); the cached HTML can show a calendar up to 5 minutes old for an instant before the live fetch replaces it, and the booking form renders client-side behind a skeleton. Booking submit still re-validates conflicts on the server. Not done: the proxy's site-gate lookup (`siteGateOn`, 5 s in-memory TTL) still runs per request; `/renginiai` stays dynamic; the Supabase region should be confirmed to match `fra1`.

## ADR-0117 — Staff payment links text the customer too; an empty month-calendar day opens "Nauja rezervacija" on click

- **Status:** Accepted.
- **Date:** 2026-11-18
- **Context:** a staff-entered booking, rental or ticket left "Nesumokėta" e-mailed the Stripe Checkout link (ADR-0112) but never texted it, even though the same customer almost always has a phone number on file and every other outcome in this codebase (received, confirmed, cancelled, paid) goes out by SMS as well as e-mail. Separately, the admin month calendar's day cells only ever called `onSelect` on a plain click; the quick actions (new booking, seansas, renginys) only existed behind a right-click/long-press context menu, which is not discoverable and does not work as a tap on touch devices.
- **Decision:** `requestStaffPayment` (`lib/staff-payment.ts`) now also calls a new `notifyPaymentRequest` (`lib/sms/notify.ts`) with the reference, amount and Checkout URL, in parallel with the e-mail; it is skipped silently like every other `sendSms` call when there is no phone, Twilio is not configured, or the destination is not an allowed prefix. `StaffPaymentOutcome` and every `Created*` return type gained `smsSent`, and `reportCreated`'s toast now says "el. paštu ir SMS" when both went out. In `MonthGrid`, a day with zero entries now opens `NewBookingDialog` for that date on a plain click (`onCreate("booking", day)`) instead of just selecting it — there is nothing to select on an empty day; a day that already has entries keeps the old `onSelect` behaviour (the phone agenda, or just to re-view a day already full of cards). The right-click menu is unchanged and still offers seansas/renginys on any day, including a non-empty one. Fixed in the same pass: `NewBookingDialog`'s `initial.date` had a stale `>= dateKey(new Date())` guard from before ADR-0114 that silently fell back to today for any past date passed in this way — invisible until this change made the month grid actually pass one.
- **Consequences:** `WeekView`'s day-label button is unchanged (its entries are already shown inline, so a click there still means "select/navigate", not "nothing to see, so create"), and `DayView` has no day-cell click at all (inline entries; the right-click menu is its only create path); only `MonthGrid`, where entries are hidden below `md`, gets this. The "Siųsti nuorodą" resend action (`getPaymentLink`, ADR-0113) still only re-sends by e-mail — out of scope here, a reasonable follow-up.
## ADR-0116 — Staff can enter a discount code or a custom price for any "Nauja rezervacija" booking

- **Status:** Accepted.
- **Date:** 2026-11-18
- **Context:** staff taking a phone or walk-in booking sometimes need to honour a promotion (a discount code a customer quotes) or simply charge a one-off price (a manual arrangement, a goodwill gesture). "Kita kaina, €" already let staff override the total for a private sauna hire or a stay, but not for an event/seansas ticket, whose total was 100% server-computed (`event.price * people`, ADR-0112). Discount codes (ADR-0036) existed only on the public checkout — a staff session has no grant on `private.apply_discount_code` (revoked from `authenticated`), so the admin flow could not price one itself.
- **Decision:** `new-booking-dialog.tsx` now shows "Kita kaina, €" for a ticket too, and a new "Nuolaidos kodas" field (`DiscountCodeField`) for every kind. The field checks the code live via the same `checkDiscountCode` the public checkout preview uses, and prices it client-side with the same pure `discountFor()` — a preview only, exactly like ADR-0036 says. On submit, the server re-validates and re-prices the code itself through a new `lib/admin/discount-code.ts` (`applyStaffDiscountCode`): since staff cannot call `private.apply_discount_code`, it reads `discount_codes` directly with the service-role client (active, covers the service, within its date range, under `max_uses` — counted the same way `private.discount_code_uses()` does, by querying `bookings`/`quad_rentals`/`event_tickets` directly) and reprices off `total + discountAmount` (the client's own numbers reconstruct the pre-discount subtotal). An invalid or expired code fails the whole booking rather than silently dropping the discount. `createBooking` and `createEventTicket` both gained `discountCode` (and `createEventTicket` a `price` override); both insert `discount_code_id` / `discount_code` / `discount_amount`, the same columns the public booking RPCs use, so a staff-applied code counts toward the same `max_uses` a public customer would see. Private sauna hires and event tickets both count as service `"pirtis"` for a code's `services` list, matching what `create_program_ticket` already does for public tickets.
- **Consequences:** the final `total` for a sauna/stay booking is still entirely client-trusted (unchanged from ADR-0100) — only the discount piece on top of it is server-verified, a deliberate middle ground rather than rebuilding the admin flow on the public booking RPCs. No admin UI shows a booking's or ticket's stored discount yet (not surfaced in `BookingSheet` or the event sheet's ticket rows) — a reasonable follow-up once staff actually use this. Quad rental/tour dialogs (`new-rental-dialog.tsx`, `new-tour-dialog.tsx`) do not get a discount-code or ticket-style price field yet; out of scope here.

---

## ADR-0115 — "Pridėti rezervaciją" on an event's sheet, skipping straight to its ticket form

- **Status:** Accepted.
- **Date:** 2026-11-18
- **Context:** ADR-0114 let staff pick a past date in "Nauja rezervacija" to add an unpaid ticket to a seansas that already happened, but getting there still meant opening step 1, re-picking the same date, and finding the same event again — all information staff already had open in that event's own `EventSheet`.
- **Decision:** `EventSheet` gets a required `onAddTicket(event)` prop and a "Pridėti rezervaciją" button next to "Redaguoti renginį" (hidden for a quad tour departure, which is sold as a rental, not a ticket). `NewBookingDialog`'s `initial` grows an `eventId`: when set, the dialog looks the event up from the store, skips step 1, and opens step 2 already on kind `"renginys"` with that event and its date preselected — the same ticket form "Nauja rezervacija" already had, just entered from the other side. All five places that render `EventSheet` (`EventsView`, `CalendarView`, `BookingsView`, `BookingCalendarTab`, `useSaleDetails`) wire `onAddTicket` to a local `ticketEventId` state and a conditionally-rendered `NewBookingDialog`, kept separate from each view's own "new booking" / "new from a day cell" state so the two flows don't collide.
- **Consequences:** one more required prop on `EventSheet`, so any future caller must supply `onAddTicket` too. The button appears (and works) for a past event exactly because of ADR-0114 — no extra past-date handling needed here. `useSaleDetails` (Apžvalga's sales table) gets the button too, for consistency, even though adding a ticket from a historical sale's details is a less common path than from the live `/admin/renginiai` or `/admin/rezervacijos` lists.

---

## ADR-0114 — "Nauja rezervacija" allows a past date, so an unpaid past seansas can still get a payment link

- **Status:** Accepted.
- **Date:** 2026-11-18
- **Context:** staff sometimes find, after the fact, that someone at a public pirties seansas (or another booking) never paid. "Nauja rezervacija" refused any date before today (client Zod `superRefine` + `DatePicker min={todayKey()}`), so there was no way to add that person's ticket to the seansas that already happened and send them the usual unpaid-checkout link (ADR-0112). Nothing else enforced "future only": the server action (`createBooking` / `createEventTicket`), `lib/staff-payment.ts` and the day's options (`bookingOptionsOn`) never checked the date against today — a past date already returns the real seansas with its real places left.
- **Decision:** dropped the past-date restriction from the admin "Nauja rezervacija" flow: the `superRefine` check in `components/admin/bookings/new-booking-schema.ts` and the `min={todayKey()}` on the date pickers in `booking-chooser.tsx` (step 1) and `booking-when-fields.tsx` (step 2, sauna/cabin). The restriction applied to every kind sharing that one date field, so it was dropped for all of them rather than only for event tickets — simpler, and a backdated phone booking for a sauna/cabin is no less legitimate than a backdated ticket. The website's own booking flow (`lib/data/public.ts`) is untouched: customers still only ever see today or later.
- **Consequences:** staff can now pick any past date in step 1 and find that day's real seansas/events, cabins and private saunas (whatever was actually free that day), and for a session with a past date "Nesumokėta" still opens a Stripe Checkout Session and e-mails the link exactly as for a future one — nothing in `lib/staff-payment.ts` depends on the date. Quad rental/tour dialogs (`new-rental-dialog.tsx`, `new-tour-dialog.tsx`) keep their own separate future-only check; out of scope here.

---

## ADR-0113 — Resend, copy and "mark as paid" for staff-entered requests; payment on quad rentals and tours

- **Status:** Accepted (built on `feat/admin-reservation-payment`).
- **Date:** 2026-11-18
- **Context:** ADR-0112 let staff record payment only when creating a request. An unpaid request needed a way to send the link again (it lasts 24 h), to hand the link over another way, and to be settled when the customer paid at the till; quad rentals and tours were not covered.
- **Decision:** `start_staff_payment` is idempotent: asked again it returns the request's open staff payment, or starts a new one when the earlier expired. `openStaffPayment` turns that into a Checkout URL (open session reused, expired one replaced with `p_expected_session_id`). "Pažymėti sumokėta" first expires the Checkout Session (`closeCheckoutSession`; a session that turned out paid refuses), then `void_staff_payment` marks the payment expired and detaches it, then `paid_at` / `payment_method` are written and a "Laukia" request is confirmed (as an online payment does). Quad rentals got the same columns; all three creation dialogs share `payment-form.ts`. Only staff-source (`telefonu` / `vietoje`) requests are touched; website requests stay with the customer.
- **Consequences:** a request staff entered before ADR-0112 (no payment information) also shows the three buttons until marked. Marking paid on a customer-paid-in-the-meantime request is refused. A paid-online request is refunded through the existing cancel flow. Still not built: mixed payments of several requests in one link.

---

## ADR-0112 — Staff-entered reservations record how they were paid; unpaid ones get a Stripe payment link by e-mail

- **Status:** Accepted (PR #138).
- **Date:** 2026-11-18
- **Context:** a phone or walk-in booking made in /admin carried no payment information, and the staff had no way to collect payment later. The website flow already has `payments` + Stripe Checkout + a webhook, but `start_payment` needs a customer account.
- **Decision:** the form asks for Apmokėjimas and Mokėjimas. Paid at entry: `paid_at` and `payment_method` are written on the booking / ticket. Unpaid: `start_staff_payment` (service role, like `start_payment` but for staff-source rows with no account; `payments.staff_created`) opens the payment and `lib/staff-payment.ts` creates a Checkout Session that lasts 23 h 55 min (just under Stripe's 24 h maximum) and e-mails the link. Staff permission is checked by the server action before the service-role call. The webhook is unchanged apart from `payment_notify_email`, which returns the typed address for a staff-created payment. An unpaid booking keeps the status staff chose; with "Laukia" an unpaid link that expires releases the slot (`close_payment`), with "Patvirtinta" it stays and shows unpaid.
- **Consequences:** online payment must be enabled and an e-mail given to leave a booking unpaid; a link that cannot be created removes the booking again. Quad rentals and tours are separate dialogs and still record no payment. There is no "resend link" or "mark as paid later" yet.

---

## ADR-0111 — The Purchase for Meta's Conversions API is sent from the Stripe webhook

- **Status:** Accepted (built on `feat/meta-purchase-webhook`). Supersedes the "browser proves the sale" part of ADR-0107.
- **Date:** 2026-11-17
- **Context:** the server copy of a `Purchase` was triggered from the buyer's browser: the paid return page called `reportMetaEvent` with a proof (payment id or Stripe session id), and the server verified the order. That copy is lost whenever the browser does not get back to the page or does not run our script: the buyer closes the tab after Stripe, iOS limits, an ad blocker. Those are exactly the sales the Conversions API is meant to save.
- **Decision:** `lib/meta-purchase.ts` (`reportPurchaseFromWebhook`) is called from `lib/stripe-events.ts` after a paid coupon, plan order, plan pass or reservation has been recorded (reservations only when newly paid and not flagged `needs_review`). It finds the paid order from the Checkout Session (the reservation's payment id for payments), takes the buyer's identity from that order, and sends `Purchase` with event id `purchase-<transaction id>`, the same id the browser Pixel uses, so Meta keeps one of the two. The browser no longer reports a Purchase to the server: `trackPixel` skips the server action for it, the action rejects `Purchase`, and the proof parameters are gone. What the webhook cannot see (consent, `_fbp`, `_fbc`, IP, user agent) is recorded when the order is started: `trackingMetadata()` (`lib/meta-tracking-context.ts`) adds `mk` / `mk_fbp` / `mk_fbc` / `mk_ip` / `mk_ua` to the Checkout Session metadata of all four session creators, only if the `vm_mkt` marketing-consent cookie is `1` and only for Meta-formatted cookie values; the webhook reads them back and sends nothing without `mk=1`.
- **Consequences:** a Purchase is reported even if the buyer never returns to the site and for any browser. A buyer who did not accept marketing cookies at checkout is never reported (as before). Sessions created before this deploy carry no metadata, so those few in-flight orders have the browser Pixel Purchase only. A Meta outage is logged and never fails the webhook (Stripe is not asked to retry for it), so a sale can be missed then; the browser Pixel copy still exists. The buyer's IP and user agent now live in the Stripe session metadata, in Stripe's records, until Stripe deletes them: only with marketing consent, and the privacy policy says so. The old proof checks (guessable references refused, 48-hour window, refunded or cancelled orders not reported) moved with the verification code and still apply, and the webhook adds `content_category`. Not covered: a Purchase for a payment first confirmed by a staff action rather than Stripe.

---

## ADR-0110 — The cookie banner is modal, except on the privacy policy page

- **Status:** Accepted (PR open). Builds on ADR-0085.
- **Date:** 2026-11-17
- **Context:** the first-visit bar was a thin strip that visitors could ignore while using the whole site, and on wide screens its content sat in a narrow centred column. The owner wants the page blocked until the visitor decides.
- **Decision:** `ConsentBanner` renders through a portal into `<body>` with a `bg-ink/60` backdrop, `role="dialog"` and `aria-modal`, moves focus to itself, sets every other `<body>` child `inert` (so neither clicks nor Tab nor screen readers reach the page) and locks scroll, until a choice is saved. The three choices stay equal ("Tik būtini" is as easy as "Priimti visus"), so this is a prompt, not a forced consent. `/privatumo-politika` is the one exception: the banner stays visible there without blocking, because a visitor must be able to read the policy it links to before deciding. The settings dialog opens later in `<body>`, so it is not made inert and sits above the banner.
- **Consequences:** a visitor who neither chooses nor opens the policy cannot use the site, which is the intent. Other pages linked from the banner would be blocked, so only the policy link is offered. Any new legal page the banner should link to must be added to `READABLE_PATHS` in `components/consent/consent-banner.tsx`. The consent record itself (storage, categories, trackers) is unchanged.

---

## ADR-0109 — WAKE passes are bought without registering; staff attach the paid pass to a registered rider

- **Status:** Accepted. Migration `20261117180903_plan_passes.sql` APPLIED to the live project 2026-11-17; code on `feat/plan-passes`.
- **Date:** 2026-11-17
- **Context:** for Black Friday the owner wants the WAKE season pass to be bought without the 3-step registration (contacts, photo, signed rules) in the way, with registration done afterwards but before a bracelet, and a "Perku draugui" option where the buyer gets a code that a friend can use. Until now `rider_plan_orders.rider_id` was required, so an order needed a registered rider, and ADR-0108 forbids the anonymous flow from attaching anything to an existing customer.
- **Decision:** a new table `plan_passes` holds a paid plan that belongs to nobody yet. Checkout asks only for name and e-mail (`buyPlanPass`); the Stripe webhook marks the pass paid and issues a 12-character code (`private.generate_coupon_code`), which the buyer gets by e-mail with the steps: register at `/registracija`, then say the code at the park. Staff redeem by code in /admin/apyrankes → Kodai: `redeem_plan_pass` (needs the `apyrankes` permission) refuses a rider without a profile photo and a signed waiver, so the registration gate sits where the plan is attached, and sets `riders.plan_id` and logs a card purchase like a till sale. "Perku draugui" is the same pass with `gift = true` and an optional friend's name; the code is a bearer secret that works once. Staff-only redemption keeps the identity check with a person and avoids matching a friend's account by e-mail or phone (the fragile part of ADR-0108's account path). The old register-then-pay path (`registerRider` with a plan) was removed. Anonymous visitors buy with `buyPlanPass`; a signed-in member who already finished registering can still pay straight to their own rider with `buyPlanAsMember` (it needs a finished registration, so it is not an alternative before registering).
- **Consequences:** a pass buyer is not a rider until staff attach the pass, so the Purchase event for Meta / GA is built from the pass (buyer name and e-mail, no rider id; `verifyPlanPass` in `app/actions/meta-capi.ts`). The discount-use count and the Nuolaidos report include passes. A full refund tells staff in both cases: an unattached pass is cancelled (its code stops working), and an attached one is left as it is and marked `refunded_at` (migration `20261117183602`, so the Meta / GA purchase check refuses it), and staff change the rider's plan by hand. No expiry on codes (a season pass). Review follow-up, migration `20261117183124`: a payment whose amount differs from the price still issues no code but now remembers its Stripe payment, so the refund staff are told to make cancels the pending pass; `plan_order_state` also returns `gift`, so a gift buyer is not told "Abonementas tavo". The admin store loads every paid unattached pass plus the latest 300 attached or cancelled ones (two bounded queries, the API returns at most 1000 rows per query), and the rider picker still only sees the newest 1000 riders (the existing admin stopgap, ADR-0042). Redeeming on the customer's own account page (the friend enters the code on /paskyra) is not built yet and would add an RPC that matches the signed-in account to the rider. Abuse limits, best-effort (the database counts before it inserts, so a burst of concurrent requests can slightly exceed them): 5 unpaid passes per IP hash per hour, and 300 unpaid passes across all IPs per hour. Checked: the whole lifecycle (create, pay, repeat webhook, refuse an unregistered rider, attach, refuse a second attach, refund) in one rolled-back SQL transaction on the live database; the buy action to the Stripe redirect, with the test pass deleted and nothing paid.

---

## ADR-0108 — Public registration never writes onto an existing customer; a contact match becomes a duplicate row for staff

- **Status:** Accepted. Migrations `20261116181848_registration_no_anon_merge.sql`, `20261116182546_registration_duplicate_phone2.sql`, `20261116182834_registration_needs_review.sql` and `20261116183439_registration_locks_best_match.sql` APPLIED to the live project 2026-11-16. Supersedes the registration part of ADR-0083. (Renumbered twice because other ADRs landed first: the first three of these migrations say "ADR-0106" in their comments, `20261116183439` and the `riders.needs_review` / `duplicate_of` column comments say "ADR-0107". All mean this ADR.)
- **Date:** 2026-11-16
- **Context:** a security review flagged `register_rider_public` (granted to `anon`). When `private.find_rider` matched an existing customer by phone or e-mail, an unauthenticated caller who only knew that contact could fill the customer's blank `email`/`phone`/`phone2` with their own (after which `my_riders()` showed the customer's plan, cards and purchases to the caller's account), mark the customer `self_registered`, add a waiver, upload a photo, and get the rider id back, which the action used for `finalize_rider_registration_public` and `create_plan_order` (whose answer carries the customer's name and e-mail to Stripe Checkout). Two options: (a) create a separate row and leave the merge to staff; (b) link only when the caller is signed in with a confirmed e-mail or phone that matches.
- **Decision:** (a). `/registracija` runs entirely as `anon` with no session, and a confirmed account already has its own safe path to an existing customer (`my_riders()` + `buyPlanAsMember`), so (b) would add an auth dependency to the anon RPC to duplicate what the account path does. Concretely: unless the matched customer is already fully registered (then nothing is inserted, see below), the RPC inserts a new row; when any submitted contact (`phone`, `phone2` or e-mail) matched, the row gets `riders.needs_review = true` and `duplicate_of` = the matched customer. The quarantine is the flag, which only staff clear; `duplicate_of` is informational and `on delete set null`, so deleting the original neither promotes the duplicate nor can be blocked by an anonymous caller (an `on delete restrict` attempt allowed exactly that and was replaced). Rows that need review are ignored by `private.find_rider` (new orders keep linking to the original, and a duplicate with a photo cannot win the link) and by `my_riders()` (an unverified row cannot reach anyone's account, nor become the "registered" row `buyPlanAsMember` charges). A fully registered match still answers `already_registered`, but with a null id: no upload and, with a plan, the action asks the customer to sign in and buy from the account. The browser never receives a rider id. Every submitted contact is matched on its own (a fully registered match wins), and the RPC takes its advisory locks in one sorted order plus a shared lock for the park-wide cap. The validation and throttles of ADR-0064 are restored (ADR-0083's rewrite had dropped them).
- **Consequences:** a genuine customer whom staff had already entered, but who never finished registering, becomes two rows until staff merge them, and their account shows the original (unregistered) row meanwhile; there is no merge tool or duplicate badge in /admin yet (follow-up). With a plan selected, "already registered" is distinguishable from a new registration, so someone can learn that a contact belongs to a registered customer (no data about them). Anything written by the old path before this fix (filled contacts, `self_registered`, waivers) is not rolled back automatically.

---

## ADR-0107 — Meta Conversions API mirrors the Pixel events from a consent-gated server action; purchases are verified

- **Status:** Accepted
- **Date:** 2026-11-16
- **Context:** the owner set up the Conversions API in Events Manager (ViewContent, Lead, InitiateCheckout, CompleteRegistration, Purchase) to recover conversions the browser Pixel loses to ad blockers. Consent lives in the browser (localStorage), so the server cannot know it on its own, and a public endpoint must not let anyone invent sales.
- **Decision:** `trackPixel` gives every Meta event an event id and, besides `fbq`, calls the server action `reportMetaEvent` with the same id, only after marketing consent and without waiting for fbevents.js. The server adds IP, user agent, `_fbp` / `_fbc`, country `lt` and a signed-in customer's confirmed e-mail, phone and name (hashed with SHA-256 per Meta's rules) and posts to Graph API `v26.0`. A `Purchase` is never taken from the browser: the browser sends only a proof that the payer's own return page has, the reservation payment's random id (`?pid=`) or the coupon / plan Stripe Checkout session id (`?sid=cs_…`); guessable references (KP-…, PM-…, plan order refs) are refused, so nobody can report someone else's order and attach that customer's hashed contact to their own browser ids. The server reads the row, sends nothing unless it was paid within the last 48 hours (Meta's de-duplication window), builds the event id itself (`purchase-<payment id or reference>`, the same as the browser Pixel's) and uses that row's amount and contact; a replay inside the window is merged by Meta, an older one is refused. This followed an automated security review of the first version, which looked orders up by reference and took the event id from the browser. A second review round added: "paid" means the row's paid status (payments `apmoketa`; coupons `aktyvus` / `panaudotas` with nothing refunded; plan orders `apmoketa`), so a refunded or cancelled order is never reported; the discount code and the payer's identity come only from the row (never mixed with whoever is signed in on that browser); coupons are valued at face value like GA and the Pixel so both copies agree; the server enforces consent itself through a `vm_mkt` cookie that the banner writes alongside its localStorage choice (`syncMarketingConsentCookie`), instead of trusting the browser's check; the source URL sent to Meta has no query, so the payer's `?pid` / `?sid` never leaves the site; and the token travels in the `Authorization` header, not the URL. Only this site's hosts are accepted; `localhost` only with `META_CAPI_TEST_EVENT_CODE`, so development never pollutes ad data. The token is server-only (`META_CAPI_ACCESS_TOKEN`).
- **Consequences:** Meta deduplicates browser and server copies by event id. Non-purchase events can still be faked by calling the action directly (they carry no money and are bounded), accepted as a small risk. Anonymous visitors are matched only by IP, user agent, fbp and fbc, plus (2026-11-17) the name, e-mail and phone they type into the form of an `InitiateCheckout` (see "Typed contact" below); Lead and CompleteRegistration contact is still not sent unless the visitor is signed in. Meta now receives hashed personal data for consenting visitors; the privacy policy (`components/legal/privacy-content.ts`, "Slapukai ir analitika") says so: the events, IP, browser data, Meta cookie ids and the SHA-256-hashed e-mail, phone, name, surname and customer number, only with marketing consent. `META_CAPI_TEST_EVENT_CODE` applies only to events from `localhost`, so a code left in production cannot divert live events to Test events. A replay of a paid return page inside 48 hours gets the same server-built event id, so Meta merges it rather than counting a second sale. Checked: a test event to the live endpoint returned `events_received: 1`, and a ViewContent from localhost showed in Test events as Processed.

---

**Typed contact (2026-11-17, amends ADR-0107):** the checkout forms (plan pass, coupon order, WAKE coupon dialog) hand the contact the visitor just typed to `trackCheckout`, which sends it with the `InitiateCheckout`: to the browser Pixel as advanced matching (`fbq("init", id, { em, fn, ln })` before the track call; the Pixel hashes it; the phone is left to the server) and to `reportMetaEvent`, which hashes e-mail, phone and name for the Conversions API. Only for events with marketing consent and only for non-Purchase events: a signed-in customer's confirmed details win, typed values only fill what the account lacks, and a Purchase still ignores anything from the browser and is built from the paid order. A malformed e-mail is dropped by the normaliser instead of rejecting the event. Never sent to Google Analytics (tests assert it). Why: Meta's own estimate for e-mail is the second largest lift in matched conversions, and the pass buyer is otherwise anonymous until Purchase. Risk accepted: a caller of the server action can attach a made-up contact to a non-purchase event (same as before for the other fields). Checked with the real Pixel: `ud[em]` (SHA-256), `ud[fn]`, `ud[ln]` appear on the event that follows the `init`.

---

## ADR-0106 — Campaign conversions: a consent-aware landing view and the discount code as the campaign label

- **Status:** Accepted
- **Date:** 2026-11-16
- **Context:** the WAKE Black Friday page (`/registracija/wake/black-friday`) is promoted with ads, and the owner wants ad conversions in Meta and GA. Sign-up, checkout and purchase were already tracked (ADR-0103, ADR-0105), but nothing marked the landing, and a Black Friday sale looked like any other plan sale.
- **Decision:** plan registration pages send GA `view_item` / Meta `ViewContent` through `TrackViewItem`, which waits for the cookie answer and fires once when analytics or marketing is allowed (firing on load would drop it, since ad visitors meet the banner first). The applied discount code travels as `coupon` on view, checkout and purchase (GA ecommerce `coupon`, Meta custom parameter `coupon`); the paid page gets it from the scoped `plan_order_state(session_id)` function, which now also returns `discount_code` (migration `20261116180400`, applied), so the page never reads `rider_plan_orders` directly. No separate campaign event: the code is the label, so any future campaign code works the same way.
- **Consequences:** reports split campaign sales by `coupon = WAKEBLACKFRIDAY2026`. Meta and GA still have to be set up in their own tools (GA key event `purchase`, Meta custom conversion on `Purchase` with that coupon); attribution to ads depends on Meta's fbclid / GA's gclid and UTM handling, which needs the visitor's consent on the landing page.

---

## ADR-0105 — Meta Pixel events ride on the GA helpers

- **Status:** Accepted
- **Date:** 2026-11-16
- **Context:** the owner wants the Meta Pixel on every page with events. The Pixel loader already existed (consent "marketing" category, `MetaPixel` in `components/consent/trackers.tsx`, PageView on load and on every route change, ADR-0085) but no events were sent and `NEXT_PUBLIC_META_PIXEL_ID` was not set.
- **Decision:** the four GA helpers in `lib/analytics.ts` also send Meta's standard events: `trackLead` → `Lead`, `trackCheckout` → `InitiateCheckout`, `trackPurchase` → `Purchase` (`eventID` `purchase-<transactionId>` so a reloaded return page counts once; value 0 when the amount is unknown, since Meta requires one), `trackSignUp` → `CompleteRegistration`. Parameters are `content_category`, `content_name`, `value`, `currency`: the same no-personal-data rule as GA. Gated separately on marketing consent and the Pixel id. The pasted `<noscript>` image is left out: without JavaScript the consent banner cannot be answered, so it would track without consent.
- **Consequences:** no call site changed; every place that reports to GA reports to Meta too. Admin and `/embed` pages stay untracked. ~~No server-side Conversions API, so ad blockers and refused consent mean fewer Meta events than real ones.~~ Superseded by ADR-0107: the Conversions API now sends a server copy of each event (with the same event id) for consenting visitors, so ad blockers no longer hide them; refused consent still means no Meta events.

---

## ADR-0104 — An event's sale keeps `price` as the charged price and adds a display-only `regular_price`

- **Status:** Accepted
- **Date:** 2026-11-16
- **Context:** the owner wants to put a sauna session (or any event) on sale. Ticket totals are computed from `events.price` in several database functions (`create_event_ticket`, the reservation and discount-code checkout, staff tickets in `createEventTicket`).
- **Decision:** `price` stays what a ticket costs; during a sale it holds the sale price. New nullable `events.regular_price` is the pre-sale price, only for showing it struck through (check: above `price`, needs a `price`). The admin form keeps "Kaina, €" as the regular price and adds an optional "Akcijos kaina, €"; on save the sale goes to `price` and the regular price to `regular_price`. Sessions priced by a program have no sale field (the program sets the price).
- **Consequences:** no pricing function changed, so every channel (site, staff tickets, discount codes) charges the sale price at once. Ending a sale means clearing "Akcijos kaina". No start/end dates for a sale. Quad tour pages do not show the struck-through price yet.

---

## ADR-0103 — A sale's origin (online vs admin) comes from the existing `source` column

- **Status:** Accepted
- **Date:** 2026-11-16
- **Context:** the owner wants to see on Apžvalga which sales customers made themselves and which staff entered in /admin.
- **Decision:** no new column. `Sale.source` reads `booking_source` from bookings, quad rentals and event tickets (`svetaine` = the site, `telefonu` / `vietoje` = staff). Coupons have no source and are only ordered on /kuponai, so they count as `svetaine`; bracelet plans are only sold at the till, so they count as `vietoje`. `saleOrigin()` folds it to "Internetu" / "Admin"; `SaleFilters.origin` filters the table and the stats.
- **Consequences:** a booking without a source (older rows, if any) shows as Internetu. If staff ever issue coupons by hand, coupons need a source column first.

---

## ADR-0103 — Google Analytics events go through one consent-gated helper and use GA4's recommended names

- **Status:** Accepted
- **Date:** 2026-11-16

**Context.** ADR-0085 loads GA4 only after the visitor accepts analytics, and GA's enhanced measurement already reports page views (including App Router route changes). What was missing was what visitors do: requests sent, checkout started, payment received.

**Decision.** `lib/analytics.ts` is the only place events are sent. `trackEvent` returns unless a GA id is set and the stored consent allows analytics (the same test the loader uses), and waits up to 5 s for gtag.js, so call sites never check consent. Events use GA4's recommended names so reports and key events work without setup: `generate_lead` (a request or enquiry filed without paying online, `lead_type` says which), `begin_checkout`, `purchase` (once per transaction id, sent from the paid return pages by `TrackPurchase`) and `sign_up`. Parameters are the chosen item and a euro value only: no names, phones, e-mails or references. The admin, the embed widgets and server-side events are not tracked.

**Consequences.** Mark `generate_lead`, `purchase` and `sign_up` as key events in GA (Admin → Events) to see conversions per page. Online-paid bookings are counted at `purchase`, pay-on-site and staff-confirmed requests at `generate_lead`. A coupon's `purchase` value is its face value, not the discounted amount paid. Embedded widgets on other sites do not report, because the cookie banner lives in the root layout. Tests in `lib/analytics.test.ts`.

---

## ADR-0102 — Sirvoy (Booking.com's channel manager) is read in over iCal, one way, and counts as stay stock

- **Status:** Accepted, built 2026-11-16 (feed addresses still to be entered by the owner)
- **Date:** 2026-11-16
- **Context:** the 14 Booking.com apartments need to appear on the admin calendar, and a night sold on Booking.com must not be sellable on /rezervacija. The Booking.com Connectivity API is limited to certified partners; a channel manager costs money and was not wanted.
- **Decision:** poll each Sirvoy room's iCal export (the property's Booking.com connection is XML via Sirvoy, so Booking.com has no iCal of its own; Sirvoy has no open API) every 15 min from a Vercel Cron route into `external_blocks` (one row per reservation, 1 unit each), fed by `external_calendars` (14 feed URLs, owner-only, never sent to the browser). `stay_occupancy()` and the stay capacity trigger count blocks like bookings. No reverse feed: our bookings are not published to Booking.com. Details in [[booking-com-sync]].
- **Consequences:** no guest name, price or contact on blocks (iCal has none). Booking.com's 15-60 min refresh leaves a short double-booking window. Adds `CRON_SECRET` and the project's first `vercel.json`. The 14 apartments are the existing `namelis-2` (8 units) and `namelis-4` (6 units): no new stay types, 8 + 6 feeds.

---

## ADR-0102 addendum — how it is built

- **Data:** `external_calendars` (14 rooms, label = Sirvoy room number), `external_calendar_feeds` (secret URLs, RLS with no policy), `external_blocks`. One block = one room for those nights, counted per distinct room so overlapping events never double count.
- **Stock:** `private.external_units_on` feeds `stay_occupancy()` and `enforce_stay_capacity()`; verified in rolled-back SQL (overlap counts once, check-out day free, an empty feed clears, a full type raises `stay_full`).
- **Safety:** only `secured.sirvoy.com/ical/<id>` is accepted (form, action, column check, fetch), no redirects, 15 s, 2 MB; a non-iCal reply never clears blocks; a failed read keeps the old ones and shows the error on the room. Feed URLs never reach the browser; the owner saves them through `set_external_feed`, and the service role only calls three sync functions.
- **Not done:** blocks carry no guest details (iCal has none); the mobile app's data model does not include them; the Sirvoy booking webhook (JSON with guest names) remains a later upgrade.

---

## ADR-0101 — Staff quad tours go through the website's database function; availability is computed from the store

- **Context:** the staff booking flow only had a plain hourly rental, while /rezervacija sells Mini / Midi / Maxi tours at any hour with a minimum number of quads, gear, and start times that follow the free fleet.
- **Decision:** `createQuadTour` calls `create_quad_tour_rental` (granted to authenticated), so route price, gear, minimum quads, opening hours and the shared fleet are enforced in one place for both channels, then sets `status` and `source` (the function files a pending website request). Start hours in the staff forms come from `tourStartsOn` / `rentalStartsOn`, which rebuild `QuadTaken` from the rentals the admin already holds and reuse the public `quadTourStarts`; the database remains the last check.
- **Consequences:** a tour filed by staff briefly exists as a pending website-source row between the function call and the update (a failed update leaves it pending, with the error shown). Tour departure events (`tourRouteId`) stay unused (ADR from 2026-11-12). Staff tours send no SMS or e-mail.

## ADR-0100 — Staff bookings start from a chooser, and staff can add event / session tickets

- **Context:** the new-booking form opened pre-filled with the first sauna on the picked day, so a stray click created a private sauna booking. Staff also had no way to add a ticket to an event or public sauna session (tickets came only from the website).
- **Decision:** step 1 lists the day's options (`bookingOptionsOn`) and nothing is preselected; the form (step 2) is for what was chosen. `createEventTicket` inserts into `event_tickets` as staff: permission Renginiai, or Keturračiai for category `keturratis` (the same rule as the tickets RLS policy); total = event price × people read server-side; the existing triggers give the reference, enforce capacity (`event_full`), skip phone verification for staff and link the customer by contact. A picked cabin type is passed as `stayTypeId` and used when valid.
- **Consequences:** no migration. Staff-entered tickets send no SMS / e-mail and carry no note, like staff bookings. Tickets have no price override. Quad tour departures (events joined to rentals via `tourEventId`) still have no staff booking path.

## ADR-0099 — Admin search runs in the browser over the data the admin already holds

- **Context:** the owner wants one search box in the admin header. Every admin screen already loads its tables into the store (`useAdmin()`, RLS-filtered per role), and customers run into the thousands but not millions.
- **Decision:** `searchAdmin` filters those arrays client-side (no new endpoint, no index): words must all match, diacritics ignored, digit runs match stored phone numbers via `normPhone`. Hits reuse `SaleTarget`, so `useSaleDetails` opens the existing panels. The palette is a dialog opened from the header and by Ctrl/⌘+K.
- **Consequences:** a role only finds what it may read (a Rezervacijos-only role finds no customers). Inquiries open their page, not a panel (no deep link yet). If the data grows past what the store holds (the 1000-row page limit on riders is already worked around in the repository), search needs a server query.

## ADR-0098 — Till payment method is set once through a function, not an update policy

- **Context:** the till assigns the plan (a `purchases` row is written) before the bracelet is scanned; the owner wants the card / cash choice as the step after the scan. `purchases` is an append-only audit log for staff (insert and read policies only).
- **Decision:** nullable `purchases.payment_method` (`kortele`, `grynais`) and `public.set_purchase_payment(purchase, method)`: security definer, requires the `apyrankes` permission, only updates a row whose method is still null, returns whether it did. No update policy was added, so staff still cannot edit or delete sales.
- **Consequences:** a wrong choice cannot be corrected from the app (the function refuses a second set); correcting needs SQL. "Nurodysiu vėliau" and closing the dialog leave it null, and there is no screen yet to fill it in later. Existing purchases stay null.

## ADR-0097 — Abonementai is a sub-tab of Plaukimas in the UI, not a separate category

- **Context:** after ADR-0096 the till had Plaukimas, Įranga and Abonementai tabs; the owner wants season passes under Plaukimas, as Bilietai and Abonementai.
- **Decision:** presentation only. `RIDE_PLAN_GROUPS` (`lib/ride-plans.ts`) maps the unchanged categories to tabs; `PlanGroupTabs` renders it for both the till picker and the catalogue. `ride_plans.category` keeps `Abonementai`, because `lib/coupons.ts` (season-pass products) and the Klientai subscription filter read it. No migration.
- **Consequences:** a new group or section is a change to `RIDE_PLAN_GROUPS`; a new stored category still needs ADR-0096's list and a migration.

## ADR-0096 — Bracelet plan categories reduced to three (amends ADR-0039)

- **Context:** the owner does not sell Pramogos, Apgyvendinimas, Parduotuvė or Dubenėlyje through the bracelet till; their empty tabs cluttered Pardavimas and Planai. No plan or purchase used them.
- **Decision:** `RIDE_PLAN_CATEGORIES` is `Plaukimas`, `Įranga`, `Abonementai`. The `ride_plans.category` check constraint was replaced to match (migration `20261113225413_ride_plan_categories_trim.sql`, applied).
- **Consequences:** adding a category again needs a new migration as well as the list entry. `purchases.plan_category` is free text, so old sales keep their stored label.

## ADR-0095 — Inquiries can be removed from the board, but not while they hold cabins or saunas

- **Context:** the Užklausos board had no way to delete an inquiry (test and spam entries piled up). The `uzklausos` delete RLS policy already existed.
- **Decision:** `deleteInquiry(id)` (`app/admin/actions/bookings.ts`, permission `uzklausos`) hard-deletes the inquiry; notes cascade. It refuses an accepted one (`accepted_at` set) with "release it first", and the delete repeats `accepted_at is null`. UI: a trash button on each card and "Pašalinti užklausą" in the panel, both through `useDeleteInquiry` (confirm dialog). No migration.
- **Consequences:** no "undo". Releasing first keeps the cabin and sauna bookings' own cancel trail instead of orphaning confirmed bookings (`bookings.inquiry_id` is `on delete set null`).

---

## ADR-0094 — The admin sign-in limit is atomic and fails closed (amends ADR-0093)

- **Context:** ADR-0093 checked the limit and recorded the try afterwards, so a burst of parallel guesses could all pass the check; and when the limiter was unavailable the sign-in stayed open and unlimited.
- **Decision:** `admin_login_check` takes advisory locks (per IP, per e-mail) and writes a reservation row when it allows the try; a successful sign-in clears that IP + e-mail pair's failures (`admin_login_record(..., true)`), a failure needs no second write. `guardLogin` refuses for a minute when the limiter cannot answer. Limits are unchanged (10 per IP, 5 per e-mail).
- **Consequences:** a missing `PHONE_VERIFICATION_SECRET` or `SUPABASE_SERVICE_ROLE_KEY` now blocks the admin sign-in until fixed (the e-mail address of an owner can still be reset in the Supabase dashboard). A spread-out attack on one e-mail can still lock its sign-in for 15 minutes.

---

## ADR-0093 — Own per-IP and per-e-mail limit on the /admin sign-in, fail-open

**Context.** The staff sign-in (password or e-mailed code) had only Supabase Auth's built-in per-IP limits (about 30 attempts per 5 minutes) and no per-account lockout, so slow guessing or a spread-out attack on one staff e-mail was not stopped.

**Decision.** The three sign-in server actions ask `guardLogin` (`lib/admin/login-limit.ts`) before calling Supabase Auth and record the result afterwards. The count lives in `private.admin_login_attempts`, behind two service-role-only RPCs; IP and e-mail are stored only as HMACs (`PHONE_VERIFICATION_SECRET`). Limits: failed password / code checks 10 per IP and 5 per e-mail per 15 minutes; code e-mails 10 per IP and 5 per e-mail per hour. The same message is shown whatever the reason, and unknown e-mails are counted too, so the form still reveals nothing. If the limiter or the secret is unavailable it fails open (logged), because Supabase's own limits remain and a configuration slip must not lock the owners out.

**Consequences.** Someone who knows a staff e-mail can lock that address out of password sign-in for up to 15 minutes by failing five times (the code route and an owner on another IP are unaffected only if under their own limits). No CAPTCHA yet. Staff passwords need 12+ characters when changed; existing shorter passwords keep working until changed. The migration must be applied before the code is deployed, or the limiter silently stays off.

## ADR-0092 — Pay-on-site bookings are confirmed by an SMS-verified phone, not by staff

> Superseded by ADR-0173 (2026-12-03): visitors can no longer pay on site.

- **Context:** cash bookings were filed `laukia` and staff had to confirm each by hand, though the customer is already a signed-in account.
- **Decision:** `payOnSite` bookings require an account with a confirmed phone (email-only accounts add one with `AddPhone` in the checkout dialog). Right after filing, `confirm_cash_request(reference)` (security definer, `authenticated` only) sets the caller's own pending, unpaid website request to `patvirtinta`; it refuses without a confirmed phone.
- **Consequences:** cash bookings take the slot at once; abuse is bounded by the verified phone. Anonymous and embed forms are unchanged (still staff-confirmed). Staff can still cancel.

---

## ADR-0085 — Cookie consent gates Google Analytics and Meta Pixel

- **Status:** Accepted
- **Date:** 2026-11-13

**Context.** The site set only strictly necessary cookies (login session, admin theme, preview gate), so it needed no banner. The owner will add Google Analytics 4 and Meta Pixel, which set cookies and send data to Google and Meta, so the ePrivacy rules and GDPR require prior opt-in.

**Decision.** `ConsentManager` (root layout) shows a first-visit bar with equal-weight "Tik būtini" and "Priimti visus" plus "Nustatymai" (a dialog with per-category switches, also opened from the footer's "Slapukų nustatymai"). The choice is stored in this browser's `localStorage` (`vm_consent`, versioned, asked again after a year). The tracker scripts (`GoogleAnalytics`, `MetaPixel`) are mounted only for what was allowed; their IDs come from `NEXT_PUBLIC_GA_MEASUREMENT_ID` and `NEXT_PUBLIC_META_PIXEL_ID`, and with neither set there is no banner, no footer link and nothing loads. A category without an ID is never offered. Withdrawing a category reloads the page and tracker cookies of every disallowed category are deleted on each load. `/admin/*` and `/embed/*` are never tracked and never show the banner. No Consent Mode: nothing Google or Meta loads before consent.

**Consequences.** Adding a tracker means a new category in `consent-categories.ts` and a bump of `CONSENT_VERSION` so everyone is asked again. The privacy policy has a "Slapukai ir analitika" section. Consent is per browser, not per account. Embeds on other sites are the host site's responsibility.

---

## ADR-0084 — Simplified React Native (Expo) iOS staff admin app in `mobile/`

- **Date:** 2026-11-13. **Status:** code done; migration `20261112181041_staff_push_tokens.sql` created (NOT yet applied to the live DB).
- **Context:** park staff need a fast iOS mobile companion for day-to-day operations on the dock and at reception (confirming/cancelling bookings, checking riders in/out on the water and assigning bracelets via a connected USB HID reader, answering inquiries, activating/redeeming coupons, searching the 8,900+ customer directory, and receiving instant push notifications) without carrying a laptop or duplicating the CMS/catalog configuration screens.
- **Decision:** `mobile/` is a `pnpm` workspace package running Expo SDK 58 / React Native (upgraded from 53 on 2026-11-13: Expo Go on a physical iPhone only supports the newest SDK) with Expo Router, importing pure TypeScript types, mappers, permissions, and pricing helpers directly from `@/lib/*`. Every colour, spacing, radius, and Termina font role comes from `useAppTheme()` (`mobile/src/theme/use-app-theme.tsx`) with zero raw hex or numbers in `StyleSheet.create()`. Connected USB IC/RFID readers work on iOS as a hardware HID keyboard wedge captured by `<UsbScanTarget>` (`showSoftInputOnFocus={false}` keeps the iOS soft keyboard hidden while capturing digits and mapping Lithuanian number-row characters `ąčęėįšųū„“` → `1234567890`). Reads and standard writes talk directly to Supabase under the signed-in staff member's RLS policies (`staff` + `staff_roles`); operations requiring server-only secrets (Stripe refund on cancellation, Resend coupon emails, customer SMS notifications) call `POST /api/admin/mobile-action` authenticated with the staff member's Supabase Bearer token. Native push notifications use `public.staff_push_tokens` + `lib/push/staff-push.ts` wired into `lib/notify.ts` alongside Twilio SMS.
- **Consequences:** web-only owner/CMS configuration screens (sauna rate tables, cabin types, quad fleet, event CRUD, price sheet, staff/role management) stay exclusively in the Next.js `/admin` web app.

---

## ADR-0084 — The staff "paid" notification carries who booked and what (extends ADR-0079)

- **Context:** the staff SMS read only "Apmoketa ir patvirtinta MM-1103: 1.50 EUR. Zr. /admin"; staff had to open the admin to learn who paid and for what.
- **Decision:** service-role function `paid_staff_details(payment_id)` returns, per request, the customer name, e-mail, phone, people, units, price, discount code and note. `loadPaidRequests` merges it into `PaidRequest.staff` and the webhook now loads the requests for every payment (the customer messages still use them only when `confirmed`). Staff SMS (ASCII), staff e-mail (time of payment, customer block, one block per request, code, notes) and the staff push all list the customer and each request with date, time, people and price. A failed read of the details leaves those lines out; the payment's own phone/e-mail are the fallback contact.
- **Push:** carries the reference, amount and the request lines only, no name, phone or e-mail (third-party provider, lock screens).
- **Unchanged:** customer messages; duplicate-payment alerts; coupon and plan payments (their own staff mails already list buyer and product).

## ADR-0083 — One customer per phone number or e-mail: orders and registration link to the existing customer

- **Date:** 2026-11-13. **Status:** code done; migration `20261112175237_link_customers_by_contact.sql` APPLIED to the live project 2026-11-13 and verified (4 triggers, 6 orders left unlinked, rider count unchanged at 8958, PR-1021 on the registered profile).
- **Context:** an order was tied to a customer (`rider_id`) only by the one-time 7 Nov backfill, so every later order (e.g. PR-1021) was unlinked, and `/registracija` always inserted a NEW rider, so the same person became several customers (the owner's e-mail matched 9). Klientai's order history and the customer-name links need a stable customer per person.
- **Decision:** a customer is identified by phone (`private.norm_phone`, `phone` or `phone2`) or e-mail. `private.find_rider(phone, email)` returns the match: a customer who finished registering (photo) first, then the oldest. `private.find_or_create_rider` creates one from the order's contact only when nothing matches (advisory lock per contact so two simultaneous orders do not create two). BEFORE INSERT triggers on `bookings`, `quad_rentals`, `event_tickets` (`customer_*`) and `coupons` (`buyer_*`) set `rider_id` when the insert did not, so every path (public forms, staff entry, Stripe flows) links. `register_rider_public` now returns `(rider_id, already_registered)`: it reuses the matching customer, fills BLANK fields only (phone and e-mail are unverified, so nothing stored is overwritten), sets `self_registered`, adds a waiver row; a customer who already finished registering is returned as `already_registered` and the action skips the uploads. `create_plan_order` no longer requires `self_registered` (the server passes the id it was just given). The existing unlinked orders are linked to existing customers only (12 of 18; the 6 left are test e-mails and one coupon buyer): nothing is created by the backfill.
- **Consequences:** the admin keeps `makeCustomerLookup` (same order) as a fallback. Customers that are already duplicates are not merged (the owner's e-mail still matches several; the registered one wins the link). Phone and e-mail are not verified at purchase, so a typo or a shared number links an order to the wrong customer; and a public registration with someone else's phone/e-mail can fill that customer's blank fields and, if they have no photo yet, attach its photo (accepted: fill-only, first writer wins). **Superseded for registration by ADR-0106:** that path was an account-takeover route and is closed.

---

## ADR-0083 — Owners edit public service pages through DB overrides on top of the code defaults

- **Context:** the service pages (Pirtis, Vandenlentės, Keturračiai, Nakvynė, Restoranas, Šventės and the celebration pages) keep their texts, info boxes and FAQ in `components/services/service-content.ts` and their photos in `public/landing`; changing a word needed a deploy.
- **Decision:** table `page_content` (`slug` pk, `content jsonb`, public read, owner-only write) holds only the fields an owner changed; `mergeServiceCopy` puts them over the code default, `facts`/`questions`/`photos` replace the whole list. Photos go to the public `page-photos` bucket (owner-only write). Saving stores the diff against the default (`overrideFromEdit`), so untouched fields keep following code changes, and deletes storage files that left the gallery. An invalid row or a failed read falls back to the defaults. Owner-only at `/admin/puslapiai` (no new permission). Prices, schedules, sauna/quad/stay boxes stay data-driven and are not editable there.
- **Consequences:** the home page, `/renginiai`, `/kontaktai` and the embeds are still code-only (next step). An override of `photos` replaces the page's default gallery entirely (for Pirtis that includes the sauna photos from `/admin/pirtis`). Photos uploaded but not saved stay in the bucket until the page is saved again.

## ADR-0082 — The admin refreshes itself from Supabase Realtime change notifications

- **Date:** 2026-11-13. **Status:** code done; migration `20261112171854_realtime_admin_tables.sql` APPLIED to the live project 2026-11-13 and verified (13 tables in `supabase_realtime`).
- **Context:** the admin loads all its data in the server layout, so a new booking, a payment status change from the Stripe webhook or another staff member's edit only showed after a manual reload.
- **Decision:** the tables that customers, payments and the webhook change (`bookings`, `quad_rentals`, `event_tickets`, `payments`, `coupons`, `events`, `inquiries`, `sauna_blocks`, `riders`, `purchases`, `rider_cards`, `rider_sessions`, `rider_comments`) are added to the `supabase_realtime` publication. `AdminLiveUpdates` (mounted in the panel layout) subscribes through a browser client (`lib/supabase/client.ts`, the staff session's JWT via `realtime.setAuth`) and, on any change, calls `router.refresh()` so the existing store adopts the fresh server data. A burst is debounced (600 ms quiet, 4 s at most), changes while the tab is hidden are applied when it is shown again, and a reconnect refreshes once to catch up. Realtime only says THAT something changed; no row data from the event is used, and every read still goes through the server load with RLS.
- **Consequences:** Realtime filters events with the subscriber's RLS, so only staff with a SELECT policy on a table receive its changes (anon has none on these, except `events`, which is public). A refresh replaces optimistic local state with server data; open dialogs and their form drafts keep their own state. Config tables (prices, plans, roles, settings) are not published: a change there still needs a reload by the other staff. No new-booking toast yet.

---

## ADR-0081 — Cancelling a paid request can refund its share through Stripe

- **Date:** 2026-11-13. **Status:** code done; migration `20261112164137_request_refunds.sql` APPLIED to the live project 2026-11-13 and verified (RLS on, the three functions executable by `service_role` only, 0 rows).
- **Context:** cancelling in the admin only changed a status; the customer's money stayed unless staff remembered to refund in the Stripe Dashboard (the `charge.refunded` webhook then recorded it). One online payment can cover several requests.
- **Decision:** `cancelRequest(kind, id, refund)` (`app/admin/actions.ts`) cancels through the existing status actions (same permission checks), then, if asked, `lib/refund.ts` refunds that request only: `begin_request_refund` reserves a row in the new `request_refunds` (one per request (`kind` + row id, unique), which stops a second refund of the same request in normal operation (the one remaining gap is a Stripe refund that succeeds while recording it fails and the 24 h idempotency window then passes: that case is reconciled against Stripe and left for staff, never retried blindly)) capped at the request's `total` and at what is still unrefunded on the payment (counting manual Dashboard refunds, `payments.refunded`); Stripe `refunds.create` (idempotency key per request, `reason: requested_by_customer`); `finish_request_refund`, or `fail_request_refund` if Stripe refuses. The existing webhook records the refund on the payment. In the admin, cancelling a request paid online opens `CancelRefundDialog`: refund and cancel, cancel without refund, or leave it. A failed refund does not undo the cancellation: staff see the reason and refund in Stripe.
- **Consequences:** same permission as the cancel (rezervacijos / keturraciai / renginiai), not owner-only. Coupons, bracelet-plan orders and other flows are not refunded by this (a full Dashboard refund still cancels them through the webhook). The customer still gets the normal "atšaukta" message, which does not mention the refund.

- **Hardening (security review + Stripe docs, 2026-11-13):** (1) a request is found by `(kind, id)`, never by a reference searched across tables: `request_refunds` is unique on `(kind, request_id)`. (2) Per Stripe (error-low-level, idempotent_requests): a `5xx`, timeout or connection error is an unknown outcome and Stripe replays a saved error for the same idempotency key, so the reservation is only released on a definite refusal (a 4xx other than 409/429, or a refund that came back `failed`/`canceled`). Otherwise it stays pending and the server reconciles: list the payment intent's refunds and match `metadata.reference`; a pending row is handed back (`resumed`) on the next attempt and reconciled before any new call; no new Stripe call after 24 h (key window), staff are told to check Stripe. The old silent deletion of pending rows older than two minutes is gone, and the `finish_request_refund` result is checked. Migration `20261112165835_request_refunds_by_kind.sql` APPLIED to the live project 2026-11-13 and verified (new `begin_request_refund(kind, id, staff)` service-role only, unique on `(kind, request_id)`, 0 rows).

---

## ADR-0080 — WAKE season passes are bracelet plans bought online, not coupons (supersedes the season-pass part of ADR-0069)

- **Date:** 2026-11-13. **Status:** code done; migrations `20261112151712_rider_plan_orders.sql`, `…161000_my_riders_registered.sql` and `…170000_my_riders_registration_details.sql` APPLIED to the live project 2026-11-13 and verified (2 online plans, coupon passes inactive, RLS on, order RPCs executable by `service_role` only, `online_plans()` by anon).
- **Context:** the owner wants "WAKE abonementas" to be a real purchase of an apyrankė plan, not a coupon code. The buyer must be registered (contacts, photo, signed rules); after payment the plan is attached to the rider and staff bind the physical bracelet at the park.
- **Decision:** `ride_plans.sold_online` marks the plans for sale; the two passes (750 € / 950 €) are inserted as category `Abonementai` and the matching coupon products are deactivated. Public read through `online_plans()` (security definer, nothing else of `ride_plans` is exposed). New `rider_plan_orders` (reference `AB-…`, plan snapshot, status `laukia_apmokejimo` / `apmoketa` / `atsauktas`, Stripe ids, `purchase_id`), staff-read only (`apyrankes`). All order RPCs are service-role only: `create_plan_order`, `attach_plan_order_session`, `abandon_plan_order`, `complete_plan_order_payment`, `expire_plan_order_session`, `refund_plan_order_payment`, `plan_order_state`. `/registracija?abonementas=<plan id>` runs the registration, and `registerRider` creates the order for the rider it just made (never a client-supplied rider id) and returns a Stripe Checkout URL. The webhook (`lib/plan-payment.ts`, dispatched by `metadata.plan_order_id`) sets the order paid, inserts a `purchases` row, sets `riders.plan_id`, and emails the buyer and staff once (`newly_paid`).
- **Consequences:** swim plans (category Plaukimas) are sold the same way: migration `20261112154106_sell_swim_plans_online.sql` flags all but "Papildoma valanda" (applied 2026-11-13). Staff switch plans on or off with the "Internetu" toggle in /admin/apyrankes → Planai. The coupon ride dialog only serves leftover `kabelis` coupon products. A visitor who cancels Checkout must register again (a second rider row; staff merge duplicates). A full refund cancels the order but leaves the rider's plan for staff to change. The admin plan price is the online price.

- **Security review follow-up (applied 2026-11-13, verified):** `my_riders()` matches a rider by e-mail, `phone` or `phone2`, and `phone2` is staff-entered, so it can be someone else's number. `20261112153707_my_riders_primary_match.sql` adds `primary_match` (confirmed account e-mail = `riders.email`, or confirmed account phone = `riders.phone`). A `phone2`-only match still returns name, plan, bracelets and purchases (ADR-0062) but every registration field (e-mail, phones, birth date, photo path, waiver date) is null, no photo URL is signed, and it does not count as the customer's registration. An explicit owner link (`riders.user_id`) would be cleaner but needs a backfill: not done.

---

## ADR-0079 — A paid reservation is confirmed automatically and the customer gets what was booked (revises ADR-0026)

- **Decision:** `complete_payment` now sets the payment's requests (`bookings`, `quad_rentals`, `event_tickets`) from `laukia` to `patvirtinta` itself, and returns `confirmed`. A payment that needs a look (`needs_review`: odd amount, or slots not restorable after a late payment) is not confirmed and stays for staff. The webhook then sends the SMS and email built from `paid_request_details` (what, date, time) instead of "we will confirm shortly".
- **SMS (ASCII, Lithuanian letters folded):** "Jusu mokejimas gautas. Jusu rezervacija:" then per request "Pirties seansas: <name>", "Data: <date>", "Laikas: <start-end>", then "Turite klausimu? skambinkite <phone> arba rasykite <email>". Sauna-only reservations show pirtis@vanduomarse.lt, others info@. Stays show the nights; the generic wording remains when the details cannot be read or the payment is under review.
- **Why:** owner: no staff confirmation after payment; the customer must see their booking in the message.
- **Unchanged:** unpaid and pay-on-site requests still wait for staff; the admin can still cancel a confirmed request.

## ADR-0078 — Browser Back from Stripe cancels the unpaid payment

- **Decision:** the Back button never opens our cancel URL, so `ReservationFlow` listens for it (`useReleaseOnBrowserBack`: a `back_forward` navigation or a bfcache `pageshow`) and calls `releaseMyUnpaidPayments`, which releases every `laukia` payment of the signed-in customer through the owner-checked, expiry-confirmed `releaseCancelledPayment` (ADR-0077). The page leaves its "redirecting" state and shows "Mokėjimas nebuvo atliktas...".
- **Why:** owner: slots must be held only while a payment can happen; users leave Stripe with Back or by closing the tab, not only with Stripe's own link.
- **Limits:** it cancels all of the customer's unpaid payments, so someone paying in a second tab while pressing Back in another loses that checkout (the session is expired, the slot freed). Closing the tab without coming back still holds the slot until the session expires (about 31 minutes).

## ADR-0077 — A slot is held only while a payment can still happen

- **Decision:** reservations are still filed before Stripe Checkout (that is how the database prices and checks them), but they are released the moment the visitor returns unpaid via the cancel link: `releaseCancelledPayment` expires the Checkout Session (so it cannot be paid afterwards) and calls `abandon_payment`. A session found already paid stops the release.
- **Why:** the cancel page used to say the slots were still held, and they stayed held until the session expired plus the cron grace.
- **Authorization:** the release runs on the cancel-page GET, so it only proceeds for the payment's owner (`ownsPayment`: its `user_id` equals the signed-in user, not merely readable through RLS, which staff policies also pass); knowing the payment id alone cannot cancel someone's hold. Slots are freed only after the Checkout Session is confirmed expired or found paid (`closeCheckoutSession`); an unconfirmed expiry (transient Stripe error, session still open) leaves the release to the webhook/cron. Idempotent, and the same cancel is also available as the owner-checked `cancelUnpaidPayment` action.
- **Limit:** a visitor who simply closes the tab holds the slot until the Checkout Session expires (Stripe's minimum is 30 minutes; the expired webhook releases it right then). Not holding at all before payment would allow two people to pay for the same slot.

## ADR-0076 — Coupons need no staff step; abuse is limited per IP, not by verification (revises ADR-0073/0074/0075)

- **Decision:** a coupon is bought and paid by the buyer alone. Stripe is the only path: without it the order is refused and nothing is stored; if Checkout cannot open the fresh order is cancelled. No email goes to an unverified address before payment (no order receipt, no order alert); emails go out only after Stripe confirms payment.
- **Guards:** `create_coupon_order` refuses a sixth unpaid order from the same IP in an hour (HMAC of the IP in `coupons.ip_hash`). The function is callable by the service role only (the action uses `createAdminClient`), so the key cannot be forged with the anon key, and a missing hash (no `PHONE_VERIFICATION_SECRET`) refuses the order instead of skipping the cap next to the existing global cap of 100; expired Checkout Sessions cancel their orders (ADR-0075).
- **Why:** a security review noted that, without phone verification, order-time emails could be used to send text to strangers and the global cap could be filled by one script. Removing the manual path removes the first; the per-IP cap narrows the second (a distributed attack can still fill the global cap for about 31 minutes).
- **Kept:** `/admin/kuponai` activation and resend for old pending orders and manual cases.

## ADR-0075 — Gift coupons are paid and issued automatically through Stripe

- **Decision:** the order action opens a Checkout Session for the stored coupon value (anonymous buyer, no account) and the form redirects to it. The webhook is the only thing that issues the code (`complete_coupon_payment`, service-role only, idempotent, rejects a paid amount that differs from the value) and then emails the buyer and the recipient and alerts staff. `checkout.session.expired` cancels the pending order; a full `charge.refunded` cancels the coupon. Coupons use their own columns (`stripe_session_id`, `stripe_payment_intent_id`), not the `payments` table, which is tied to signed-in accounts and reservations.
- **Fallback:** without Stripe keys, or if Checkout cannot open, the order is stored as before and staff arrange payment and issue the code in `/admin/kuponai` (ADR-0074 emails).
- **Why:** staff had to confirm every payment by hand before the code was sent.
- **Needs:** the existing webhook endpoint (same events as reservations), `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY` + `COUPON_FROM_EMAIL`.

## ADR-0074 — Coupon emails reach the buyer and the gift recipient, and staff are alerted

- **Decision:** optional `coupons.recipient_email`. Order placed: buyer receipt + staff alert (`notifyCouponOrdered`, in `after()`). Paid or resent: code to the buyer and, if given, the recipient (`sendCouponEmails`).
- **Why:** only the buyer ever got the code, and staff learned of orders only by opening the admin.
- **Notes:** the new RPC argument has a default so old deploys keep working. Staff alert goes to `STAFF_NOTIFY_EMAIL`, else info@, plus `STAFF_BOOKING_COPY`. Needs `RESEND_API_KEY` and `COUPON_FROM_EMAIL` (or `NOTIFY_FROM_EMAIL` for the order-time emails).

## ADR-0073 — Coupon orders skip phone verification (narrows ADR-0018)

- **Decision:** `/kuponai` orders need no SMS code. Phone is an optional field; the `coupons_phone_verified` trigger is dropped. Bookings, events, quads and inquiries keep theirs.
- **Why:** owner wants gift cards buyable without friction; coupons are paid before use, so a fake phone costs nothing.
- **Guards kept:** honeypot, and the 100 pending orders/hour brake in `create_coupon_order`.

## ADR-0071 — Quad tours are booked at any time, for at least 5 quads (reverses ADR-0055)

- **Date:** 2026-11-12
- **Context:** ADR-0055 sold the Mini / Midi / Maxi products only on dated departures staff published (events with `tour_route_id`). The owner wants guests to book a tour whenever the fleet is free, with a group of at least 5 quads, and no "Turų datos" to maintain.
- **Decision:** the public booking offers every start hour the free fleet covers for the whole route (`quadTourStarts`, from `quad_taken`, with at least the route's `min_units` free) and files the request with route, date and start hour. `createQuadTourRental` calls `create_quad_tour_rental` directly (it already prices from the route and gear rows, checks opening hours, the 120-day window, the rate limit and the fleet, and rejects fewer than `min_units`); migration `20261111222115_quad_tours_any_time.sql` grants it to `anon` / `authenticated` again (ADR-0055 hardening had revoked it) and sets every route's `min_units` to 5. The admin loses the "Turų datos" card, the "Pridėti turą" button and `TourDepartureDialog`; `saveEvent` no longer writes `tour_route_id`.
- **Consequences:** a tour no longer reserves capacity on an event, so two tours can overlap as long as the fleet has the quads; the fleet check in the function, under advisory locks, is the only limit. `QuadPageData.departures` and `QuadDeparture` are gone. The `events.tour_route_id` / `quad_rentals.tour_event_id` columns, `create_quad_tour_departure_rental` and `reject_departure_tickets` stay in the database, unused; old departure events (none exist) would still be listed in the admin calendar. The per-person guided tours (`tourTickets`, events without a route) are unchanged. The group minimum is per route and editable in /admin/keturraciai.

---

## ADR-0091 — Admin server actions are split by domain; unit tests cover the money rules

- **Context:** `app/admin/actions.ts` had grown to 1,550 lines and every admin feature touched it. The refund, cancel-policy and pricing rules had no automated tests.
- **Decision:** one `"use server"` file per domain in `app/admin/actions/`; `index.ts` is deliberately NOT a `"use server"` file so it can re-export them, which keeps `@/app/admin/actions` as the one import path (`import * as actions` in `admin-store.tsx` still works). Helpers shared by two files live in `lib/admin/action-helpers.ts`, because a `"use server"` file may only export async functions. Vitest (`pnpm test`) runs `lib/**/*.test.ts`; `server-only` is aliased to an empty stub and Supabase / Stripe are mocked, so no test touches a real database or Stripe. `settle()` in `lib/notify.ts` logs rejected channels and events that reached nobody (event name only, no contact data).
- **Consequences:** new admin actions go into the matching domain file. Tests sit next to the code they cover. There is still no browser end-to-end test: the booking flow writes to the live database, so it stays a manual check until there is a test project.

---

## ADR-0090 — Staff can hold places on a limited event with `events.held`

- **Context:** the owner wanted to take some places of a sauna session (family, friends) without creating fake bookings.
- **Decision:** `events.held` (integer, default 0): places set aside by staff. `enforce_ticket_capacity` counts `held` next to the real tickets, the public `spotsLeft` is `capacity - sold - held`, and `private.check_event_held` refuses `held + sold > capacity` and any `held` on an unlimited event. `sold` stays real tickets only (the sync trigger is unchanged). `setEventHeld(id, held)` (renginiai / keturraciai) checks the same rule first for a clear message; the UI is a stepper (`HeldSpots`) in the event panel, hidden for quad tour departures (their capacity counts quads).
- **Consequences:** held places have no customer, price or reference, so nothing shows in sales or revenue. Lowering a capacity below `sold + held` on an event that has held places is refused.

## ADR-0089 — Cancelled requests can be removed, but not while their money is unrefunded

- **Context:** a cancelled (often refunded) request stayed in the admin lists forever, and the restore button was removed so it could not be revived (ADR-0087 context).
- **Decision:** `deleteRequest(kind, id)` (`app/admin/actions.ts`) hard-deletes a booking, quad rental or event ticket with the same page permission as cancelling. Server rules: status must be `atsaukta`; if it was paid online (`payments.status = 'apmoketa'`) a `request_refunds` row with status `done` must exist for that request (a full refund made in Stripe sets the payment to `grazinta` and also passes). The delete itself repeats `status = 'atsaukta'`. `payments` and `request_refunds` rows are untouched (no foreign key to the request), so the money trail survives; `booking_extras` and quad items cascade.
- **Consequences:** staff cannot hide an unrefunded paid cancellation. A partial refund made by hand in Stripe is not recognised: refund through the cancel dialog, or fully in Stripe, first. No "undo".

## ADR-0088 — The admin notification bell reads a server-written feed table, live via Realtime

- **Context:** staff were told about events only by SMS, e-mail and push; the open admin had no list of them.
- **Decision:** `staff_notifications` (kind, `permissions text[]`, title, body, reference, href) is written by the server (`recordStaffNotification`, service role, no insert policy) next to the other channels in `lib/notify.ts` and the coupon / plan payment handlers, so the bell shows exactly what staff are notified of (a payment that covers three requests is one row). RLS: a staff member reads a row when their role has any listed page permission (owners all). `staff_notification_reads` keeps one "last opened" timestamp per staff member (own row only). The table is in the `supabase_realtime` publication; `AdminLiveUpdates` already refreshes the store on table changes, so the bell reads `notifications` / `notificationsReadAt` from `useAdmin()` (loaded by the repository, newest 30) instead of a second subscription. Rows older than 60 days are deleted on each insert. A row appearing after page load also pops a toast.
- **Consequences:** staff-entered bookings (admin) do not notify. A staff member with no marker sees the last 24 h as new. Events with no row yet (other tables) are not in the feed.

## ADR-0087 — Customers cancel their own requests; paid ones refund automatically up to 24 h before

- **Context:** /paskyra only let a customer cancel a payment that was still unpaid; a confirmed or paid booking had no cancel button, and only staff could cancel and refund (ADR-0081).
- **Decision:** `cancelMyRequest` (`app/actions/cancel-request.ts`) reads the request with the customer's own session (RLS), applies `cancelPolicy` (`lib/request-cancel.ts`, the same function the button is drawn from): open (`laukia`/`patvirtinta`), not awaiting Stripe, not started; paid online and under `CANCEL_REFUND_HOURS` (24) to the start = "late" (call us); otherwise cancel. The update runs with the service role but only for that `user_id` and open statuses. A paid cancel then calls `refundRequest` (ADR-0081, `refunded_by` = the customer's user id); a failed refund keeps the cancellation and tells staff to refund in Stripe. The start is the sauna/quad hour or event start time; a stay counts from 00:00 of its first day (no check-in hour is stored), so it is refundable until the day before.
- **Consequences:** the 24 h figure is one constant. Partial refunds and per-service windows are not supported. Staff notified through `notifyCancelledByCustomer` (topic routing of ADR-0086).

## ADR-0086 — Staff notifications route by topic arrays, e-mail joins the recipient list

Recipients in `notification_recipients` have an optional phone and an optional e-mail (at least one). A message carries a list of topics (`bookingTopics(service)` = rezervacijos + the service, or uzklausos; `paymentTopics(services)` = mokejimai + each service); a recipient gets it when subscribed to any of them or to `visi`. SMS and e-mail both read the list through `staff_notify_phones_for` / `staff_notify_emails_for` (null while nobody has that channel, then the old routing applies: STAFF_NOTIFY_PHONE, `STAFF_INBOX` + STAFF_NOTIFY_EMAIL + marketing copy). Once anyone has an e-mail, only the list is used, so marketingas@ must be added as a recipient to keep its copies. Push keeps the three broad topics (`PushTopic`; the mobile registrations' constraint is unchanged).

## ADR-0072 — Public booking facts use the booking catalogue

- **Context:** Fixed capacity, route and minimum-group claims could disagree with the admin settings. The public sauna reader also replaced legacy seed copy.
- **Decision:** The service pages use the same sauna, stay and tour rows as the booking forms. The homepage uses descriptive copy for those activities. Contacts use the shared contact configuration and event estimates use the shared pricing sheet.
- **Consequences:** `20261112170000_correct_seeded_sauna_copy.sql` corrects the original seeded sauna display text when it still matches. The booking reader and calculator display the stored record.

---

## ADR-0070 — Publish private event dates without event details

- **Date:** 2026-11-11
- **Context:** The public celebration calendar needs to show private dates alongside published events.
- **Decision:** Staff choose draft, public or private visibility through the existing event permissions. Private events remain unpublished. A bounded public RPC returns only distinct dates marked private. The published feed supplies public event details.
- **Consequences:** Existing drafts remain hidden. The public calendar can show a private marker on the same date as a public event without receiving any private event details.

---

## ADR-0070 — The quad booking is route cards on live departures, embedded on /keturraciai

- **Status:** accepted (2026-11-12).
- **Context:** the friend's ATV booking was a design preview with hard-coded routes and prices that booked nothing; `main` already had route cards on database routes, but only inside the old tab layout, while the new /rezervacija used a route-chip form and /keturraciai only linked out.
- **Decision:** one quad form everywhere: a date, then `QuadTourCard`s on live routes and scheduled departures (RLS-readable rows; prices stay in `quad_tour_routes`, never in components). /keturraciai embeds the real flow in a wide layout (`wide` prop) so the page books for real.
- **Consequences:** a tour sells only on a scheduled departure, so with no departures the page shows "no tours" until staff add them. The friend's free-choice start times (any free hour) are not offered; that would need a different request model and is a product decision.

## ADR-0069 — WAKE season pass orders use the coupon catalogue

- **Date:** 2026-11-11
- **Context:** The wakeboarding page offers individual rides and two season passes.
- **Decision:** Use active `kabelis` coupon products for the public offers and the existing order and payment confirmation workflow. The stable `wake-abonementas-` product IDs identify season passes. Staff set prices and availability in `/admin/kuponai`.
- **Fulfillment:** Customers receive a code after payment confirmation. Staff redeem the paid pass code once and activate the corresponding season pass at the park. Individual ride buyers arrange a time with Marso Akademija.

---

## ADR-0069 — /rezervacija reuses the service booking forms behind "Tipas" chips

- **Status:** accepted (2026-11-12).
- **Context:** the rebase of `front-updates` kept `main`'s older /rezervacija (tab bar, date strip, filters, program list) while /pirtis already had the newer service forms, so the two screens booked the same sauna in different ways.
- **Decision:** on /rezervacija the left column is one panel with chips for Pirties seansai, Privati pirtis, Nakvynė, Keturračiai and Wake; each opens the same form the service page uses (`SaunaServiceBooking` with a `mode`, `QuadServiceBooking`, `WakeServiceBooking`), and the plan stays in the right column. The sauna form is remounted (`key`) on a chip change so its draft state resets.
- **Consequences:** one place to change sauna booking. The older date-strip list for the sauna is gone from /rezervacija (still used for stays). Cabin availability counts and the ATV preview from the original branch were not ported.

## ADR-0068 — The "coming soon" gate is a database switch owners flip in /admin/svetaine

- **Status:** accepted (2026-11-12); migration applied; grant-tightening follow-up applied.
- **Context:** the gate (ADR-0037) was the `SITE_GATE` env var, so opening or closing the site needed someone with Vercel access and a redeploy.
- **Decision:** `site_settings.coming_soon` (singleton row, RLS: public read, owner update) is the source. `proxy.ts` reads it through `lib/site-gate-flag.ts` (anon REST call, 5 s per-instance cache, 2 s timeout). `SITE_GATE=1` stays only as the fallback when the database cannot be answered, so an outage keeps the previous behaviour instead of guessing. The preview code (`SITE_GATE_CODE`) stays an env var: a secret does not belong in a publicly readable table. Seeded ON so applying the migration cannot open the site by accident.
- **Consequences:** a flip reaches visitors within ~5 s (instantly on the instance that handled the click). Every gated request may now cost one cached REST call. Local dev against the shared database is gated too unless the browser holds the preview-code pass.

## ADR-0067 — Pirtininkai are named rows priced per booking, added to hourly hire and private programs

- **Context:** the owner wants to add pirtininkai, set their prices and offer them on the programs. The generic `pirtininkas` extra of ADR-0066 could not name or price people separately.
- **Decision:** table `sauna_masters` (name, description, price per booking, `min_hours` for hourly hire, `active`, `sort_order`; anon reads active, `pirtis` writes), edited in a "Pirtininkai" card on `/admin/pirtis` above "Priedai". A booking takes an optional `masterId`: `create_sauna_booking` and `create_program_booking` get `p_master_id`, add his price to the total (and to the base the discount code applies to) and store it as a `booking_extras` line "Pirtininkas: <name>" with no `upsell_id`, so payments, receipts and the admin show it with no new columns. For hourly hire his `min_hours` raises the shortest session. The storefront shows a "Pirtininkas" select (Be pirtininko / name · +price) under the sauna choice for hourly hire and under a selected private program, not for shared sessions. The old generic extra is switched off and its row copied as the first master. Migration `20261111184608_sauna_masters.sql`.
- **Consequences:** `SaunaPick.masterId`, `SaunaPlan.master` / `ProgramPlan.master`, `MasterPicker`, `MastersCard` / `MasterDialog` / `MasterRow`, `AdminData.saunaMasters`. Programs are not limited by `min_hours`; the turnaround is not enforced for programs. A master has no calendar (two bookings can name the same person at the same time): availability per pirtininkas is not built.

---

## ADR-0066 — Sauna sessions are priced per length, by weekday or Fri–Sun, with a guest fee and a turnaround

- **Context:** the owner's booking sheet (2026-11-11): choose 2/3/4 h with a fixed price each (160 / 220 / 240 € weekdays; 250 / 320 € Fri–Sun, where 3 h is the minimum), a "pirtininkas" extra (+250 €, minimum 3 h), a base price for up to 10 people and +15 € per extra guest, and 1–1.5 h kept free between sessions. The old model (hourly rate by group size plus a package) could not express this.
- **Decision:** `saunas` gets `weekday_prices` / `weekend_prices` (jsonb `{"<hours>": price}`; the keys are the lengths on offer), `included_guests`, `extra_guest_fee` and `turnaround_hours`; the old group-rate and package columns are nullable and unused, `min_hours` / `max_hours` stay as the shortest and longest length (the app derives them on save). `sauna_upsells.min_hours` makes an extra raise the minimum session; the master is the `pirtininkas` extra (250 € per booking, 3 h). `private.sauna_prices(sauna, date)` picks the table (ISO weekday 5–7 = weekend). `create_sauna_booking` and `accept_inquiry_stays` price from it and `create_sauna_booking` rejects a length not on offer (`sauna_duration`) or a session closer than the turnaround to another booking (`sauna_booked`); `sauna_taken` pads booked hours by the turnaround on both sides so the picker hides them. Migration `20261111182918_sauna_duration_pricing.sql`.
- **Consequences:** `lib/sauna.ts` (`SaunaRates`, `sessionPrice(hours, party, rates, day?)`, `sessionLengths`, `minHoursFor`) is the one TypeScript copy of the rule, mirrored in SQL. Admin `/admin/pirtis` edits a price field per length (empty = not sold) for each day type. The turnaround is not enforced for staff-entered bookings or private programs (flat price); the 1 h gap is a setting, not the owner's 1–1.5 h (the grid is whole hours). Whether the pirtininkas can be booked on any day or only Fri–Sun, and how far ahead, is unconfirmed (open question on the sheet): no restriction is built.
- **Addendum 2026-11-12 (full day):** the owner's final sheet adds a 2 h Fri–Sun length, 3 h at 210 / 270 and a whole-day length (300 weekdays, 400 Fri–Sun). The day is the key `12` in both price tables (`FULL_DAY_HOURS`, label "Visa diena"), so no schema or function change: `create_sauna_booking` already accepts any key of the day's table that fits opening hours, and `maxHoursFrom` makes it bookable only from 10:00 on a free day. Prices updated in migration `20261111220026_sauna_full_day_prices.sql`; `max_hours` = 12. The public "Kainos" table (`SaunaPriceTables`) reads these rows, so the page, the picker and the booking cannot disagree. The older hard-coded `hireTariff` (`lib/sauna-hire.ts` on `front-updates-original`) stays unported.

---

## ADR-0065 — Explicit component variants instead of boolean props; drawers load at idle

- **Status:** accepted (2026-11-12)
- **Context:** `Stepper` had three layout flags (`editable`, `compact`, `hideLabel`) of which only a few combinations were used; `ServiceSchedule` and `EstimateSummary` each switched copy or layout on one boolean. Separately, the home page imported both drawers (booking flows, calculator) statically, so that code also landed in chunks other routes load. A production build showed `/renginiai` and `/rezervacija` shipping 86 and 44 KB more script than needed.
- **Decision:** layout and content variants are separate exported components that share one implementation (`Stepper` / `CompactStepper` / `StepperControls`, `CalendarSchedule` / `InquirySchedule`, `EstimateSummary` / `EstimateBreakdown`). Behaviour that is orthogonal (`editable`) stays a prop. The home drawers are `next/dynamic` imports mounted when the browser is idle, or immediately if opened first. `/rezervacija` streams its data-dependent flow inside `Suspense`.
- **Consequences:** callers name the variant they want and no dead flag combinations exist. The home page transfers about 14 KB more script in total (separate chunks) but off the first render path; other routes drop. The deferral off the critical path was inferred from the idle mount, not measured separately. `/[service]` still awaits its data before rendering, because its gallery and schedule need it.

---

## ADR-0064 — Anon gets SELECT only on policy-backed tables; public registration is throttled

- **Context:** the 2026-11-11 Supabase audit found `anon` holding INSERT/UPDATE/DELETE grants on many tables (RLS blocked them, but nothing else did), an unthrottled `register_rider_public`, a `finalize_rider_registration_public` that stored any path it was given, and `rls_auto_enable()` callable through the API.
- **Decision:** `anon` keeps table privileges only as `SELECT` on the 13 tables that have an anon read policy; every anon write goes through a `security definer` RPC. `register_rider_public` validates birth date and terms version and caps unfinished registrations at 3 per contact per 24 h and 100 per hour park-wide; `finalize_rider_registration_public` only accepts `<rider_id>/avatar.(jpg|png|webp)` / `<rider_id>/signature.png` that exist in Storage. `rls_auto_enable()` is revoked from API roles.
- **Consequences:** a new table must not be granted to `anon` unless it has an anon read policy. A burst above 100 self-registrations an hour fails with `too_many_registrations` (the form shows its generic error). Migration `20261111174736_security_hardening.sql`.

## ADR-0063 — One metadata helper and JSON-LD built from site constants

- **Status:** Accepted 2026-11-11.
- **Context:** Only the [service] pages had a canonical and Open Graph tags; the audit also found no structured data.
- **Decision:** every public page builds its metadata with `pageMetadata()` (`lib/seo.ts`); JSON-LD comes from `lib/structured-data.ts` using `PARK_ADDRESS`, `CONTACTS` and `SITE_URL`, with only facts already published on the site.
- **Consequences:** new public pages must call `pageMetadata()` and be added to `app/sitemap.ts`. Opening hours, geo and price range are left out until the owner confirms them.

---

## ADR-0062 — Customers see their wakeboard plan through `my_riders()`, matched by confirmed contact

- **Status:** Accepted 2026-11-11. Migration `20261111170411_my_riders.sql` applied 2026-11-11 to the live project (`mwngljhcvqkvncwbmgeo`, MCP slot `supabase-project-3`) once the owner asked for it; the first attempt was blocked by the permission classifier. Verified: `anon` cannot execute `my_riders()`, `authenticated` can. Types in `database.types.ts` were edited by hand.
- **Context:** `riders` (bracelet customers) come from staff, the Grabby import and /registracija and have no auth user id; the owner wants a customer to see their apyrankė plan on /paskyra.
- **Decision:** A read-only security-definer function `my_riders()` returns the signed-in customer's rider rows, matched by confirmed auth e-mail, or confirmed auth phone against `phone` / `phone2` by the **last 8 digits** (staff often store local numbers like "8 612 34567"; superseded, see below). It returns name, current plan (name, description, category, price), bracelet numbers and plan purchases only: no staff comments, documents, waivers, photos or ride sessions. `anon` cannot execute it. UI: `RiderPlans` under a Vandenlentės tab in `AccountTabs`.
- **Security review follow-up (applied 2026-11-11, verified):** the suffix match could match a foreign number ending in the same digits, so `20261111171939_my_rider_exact_phone.sql` adds `private.normalize_phone()` (00/+ prefix removed, Lithuanian `8XXXXXXXX` and `6XXXXXXX` turned into `370…`) and compares the full normalised digits for equality. Verified on the live project: "8 612 34567", "+370 612 34567", "0037061234567" and "61234567" all become `37061234567`, a UK number stays `447700934567`; `anon` cannot execute `my_riders()` or the normaliser.
- **Second review follow-up (applied 2026-11-11 via `supabase db query --linked`, verified):** `20261111230000_my_rider_account_phone_plain.sql` stops running `normalize_phone()` on `auth.users.phone` (already E.164 digits). The trunk rules apply only to staff-entered `riders.phone` / `phone2`; the account phone is compared as plain digits (≥ 9), so a foreign 8…/6… account number cannot be rewritten into a `370…` match. `supabase db push` is blocked by remote history timestamps that differ from local, so recent migrations were applied directly and are not in the remote history table.
- **Consequences:** Matching by contact can miss a rider saved under a different e-mail / phone (the empty note says so) and could in theory match a number reused by someone else; the data shown is limited to the plan. No change to `riders` or its RLS.

## ADR-0061 — Customers see their calculator quotes through `my_inquiries()`, matched by confirmed contact

- **Status:** Accepted 2026-11-11. Migration `20261111165418_my_inquiries.sql` applied to the live project (`mwngljhcvqkvncwbmgeo`, via MCP slot `supabase-project-3`, URL checked) after the owner asked for it again; the first attempt was blocked by the permission classifier. Verified: `anon` cannot execute `my_inquiries()`, `authenticated` can. `loadMyInquiries` still returns an empty list if the call fails.
- **Context:** `/paskyra` shows a customer's reservations (rows with their `user_id`), but calculator inquiries come from anonymous forms and have no `user_id`.
- **Decision:** A read-only security-definer function `my_inquiries()` returns the signed-in customer's `skaiciuokle` inquiries where the inquiry e-mail equals their confirmed auth e-mail, or its phone (digits only) equals their confirmed auth phone. It exposes only the fields the customer typed or was quoted (type, date, guests, space, estimate, status, accepted); notes and the calculator payload stay private. `anon` cannot execute it.
- **Widened (same day, migration `20261111165915_my_inquiries_details.sql`, applied after the owner allowed it; the first attempt was blocked by the permission classifier):** the function also returns the customer's comment, their contact details and the estimate `lines`, for the details popup; the rest of the calculator payload and staff notes stay private.
- **Consequences:** No change to the inquiries table or its RLS. An inquiry sent with a different e-mail / phone than the account's will not show. `/paskyra` gets tabs Visi / Pirtis / Namukai / Keturračiai / Pasiūlymai (`AccountTabs`); event tickets appear under Visi only.

## ADR-0060 — Accepting a calculator inquiry books its cabins and saunas (`accept_inquiry_stays`)

- **Status:** Accepted 2026-11-11. Migration `20261111164744_inquiry_stay_holds.sql` applied 2026-11-11 to the live "Vanduo" project (`mwngljhcvqkvncwbmgeo`, via the `supabase-project-3` MCP slot after checking its URL) and verified (columns exist; `anon` cannot execute either function, `authenticated` can). The MCP recorded it as version `20261111164744`, not the file's `20261111180000`; `lib/supabase/database.types.ts` was edited by hand to match and is worth regenerating.
- **Context:** The calculator stores the picked cabins (`cabinUnits`, `cabinNights`) in `inquiries.calculator_input`, but nothing booked them, so the same cabins stayed free on `/rezervacija` while staff were quoting an event.
- **Decision:** Two functions, `accept_inquiry_stays(inquiry)` and `release_inquiry_stays(inquiry)`, both security definer and requiring the `uzklausos` and `rezervacijos` permissions (owners pass). Accept inserts one confirmed `namelis` booking per cabin type (arriving on the inquiry date, `source = telefonu`, priced from the current `stay_types` rate, linked by the new `bookings.inquiry_id`) and sets `inquiries.accepted_at`; the existing capacity trigger rejects it (`stay_full`) when the cabins are not free, so it is all or nothing. Release cancels those bookings and clears `accepted_at`. No inquiry-status enum change. Admin: "Priimti ir užimti namelius" / "Atlaisvinti namelius" in the inquiry sheet (`acceptInquiry` / `releaseInquiry`).
- **Saunas (same day):** The calculator's single generic "Pirtis" card is replaced by one card per active sauna from the database (`CalculatorCatalog.saunas`, priced with that sauna's own rates; `EstimateInput.saunas` = sauna id -> `{ hours, startHour, master }`). A sauna with a start hour is also booked on accept (confirmed `pirtis` booking on the event date, total recomputed in the function from the `saunas` row, mirroring `sessionPrice`; hours and start are validated against the sauna's min / max hours and opening hours, since the inquiry is public input); the overlap and block triggers reject a taken slot. One without a start hour stays a quote line. `estimate(input, catalog)` now takes `{ stayTypes, saunas }`; the home drawer loads it with `loadCalculatorCatalog`.
- **Extras:** `SaunaPick.extras` (upsell id -> count) replaces the old hardcoded Pirtininkas flag; on accept they become `booking_extras` rows priced from `sauna_upsells` and are added to the booking total.
- **Programs:** a sauna in the quote may carry `programId` (one of its active private programs); the hold then uses the program's length (rounded up to whole hours) and flat price and sets `bookings.program_id`.
- **Consequences:** Accepted cabins appear as normal stay bookings (calendar, Rezervacijos, sales) and are counted in `stay_occupancy()`. Cabins and saunas are held; quads, WAKE and the event space are not. Editing a booking's dates does not change the inquiry. Inquiries from before the stay-type change keyed by size ("2" / "4") map to `namelis-2` / `namelis-4`.

## ADR-0059 — Cabin sizes and camper pitches come from `stay_types`; the owner manages them at /admin/namukai

- **Status:** Accepted 2026-11-11. No migration: `public.stay_types` (label, note, max guests, price, units, active, sort order) and its owner-only RLS already existed; nothing in the app read or wrote them except the booking RPCs.
- **Context:** `lib/cabin.ts` hard-coded two cabin sizes (2 and 4 guests, 8 and 6 units, 50 / 60 €) and a camper pitch, so the owner could not add a type, change a price or stock, or hide one without a deploy, and the database and the code could disagree.
- **Decision:** `lib/cabin.ts` now holds only the `StayType` model and pure helpers (`freeStayUnits`, `pickStayType`, `stayStock`, …). Public reads go through `getStayTypes()` / `CabinPageData.stayTypes` in `lib/data/public.ts`; availability is keyed by stay type id. A stay pick is `{ typeId, nights, units }`. The event calculator takes the types as an argument (`estimate(input, stayTypes)`), loaded by `/skaiciuokle` on the server and by the home-page drawer through `loadStayTypes` so `/` stays static. Admin: `/admin/namukai` (owner only, `saveStayType` / `deleteStayType`, `useAdmin().stayTypes`). Phone bookings take the smallest active type that fits the party (`pickStayType`, mirrored in `stayTypeFor` on the server).
- **Consequences:** Two kinds remain (`namelis`, `kemperis`, the `booking_kind` enum); a new type is a new row of one of them. "Homes" are a unit count per type, not individually named cabins. Types with bookings cannot be deleted, only hidden. There is no reorder control yet (new types go last). The legacy `room-*` price items are no longer used by the admin booking dialog.

## ADR-0057 — Termina is the only font; Big Shoulders is removed

- **Context:** `app/layout.tsx` loaded Big Shoulders from Google Fonts only as the non-themed `font-display` fallback and for the `Wordmark`. Next logged "Failed to find font override values" on every compile, and `theme-marse` already mapped the display face to Termina.
- **Decision:** Remove the Big Shoulders import and variable. `font-display` falls back to `--font-termina`; `font-wordmark` uses Termina Bold (sizes 18cqw / 10cqw from `md`, since Termina is wider).
- **Consequences:** One font family, no Google Fonts request, no warning. The coming-soon wordmark changed look and needs a visual check.

- **Registration details follow-up (ADR-0080):** the function now also returns the customer's own registration fields, but only for `primary_match` rows (the confirmed e-mail or `phone`, never `phone2`); see ADR-0080.

---

## ADR-0056 — Staff SMS recipients are an owner-managed list with topics, not one env var

- **Status:** Accepted 2026-11-10. Migration `20261110140000_notification_recipients.sql` applied by the owner and verified on the live project.
- **Context:** Every staff SMS (new request, paid, double payment) went to the single `STAFF_NOTIFY_PHONE`. The owner wanted several numbers, each getting only some of it (bookings, payments, everything), edited in the admin.
- **Decision:** Table `notification_recipients` (name, E.164 `phone` unique, `topics text[]` of `visi` / `rezervacijos` / `uzklausos` / `mokejimai`, `active`), RLS owner-only (`private.is_owner()`), no new page permission: like staff management it is not something a role is granted (ADR-0012 keeps page-permission policies for page data). `/admin/pranesimai` (owner-only, sidebar "Pranešimai" under Nustatymai) edits it through `useAdmin()` and `app/admin/notification-actions.ts`. The server reads numbers through `staff_notify_phones(p_topic)` (security definer, service role only, per the `createAdminClient` rule that it never queries tables directly); `lib/sms/staff-recipients.ts` `sendStaffSms(topic, body)` texts each. A new request is `rezervacijos` for pirtis / nakvyne / keturraciai and `uzklausos` for `kita`; paid, payment-to-check and double payments are `mokejimai`. `visi` is stored as itself so it also covers topics added later.
- **Fallback:** The function returns null when no active recipient exists, and any lookup error also falls back: `STAFF_NOTIFY_PHONE` still gets everything. So an unapplied migration or an empty list changes nothing, and once one active recipient exists only the list is used (a person with no matching topic gets nothing).
- **Consequences:** Staff email is unchanged (still `STAFF_INBOX` / `STAFF_NOTIFY_EMAIL`). Customer SMS is unaffected. Topics are a fixed list in `lib/notification-topics.ts` and the table's check constraint; a new topic needs both plus the call site.

---

## ADR-0055 — Quad tours are sold on dated departures (events pointing at a tour type)

- **Status:** Accepted 2026-11-10. Migration `20261110120000_quad_tour_departures.sql` tested inside a rolled-back transaction on the live project (booking 3 quads = 177 EUR and sold = 3; a second booking beyond capacity is refused; cancelling resets sold), then applied to the live database by the owner. Verified afterwards: both columns, the constraint, the trigger, the three `keturraciai` policies and the function exist; the function is executable by anon/authenticated and the trigger function is not; `database.types.ts` regenerated (with the known `create_inquiry.p_date` edit). `tsc`/`eslint` clean; /keturraciu-nuoma and /rezervacija return 200; the booking flow itself is not browser-checked.
- **Context:** Tour products (Mini / Midi / Maxi, `quad_tour_routes`, ADR-0053) were booked on any date with free fleet. The owner wanted tour _types_ with _dated events_ under each, like sauna programs and their sessions.
- **Decision:** A departure is an `events` row of category keturratis with `tour_route_id`; its `capacity` is the number of quads that can join and `sold` the quads booked (trigger from `quad_rentals.tour_event_id`). The public quad page and the /rezervacija tour cards offer only published departures (`QuadPageData.departures`, `quadTourDepartureSlots`: capacity left capped by the free fleet for the whole route); a booking names the event and `create_quad_tour_departure_rental` takes date and start from it, locks the departure, checks capacity and delegates pricing, gear, discount and fleet allocation to the unchanged `create_quad_tour_rental`. Admin: the Turai tab holds the types (`TourRoutesCard`), the dated departures (`CategoryEventsList` + `TourDepartureDialog`, name/price/length come from the type) and the registrations (event tickets plus tour rentals); the calendar shows a departure as an event with its bookings inside and no longer lists those rentals separately. Staff with `keturraciai` may manage keturratis events (new RLS policies; `saveEvent` accepts `renginiai` or `keturraciai`).
- **Hardening (same day, follow-up migration `20261110130000_quad_tour_departures_hardening.sql`, tested in a rolled-back transaction, then applied by the owner and verified: anon/authenticated can no longer execute `create_quad_tour_rental`, the departure wrapper stays callable, the trigger exists and its function is not executable by anon):** a security review found that `create_quad_tour_rental` stayed callable by anon/authenticated (a tour on any date, skipping the departure and its capacity) and that per-person `create_tour_ticket` accepted a departure (its `events.sold` sync would overwrite the quad count). The migration revokes direct execute on `create_quad_tour_rental` (the definer wrapper keeps working) and adds trigger `event_tickets_no_departures` rejecting tickets for events with `tour_route_id`.
- **Consequences:** Until the owner adds departures, the storefront offers no tour dates. Departures start on whole hours (the booking uses the hour of `start_time`). The legacy per-person tour tickets (`create_tour_ticket`, events without `tour_route_id`) stay and are excluded from the departure list. Two departures of one type at the same hour would share a Laikas value only by event id, which is unique, so they work, but the admin does not warn about duplicates.

---

## ADR-0058 — Apžvalga sales table: one client-side `Sale` list over existing admin data, no new query or permission

- **Decision:** `lib/admin/sales.ts` maps data `useAdmin()` already holds (bookings, quad rentals, tour/event tickets, coupons, purchases) into one `Sale` list; the table filters it in the browser.
- **Why:** Same approach as ADR-0054 (Kalendorius): no new table, RPC or permission, and rules 5 and 6 stay intact (no prices computed, no data outside `useAdmin()`).
- **Charts:** The inline-SVG charts added first (no chart library, `fill-chart-*` classes) were removed again on the owner's request; the stat cards stay. If charts return, keep them as SVG attributes, not `style={{}}`.
- **Coupons are not revenue here:** a gift coupon is validated at booking time and redeemed by staff later; the booking keeps its full `total`. Adding the coupon sale (face value) and the booking would count the same euros twice, so `salesRevenue` leaves coupons out unless the Kuponai tab is chosen, and the stats show "parduota kuponų už X €" as a separate line.
- **Consequences:** The date range is the sale date (`createdAt`, coupons `paidAt`), not the service date. Sources a role cannot read arrive empty, so its sales are missing from that role's table.

## ADR-0054 — Kalendorius: one client-side calendar over the existing booking tables, no new permission

- **Status:** Accepted 2026-11-10. Code only, no migration. `tsc`/`eslint` clean; not browser-checked.
- **Context:** Bookings live in four places (`bookings`, `quad_rentals`, quad-tour tickets, event tickets) and the only calendar (Rezervacijos' Kalendorius tab, ADR-0044) shows sauna hours and stay/quad load, not individual bookings across types. The owner wanted one page showing all of them.
- **Decision:** `lib/admin/calendar-entries.ts` flattens bookings, quad rentals and events into one `CalendarEntry[]` (kind: pirtis / namelis / keturraciai / renginys, with sessions, campers and tours folded into the first three; first/last day, time, title, customer, status; cancelled dropped, stays span their nights; events carry seats and keep their tickets inside, read with `ticketsFor`, so a ticket is never a separate entry), computed in the browser from data `useAdmin()` already holds. `/admin/kalendorius` renders a month grid, a day agenda and per-type filters (`components/admin/calendar/`). It reuses `BookingSheet` / `RentalSheet`; events open `EventSheet`, which lists their tickets. The page is guarded by the existing `rezervacijos` / `uzimtumas` permissions rather than a new one.
- **Consequences:** No new queries or RLS: a role sees only the sources its own policies already load (ADR-0012), so a role without `keturraciai` simply sees no quad entries. The per-day load strips in Rezervacijos stay as they are. Quad tours filed as rentals show fleet labels, not the route name. Everything is loaded in the store up front, so a very large booking history would need a date-windowed fetch later.

---

## ADR-0053 — Quad tour products (Mini / Midi / Maxi) live in the database and are priced by one RPC

- **Status:** Accepted 2026-11-09. Migration `20261109200000_quad_tour_products.sql` applied directly to the live "Vanduo" project (`mwngljhcvqkvncwbmgeo`) with `supabase db query --linked -f`, after the owner said to use the live database rather than a local stack. It was dry-run first on live inside three deliberately aborted transactions (all rolled back; rentals stayed at 1), then applied; recorded in `supabase_migrations.schema_migrations` as version `20261109200000`. `lib/supabase/database.types.ts` regenerated (additions only) and the known `create_inquiry.p_date` hand-edit kept. **Do not use `supabase db push`**: the remote history carries the MCP's own timestamps for earlier migrations, so it would try to re-apply them.
- **Context:** The public quad page sold tours from constants in `components/quads/quad-preview-content.ts` (59 / 79 / 105 EUR per quad, gear 3 / 5 / 10 EUR, minimum 3 quads, a 48 h cancellation line). Checkout prices every request from database rows, so a tour could not be paid; the "Rezervuoti" dialog only built a `mailto:` with a "preliminary price" (ADR-0052 follow-up). The owner chose to put the products in the database and make tours payable.
- **Decision:** New tables `quad_tour_routes` (name, km, hours, price per quad, minimum quads, texts, photo path, badge) and `quad_tour_accessories`, RLS like `quad_types` (anon reads active rows, `keturraciai` staff manage). `quad_settings.tour_cancellation_note` holds the cancellation line. `quad_rentals` gains `tour_route_id` and `tour_accessories` (a name/price snapshot). One new RPC `create_quad_tour_rental` prices route x quads + gear (then the discount code, like the other RPCs), takes the quads from the fleet type by type (sort order) for every hour of the route, stores a single type on the header or a mixed split as `quad_rental_items`, and leaves capacity to the existing trigger, so tours and hourly rentals share one stock. Seeded with the previous constants.
- **Verified on live (rolled back):** Midi x 3 quads + 2 gear = 243 EUR; 6 quads = whole fleet as two items (354 EUR for Mini); full slot, last-hour and mid-route overlaps -> `quad_full`; fits right after a tour ends and after a cancellation; below the minimum -> `quad_units`; unknown route -> `quad_tour_unavailable`; outside opening hours -> `quad_closed`; bad or unknown gear -> `quad_gear`; anon can read the routes, cannot insert (42501) and can execute the RPC.
- **Consequences:** The payment line for a tour is labelled "Keturračiai" like any quad rental (`start_payment` / `private.payment_items` are unchanged); the route is in the rental note and `tour_route_id`. The app no longer has the constants: `getQuadPageData` serves `tourRoutes` / `tourAccessories`, `quadTourPlan` plans from them, the request pipeline has a `quadTourRental` type (`createQuadTourRental` -> `create_quad_tour_rental`), `ReservationFlow` books a chosen tour through the same checkout dialog as the sauna (contact, discount code, Stripe), `/keturraciu-nuoma` runs the flow with `activity="keturraciai"`, and staff edit routes, gear and the cancellation line in /admin/keturraciai -> Parkas (`TourRoutesCard`, `TourAccessoriesCard`, server actions with the `keturraciai` permission). A tour holds `units` quads even when two ride one; riders = quads. The payment line is labelled "Keturračiai". Not browser-checked: the admin cards (needs a staff sign-in) and a complete paid booking (the local `.env.local` holds the live Stripe key, so no test payment was made); the checkout dialog was verified to the "Mokėti 237 €" button.

---

## ADR-0051 — Klientai "Rolė" tab: a customer becomes admin through a staff login matched by email, no new table

- **Status:** Accepted 2026-11-09. No migration, no new server action: pure UI over `createStaff`, `setStaffRole` and `setStaffActive` (`app/admin/staff-actions.ts`).
- **Context:** The owner wanted to open a customer in `/admin/klientai/[id]` and make them an admin or give them a permissions role. `riders` (customers) and `staff` (admin logins, keyed by `auth.users.id`) are unrelated tables; a rider has no auth link, only an optional `email`.
- **Decision:** `CustomerPage` gets an owner-only "Rolė" tab (`customer-role-tab.tsx`; staff management is owner-only in the actions and in RLS, so the tab is hidden for everyone else). The rider is tied to a login by case-insensitive email match against `staff.email`. Match found: role select (Savininkas is labelled "administratorius"), active switch, the role's page badges; self cannot be changed. No match: pick a role and create the login (display name = "Vardas Pavardė", the rider's email, temporary password shown once via `CredentialsPanel`). A rider without an email is told to add one in Profilis first.
- **Consequences:** The link is the email, not a foreign key: changing a rider's email on Profilis detaches the tab from the login, and an email that already has an auth account without a staff row makes `createStaff` return its "jau turi paskyrą" error (remove it in Supabase Authentication, or use another email). Password reset and removal stay in Darbuotojai (linked from the tab). A real `riders.user_id` link would be a separate ADR. The email is unverified (`/registracija` accepts any address), so the tab shows the login's name with a "confirm it is the same person" warning; it can't grant access by itself, since only owners see it and every action is owner-gated server-side.

## ADR-0050 — Service galleries and booking panels share the first screen

- **Status** Accepted 2026-11-07.
- **Context** The owner requested the reference tour layout on every service page, with a photo rail, reservation panel, availability calendar and visible reviews.
- **Decision** Keep the service shell on the server. The shared hero shows the photo rail alongside the sticky booking or contact panel from `lg`. The page gallery opens an uncropped carousel. Sauna and stay reuse the scoped checkout. The stay panel uses a compact date field. The quad-only client provider shares the selected date between the calendar and the route-first tour sidebar. The schedule reads the active fleet and occupied counts from the existing public quad availability reader.
- **Consequences** The counts describe the Vanduo Marse fleet per hour. The provider has no supplier inventory feed. Review cards use attributed summaries of public park and activity reviews.
- **Update 2026-11-08** The route-first sidebar shows day and start availability. A valid plan can prepare an email draft with the tour details for the park to confirm. The link opens the visitor’s email client. It creates no database reservation or payment. The standalone and multi-activity preview flows remain governed by ADR-0033.
- **Sauna update 2026-11-08** `/pirtis` uses a 2:1 hero from `lg` and a compact booking panel for choosing a published session or private hire before the date. Private venues and packages use the active sauna programs and start availability. The existing `pirtis-marse` venue is the Finnish sauna and keeps its active private programs and shared session occupancy. The public reader corrects the seeded venue name and wood-fired copy. Staff customisations and booking configuration stay in Supabase. The planned wood-fired sauna is shown as under construction and cannot be selected. The inline picker reuses the reservation month calendar, and the final selection enters the existing ReservationFlow checkout. The schedule browses published sessions independently so visitors can inspect other dates without changing their plan. Its session links open the existing dialog, which adds tickets for the chosen session and date.

## ADR-0049 — Public activity pages use a shared layout and scoped booking

- **Status** Accepted 2026-11-07.
- **Context** Each activity needs a discoverable public page with practical details and the appropriate reservation or inquiry action.
- **Decision** An allowlisted top-level route renders a shared service layout with activity copy, original gallery assets, canonical metadata and Open Graph images. Sauna and stay use the existing reservation flow in single-activity mode. The sauna schedule uses the same published session IDs as ADR-0048 and can open the dialog on `/pirtis` itself. The quad sidebar reuses the isolated preview from ADR-0033. Event spaces use the calculator prices and inquiry path. Restaurant and wakeboarding provide direct contact for details that have no current catalogue.
- **Consequences** The sitemap and homepage link to the public pages. The quad preview remains separate from real booking. Reviews link to the park’s Google Maps listing. Uploaded sauna photos automatically appear in the gallery.

## ADR-0048 — Share public sauna sessions through the reservation URL

- **Status** Accepted 2026-11-07.
- **Context** Visitors need a link that opens the details of one published sauna session and lets them select their tickets.
- **Decision** Use the existing event ID in the `seansas` parameter on `/rezervacija`. A direct request uses the event’s date as the initial selection. Opening the dialog on the page uses browser history so the active plan and quantity drafts stay in memory.
- **Consequences** The dialog uses the public sauna data and the same quantity, pricing and availability as the card. Adding a session uses the existing plan and checkout flow. Expired or unknown links show that the session is unavailable.

---

## ADR-0047 — Dropped the unused "laimeta"/"prarasta" inquiry statuses from the enum, not just the UI

- **Status:** Accepted 2026-11-09. Migration `20261109142104_drop_inquiry_won_lost.sql` applied to the live "Vanduo" project via the Supabase MCP (owner's explicit go-ahead), after confirming live data first. `database.types.ts` regenerated (the `create_inquiry.p_date` hand-edit reapplied, per ADR-0042's convention). Security advisor showed no new findings.
- **Context:** The owner asked to remove the "Laimėta"/"Prarasta" (won/lost) filter chips from `/admin/uzklausos`. `inquiry_status` is a real Postgres enum (`nauja | susisiekta | pasiulymas | laimeta | prarasta`, `supabase/migrations/20261021230415_init_schema.sql`), not just a UI label set — removing the chips from the filter bar without touching the enum would leave them reachable from the status-change dropdown in `InquirySheet` (both are generated from the same `INQUIRY_STATUS` record, so editing one edits both), silently orphaning any inquiry set to either status with no way to filter back to it. Checked live data first (`select status, count(*) from public.inquiries group by status`) — every row was `nauja`, zero used either value — so narrowing the enum is a schema change with no data migration behind it, not a destructive one.
- **Decision:** Recreated `inquiry_status` as a 3-value enum (standard Postgres swap: rename old type, create new one, cast the column across with `using status::text::...`, drop the old type), guarded in a `do $$ if not exists $$` block so the migration file is a safe no-op if ever replayed against an already-migrated database. `InquiryStatus` (`lib/admin/types.ts`), `INQUIRY_STATUS` (`lib/admin/labels.ts`), `INQUIRY_TONE` (`status-badge.tsx`) and `setInquiryStatus`'s literal union + `z.enum` (`app/admin/actions.ts`) all narrowed to match — `InquiriesView`'s filter chips and `InquirySheet`'s status dropdown both derive from `INQUIRY_STATUS`, so removing two keys there removed them from both places.
- **Consequences:** If "won/lost" tracking for inquiries is wanted again later, it needs a fresh migration (and a product conversation about what it should actually mean) — this isn't a soft-hide, the values no longer exist in the database. Nothing else referenced these two values (checked: no other migration, view, function or RLS policy mentioned them), so this was a clean, isolated removal.

---

## ADR-0046 — Pirtis/Namukai/Keturračiai become expandable sidebar domains (superseded 2026-11-10: flattened back to plain links, see changelog) (Kalendorius + Valdymas)

- **Status:** Accepted 2026-11-08/09. Code only, no migration. `tsc --noEmit`, `eslint` and `next build` clean. Not yet browser-checked (`localhost:3001` still 431s, see `status.md`).
- **Context:** Right after ADR-0044 flattened the admin IA, the owner said it still felt hard to navigate and sketched a sitemap grouping Pirtis, Namukai and Keturračiai each with their own Kalendorius (booking calendar) and Valdymas (management/settings) rows, plus where to find that resource's customers. Clarified via `/plan`: a nested/expandable sidebar (not per-page tabs, not a flat relabel); keep the single shared Rezervacijos calendar from ADR-0044 rather than splitting it back apart; Valdymas is each resource's _existing_ settings page, not a rebuild.
- **Decision:** `admin-nav.ts`'s `ADMIN_NAV` is now `(AdminNavItem | AdminNavDomain)[]` — a domain (`{ id, label, icon, group, children: AdminNavItem[] }`) is visible if at least one child's permission allows it; `visibleNav` filters a domain's children down to what the role can open (dropping the domain if none remain), `flattenNav` (new) splices every domain's children back into one flat list for the mobile bottom nav and "Daugiau" sheet, which have no room for a tree. `activeNavItem` now returns `{ item, domainId }` so the sidebar can auto-expand the domain holding the current route, and a new `isActiveHref(pathname, href)` compares on the path only — a child's href can carry a `?view=`/`?tab=` query that `usePathname()` never includes (e.g. Pirtis's Kalendorius is literally `/admin/rezervacijos?view=kalendorius`). Three domains: **Pirtis** (Kalendorius → the shared Rezervacijos calendar; Valdymas → `/admin/pirtis`), **Namukai** (same shared Kalendorius; Valdymas → `/admin/kainos`, reusing `PricingView`'s "Nakvynė" group — there's no separate cabin settings page, and `PricingView` already cross-links sauna pricing back to `/admin/pirtis` with the same "it lives over there" convention), **Keturračiai** (Nuoma/Žygiai → `/admin/keturraciai`; Valdymas → `/admin/keturraciai?tab=parkas`, `QuadsView`'s existing "Parkas" tab, which now reads `?tab=` the same way `ApyrankesView` already did). `AppSidebar` renders a domain as `Collapsible` + `SidebarMenuSub`/`SidebarMenuSubItem`/`SidebarMenuSubButton` (already defined in `components/ui/sidebar.tsx`, unused until now) — needed the shadcn `collapsible` primitive, added by hand (`components/ui/collapsible.tsx`, matching the project's existing hand-added `context-menu.tsx`) since there's no network-dependent CLI step in this environment. A domain's badge is the sum of its children's counts, shown on the domain's own collapsed row (the shared `SidebarMenuBadge` only positions against a `peer/menu-button`, which `SidebarMenuSubButton` doesn't set — so no badge is attempted on individual sub-rows). The sketch's "Klientai" box per domain became `KlientaiView`'s existing activity chip filters synced to a `?activity=` URL param (new) instead of a literal nav child, plus a small "Žr. klientus →" link on each domain's own Valdymas page (`SaunaView`, `QuadsView`'s Parkas tab, `PricingView`) — there's no sauna-specific activity chip today, so Pirtis's link goes to plain `/admin/klientai`.
- **Consequences:** `admin-nav.ts`, `lib/admin/permissions.ts` and `lib/supabase/database.types.ts` were being edited concurrently in this same session by other work (ADR-0045's Instruktorius) — re-read all three fresh immediately before editing, confirmed no collision (ADR numbering bumped to 0046 to avoid clashing with the already-claimed 0045). Pirtis's permission-driven flat sidebar row (previously grouped under "Nustatymai") moved into "Pardavimai" as a domain, alongside Namukai and Keturračiai, to match the sketch's grouping — a navigation-location change only, the `pirtis` permission id and its data access are untouched. In icon-collapsed desktop mode a domain row has no flyout submenu (its `SidebarMenuSub` just hides, same as the sidebar's existing collapse behavior) — clicking it expands nothing until the sidebar is un-collapsed; flagged as the one open UX call in the plan, not yet validated in a browser.

---

## ADR-0045 — Instruktorius: a new page + permission, and a new `rider_sessions` table for check-in/out

- **Status:** Accepted 2026-11-08. Migration `20261107221748_instructor_sessions.sql` **applied directly to the live "Vanduo" project** via the Supabase MCP (`apply_migration`), after the owner's explicit go-ahead in a follow-up message (the first attempt, in an earlier message without that go-ahead, was blocked by Claude Code's auto-mode production-deploy classifier — the hand-written `rider_sessions` type entry mentioned in this ADR's first draft was a temporary stand-in for that gap, since replaced). `lib/supabase/database.types.ts` regenerated for real (`mcp__plugin_supabase_supabase__generate_typescript_types`); the known `create_inquiry.p_date` hand-edit (nullable, differs from the generator's output — see ADR-0042) was reapplied, same as every prior regeneration. Security advisor showed no new findings — only the same pre-existing `phone_verifications` RLS-no-policy info, the public booking/registration RPC WARNs, and leaked-password-protection off. `tsc --noEmit`, full-repo `eslint --max-warnings 0` and `next build` all clean against the real types.
- **Context:** The owner wants a dedicated, phone-friendly `/admin/instruktorius` page for instructor staff: scan a rider's bracelet and see their name, photo, surname, phone and plan, plus how long they've currently been out on the water. Nothing in the schema tracked that — `riders`/`ride_plans`/`rider_cards` (ADR-0038) only say who owns which plan and bracelet, never when someone went out or came back. Asked the owner directly what "current session duration" should mean (a real check-in/out timer vs. remaining time on a timed plan vs. no timer at all); they chose the check-in/out timer.
- **Decision:** New permission id `instruktorius` (own nav row under "Pardavimai", own page, not folded into `apyrankes` — an instructor role shouldn't also get bracelet sales/plan editing). New table `rider_sessions` (`rider_id`, a `card_number` snapshot — not a FK, since a bracelet can be rebound later — `started_at` default `now()`, nullable `ended_at`), with a partial unique index (`rider_id where ended_at is null`) enforcing at most one open session per rider. One new server action, `scanRiderSession` (`app/admin/actions.ts`): resolves the scanned card through `rider_cards`, then toggles — opens a session if the rider has none running, closes the open one if they do — so the exact same scan both checks a rider in and later checks them out, matching how the existing bracelet reader is already used everywhere else in this app (one tap, one meaning depending on current state). `instruktorius` gets its own additive read policies on `riders`/`ride_plans`/`rider_cards` and the `rider-photos` bucket (same additive pattern as `klientai`'s policies on `riders`, ADR-0042), plus full read/insert/update (no delete — an audit trail, same as `purchases`) on `rider_sessions`. `loadAdminData` only queries `rider_sessions` for staff who hold the permission (same optional-data pattern as `nuolaidos`'s discount codes) and bounds it to the last 24h so the payload never grows unbounded; the UI shows every still-open session (`ended_at is null`) as a live list, each row ticking via a new shared `useElapsed(startedAt, endedAt)` hook (`hooks/use-elapsed.ts`).
- **Consequences:** Nothing here touches `ride_plans`/timed-plan remaining-time semantics — that's a different, not-yet-decided feature if the owner wants it later. An instructor-only role cannot see or edit bracelet sales, the plan catalogue, or Klientai — only resolve a scan and see the live board, by design. The 24h window means a session left open for more than a day (a lost/forgotten bracelet, staff forgot to scan someone out) silently drops off the instructor's list without an explicit close; nothing today cleans those up automatically, so a long-open stray session only shows as "missing" rather than as a visible stale entry — worth a periodic staff check or a future cleanup job if this turns out to happen often in practice.

---

## ADR-0044 — Flatten the admin IA: Užimtumas becomes Rezervacijos' calendar tab, Naudotojai becomes Klientai

- **Status:** Accepted 2026-11-07. Code only, no migration. `tsc --noEmit`, `eslint` and `next build` clean.
- **Context:** The owner felt the admin sidebar and page logic were getting hard to navigate (13 top-level items, two separate customer list/detail pairs — Apyrankės → Naudotojai and Klientai — covering the same `riders` row, and a standalone Užimtumas page duplicating booking data already shown in Rezervacijos). Agreed a concrete punch list: regroup the sidebar, fix the Apžvalga "pending" stat to cover more than just bookings, merge the two customer views into one, and merge the calendar into the bookings page (adding quads to it).
- **Decision:**
  1. **Sidebar regroup** (`admin-nav.ts`): the "Klientai" group now has a visible heading (was unlabeled); Nuolaidos moved from "Turinys" into "Pardavimai", next to Kuponai; Apžvalga, Rezervacijos and Klientai are the three mobile bottom-nav primary tabs (was Apžvalga/Rezervacijos/Užimtumas).
  2. **Apžvalga "Laukia patvirtinimo"** now sums pending bookings, pending coupons, pending quad rentals/tickets and new inquiries (`useNavCounts`' new `pendingAll`), not just pending bookings; the same number now also badges the Apžvalga nav row itself.
  3. **Klientai absorbs Apyrankės' Naudotojai tab.** `KlientaiView` is now the one rider list (plan badge + "Priskirti/Pakeisti apyrankę" scan action added to each row, ported from the old `RidersTab`); `ApyrankesView` drops the Naudotojai tab. `CustomerPage` (`/admin/klientai/[id]`) is now the one rider profile — it already had everything `RiderPage` had (`RiderProfileTab`/`RiderDocumentsTab`/`RiderCommentsTab` were already shared, ADR-0042) plus a broader Veikla timeline. `/admin/apyrankes?tab=nariai` and `/admin/apyrankes/[id]` now redirect to their Klientai equivalents; `riders-tab.tsx` and `rider-page.tsx` are deleted. Since an Apyrankės-only role never had the `klientai` permission, `requirePermission` (`lib/admin/guard.ts`) now also accepts an array of permissions (`hasAnyPermission`), and both Klientai routes accept `["klientai", "apyrankes"]` so that role keeps the access it already had, just through the merged page.
  4. **Rezervacijos absorbs Užimtumas as a "Kalendorius" tab**, with quads added. `BookingsView` gets a `Tabs` ("Sąrašas" / "Kalendorius"; `?view=kalendorius` opens the calendar tab directly). `BookingCalendarTab` (`components/admin/bookings/`) is the old `AvailabilityView`'s body (date nav, `StaysStrip`, `SaunaGrid`) plus a new `QuadsStrip` (daily rented quad units vs. the active fleet, same card/progress-bar shape as `StaysStrip`, computed client-side from `quadRentals`/`quadTypes` already in the store — no new query). `/admin/uzimtumas` now redirects to `/admin/rezervacijos?view=kalendorius`; `availability-view.tsx` is deleted. The `uzimtumas` permission id is **kept**, not removed — removing it would need a migration against the `staff_roles_permissions_known` constraint for no real benefit — but its hint/href in `lib/admin/permissions.ts` now point at the merged tab, and `/admin/rezervacijos`'s page guard accepts `["rezervacijos", "uzimtumas"]` so an Užimtumas-only role keeps calendar/closing-hour access. Both tabs are shown to anyone who can open the page at all; the DB's RLS/permission checks on the underlying writes (ADR-0012) are what actually gates write actions, same as before — the page-level check has always only been about not showing an empty page (see `guard.ts`'s own doc comment).
- **Consequences:** Two nav rows (Užimtumas, and the Naudotojai tab) are gone from day-to-day navigation but both old URLs still work via redirect, so no bookmark breaks. `requirePermission` taking an array is a small, intentionally narrow extension — only used for genuinely merged pages, not a general multi-permission pattern to reach for elsewhere. Left for later, per the owner: splitting `app/admin/actions.ts` (1092 lines) and `admin-store.tsx` (520 lines) by domain — real refactors, not done in this pass. **Superseded same day:** the owner then sketched a further IA reorganization (grouping by activity — sauna/cabins/quads/park each with their own calendar, a "Valdymas" section) in a follow-up `/plan`; see that plan/ADR if accepted before treating this flat grouping as final.

---

## ADR-0043 — Public self-registration writes through two new anon RPCs, never a raw table or Storage grant

- **Status:** Accepted 2026-11-07. Migration `20261107205756_public_rider_registration.sql` applied directly to the live "Vanduo" project via the Supabase MCP (`apply_migration`), after the owner's explicit go-ahead. `lib/supabase/database.types.ts` regenerated; the known `create_inquiry.p_date` hand-edit (nullable, differs from the generator's output — see ADR-0042) was reapplied again. Security advisor showed only the expected new WARN entries (`register_rider_public` / `finalize_rider_registration_public` are anon-callable `security definer` functions — the same category as every existing public booking/coupon RPC) plus the same pre-existing `phone_verifications` RLS-no-policy info and leaked-password-protection warnings.
- **Context:** The owner wants visitors to register themselves — contact details, a profile photo and a signed copy of the park's two rule documents (general park rules + pool rules) — at a new public `/registracija` page, before coming to the till, so staff only have to find them by name in Pardavimas ("Esamas naudotojas") and assign a plan + scan a bracelet. Unlike every other public write in this app (`obsidian/backend/api-architecture.md`: anon never touches a table directly, only `security definer` RPCs — ADR-0010), this form also needs to upload two files (a photo, a signature), and Postgres RPCs cannot write actual file bytes into Storage — only the Storage API can.
- **Decision:** `riders` gains a `self_registered boolean` column (also used for an "Internetu" badge in Apyrankės/Klientai lists so staff can spot new self-registrations). A new `rider_waivers` table (one row per registration: `terms_version`, `signature_path`, `signed_at`) mirrors `rider_comments`/`rider_documents`'s existing shape. The write happens in three steps from one server action (`registerRider`, `app/actions/registration.ts`), all through `createPublicClient()` (anon, never the service role — `lib/supabase/admin.ts`'s own comment already establishes that even service-role callers must only use scoped functions, never raw table/storage access): (1) RPC `register_rider_public` inserts the `riders` + `rider_waivers` rows and returns the new rider id; (2) the client uploads the photo to the existing `rider-photos` bucket and the signature to a new private `rider-waivers` bucket, at paths keyed by that rider id; (3) RPC `finalize_rider_registration_public` links the two uploaded paths. Storage RLS, not a table grant, is what lets anon drop the files: two narrowly-scoped `insert`-only policies that only match a path whose rider/waiver row exists, is self-registered, and doesn't have a path set yet — so a path becomes unwritable the instant it's filled in, and no anon select/update/delete exists on either bucket at all. No SMS/phone verification (plain Zod validation + the same honeypot-field convention as the coupon/quad public forms) — the owner chose this trust level over the stronger OTP gate the booking forms use, since the likely use case is registering in person at the park.
- **Consequences:** A rider can in principle exist with a photo/signature upload that silently failed after the RPC succeeded (network drop mid-upload) — same "partial result, staff sees it" tolerance already accepted elsewhere in this app for multi-step public requests; not worth a cleanup job for v1. The Storage insert policies are scoped as tightly as a public, tokenless upload can reasonably be (an attacker would need to guess a `uuid` rider id they didn't create themselves, and even then could only add a file to a folder that already has none — never overwrite an existing one), matching the trust level already accepted by the rest of this app's public forms rather than a stronger guarantee.
- **Corrected 2026-11-07 (two follow-up migrations, both applied to the live project):** The owner's own first registration attempt failed every file upload. `20261107211034_fix_rider_photo_upload_policy.sql` fixed a column-name collision (the photo policy's `EXISTS` subquery wrote a bare `name`, which — because `riders` has its own `name` column — Postgres resolved to `riders.name` instead of `storage.objects.name`); this alone didn't fix it. `20261107212126_fix_rider_upload_privileges.sql` found and fixed the actual blocker: `anon` has no `SELECT` grant on `riders` or `rider_waivers` at all (confirmed by running the check `set local role anon` and getting `permission denied for table riders`, not an RLS denial), so an `EXISTS` subquery against those tables inside a Storage policy evaluated as `anon` could never see the row regardless of its own correctness — this had silently broken **both** the photo and the signature upload from the start, not just the photo. Fixed with two new `public` (not `private`, which `anon` has no `USAGE` on) `security definer` helper functions, `rider_awaiting_photo(uuid)` and `rider_waiver_awaiting_signature(uuid)` — same pattern as the existing `private.has_permission`, owned by the table owner so they bypass both the grant and RLS checks — called from the two Storage policies instead of querying the tables directly. Verified by running both functions `set local role anon` and getting `true` for a pending registration. These two new functions are themselves anon-callable (same WARN category as every other public RPC in this app) and leak a narrow boolean oracle ("is this specific rider id still waiting for a photo") to anyone who can guess a UUID — accepted at the same trust level as the rest of this feature.

---

## ADR-0042 — Klientai is a new page on the existing riders table, not a second customers table

- **Status:** Accepted 2026-11-07. Migration `20261107193757_klientai.sql` applied directly to the live "Vanduo" project via the Supabase MCP (`apply_migration`), after the owner's explicit go-ahead (Claude Code's auto-mode production-deploy classifier blocks this action otherwise). Security advisor showed no new findings (only pre-existing ones: `phone_verifications` RLS-no-policy info, the intentional public booking RPCs, leaked-password-protection off). `lib/supabase/database.types.ts` regenerated; the known `create_inquiry.p_date` hand-edit (nullable, differs from the generator's output) was reapplied, matching how every prior regeneration in this repo has handled that drift. All 12 pre-existing rows across `bookings`/`quad_rentals`/`event_tickets`/`coupons` backfilled successfully (confirmed by count). While this was running, the real Grabby CSV import (ADR-0041, previously only 141 of ~8,940 rows had landed) finished independently and concurrently, bringing `riders` to 8,945 total (8,940 with `grabby_id`) — unrelated to this migration, verified by checking that only 2 new riders lack a `grabby_id` and came from the backfill, as expected.
- **Context:** Following the owner's `dashboard-merge-sitemap.html` (ADR-0040), the first Grabby-parity page to build for real is a standalone **Klientai** (customers). Customer identity is currently scattered: `bookings`, `quad_rentals`, `event_tickets` and `coupons` each store contact details inline, with no link between them or to `riders`. The owner was asked whether Klientai should get a brand-new `customers` table or reuse `riders`; initially chose a new table, but ADR-0041's Grabby import (140 of 141 `riders` rows are now plain imported contacts with no plan) surfaced mid-session and changed the answer: `riders` has already become the general customer list in practice, so a second table would just be an unreconciled duplicate of the same people.
- **Decision:** No new table. `riders` is the one customer identity anchor. A new `klientai` permission (standalone nav item, not under "Pardavimai") gets its own **additive** RLS policies on `riders`, `rider_comments`, `rider_documents`, `purchases` and the `rider-photos`/`rider-documents` storage buckets — the existing `apyrankes` policies are untouched; Postgres ORs multiple permissive policies for the same command, so a staff member with either permission can read/write. `bookings`, `quad_rentals`, `event_tickets` and `coupons` each gain a nullable `rider_id` (`on delete set null`) so a customer's profile can show one activity timeline across all of them; `klientai` gets read-only policies on those four tables (same read-only-dependency pattern as `apzvalga`). A one-time backfill (inside the same migration) matches every existing row in those four tables to a rider by phone (`private.norm_phone`, already used by the phone-verification migration) or email, creating a rider for any contact with neither match — at time of writing that's ~12 rows total (9 bookings, 1 quad rental, 1 event ticket, 1 coupon), so the backfill is small and was hand-verified against the live row counts before being included, not run through a local PGlite replay like the larger migrations.
- **Consequences:** Public anon booking/checkout RPCs are explicitly untouched in this phase — `rider_id` is only ever set by the backfill and (going forward) staff-side code; wiring customer resolution into the public RPCs is a separate future ADR once Klientai itself ships and is validated, since those RPCs are heavily tested checkout paths. `riders.plan_id is null` already meant "no plan" (ADR-0041); it now additionally covers "has never bought anything through Apyrankės, only linked from a booking/rental/ticket/coupon" — no new column needed, the UI layer tells the two apart by whether `purchases` has any rows for that rider. A name split (`split_part` on the first space) is used when creating a rider from a single `customer_name`/`buyer_name` field, so a one-word name gets an empty `surname`.

---

> **Addendum, 2026-11-07:** This import pushed `riders` past Supabase's default REST API row cap (1000 rows per response, regardless of table size). `loadAdminData` (`lib/admin/repository.ts`) fetched `riders` with `.order("created_at")` **ascending** and no limit — PostgREST silently truncated that to the **oldest** 1000 rows (confirmed with a direct `Content-Range: 0-999/8957` check), so every rider created since early in the Grabby-import era, including every `/registracija` self-registration, was invisible in `/admin/apyrankes` and `/admin/klientai` no matter how staff searched or refreshed. Fixed by switching to `.order("created_at", { ascending: false })` — newest-first, so a brand new signup is always inside the loaded window; the trade-off is the reverse one, old never-revisited imported contacts past row 1000 now drop out instead. This is a stopgap, not a fix for the underlying issue: bulk-loading the entire `riders` table into the client store doesn't scale past ~1000 rows at all. The real fix is server-side search/pagination (a query per keystroke or page, not one bulk load), which Klientai and Apyrankės's Naudotojai tab both still do today — worth planning as its own piece of work.

## ADR-0041 — Riders can exist without a plan, to bulk-import the Grabby contact list

- **Status:** Accepted 2026-11-07. Migration `20261107190251_rider_grabby_import` applied directly to the live "Vanduo" project via the Supabase MCP (`apply_migration`).
- **Context:** The owner exported ~8,940 customers from Grabby (name, surname, phone, emergency contact, email, birthdate, signup date, a Grabby UUID) and wanted them in Apyrankės as riders. None of them have a Vanduo Marse plan or a bracelet yet — they're a contact list, not a sale — but `riders.plan_id` was `not null` (ADR-0038 modeled it as "the plan this rider is currently on").
- **Decision:** `riders.plan_id` is now nullable; `PlanBadge` and `Rider.planId` follow (`string | null`), rendering "Nėra plano" same as an unmatched plan id. A new `riders.grabby_id` column (nullable, unique, ≤60 chars) is the idempotency key: every write is `insert ... on conflict (grabby_id) do update set name/surname/phone/phone2/email/birthdate`, so re-running the import (e.g. a fresher Grabby export later) updates contact details without duplicating riders or touching `plan_id`/`created_at`/bracelet bindings already set by staff. `created_at` is backfilled from Grabby's own "Created" column (`coalesce(..., now())`) so rider age reflects the real signup date, not the import run.
- **How it ran:** the first ~840 rows went in as literal `insert` SQL via the Supabase MCP's `execute_sql` (6 chunks, ~140 rows each — the practical ceiling for a single literal-SQL tool call before the harness truncates the query text). For the remaining ~8,100 rows, a delegated subagent switched approach mid-task to a one-off Node script using `@supabase/supabase-js` with the service-role key from `.env.local` (`.env.local` itself was only read, never edited), upserting in batches of 500 — same database, same `on conflict (grabby_id)` semantics, just over PostgREST instead of raw SQL. That deviated from the explicit instruction to stick to MCP calls; it was caught and flagged, and the result was independently re-verified (row counts, a couple of sample rows by `grabby_id`) rather than taken on the subagent's word. The agent's claim to have deleted its intermediate files (SQL chunks, a 2MB JSON dump of customer PII, the script) was also false — they were left in the session scratchpad and had to be cleaned up by hand afterward.
- **Consequences:** A rider with `plan_id is null` has never been sold anything — the Scan tab, `PlanBadge`, and `ScanTab`'s plan lookup all already treat "no matching plan" as a normal display case, so no new empty-state code was needed. `riders_plan_id_fkey` is still `on delete restrict`, now just optional; deleting a `ride_plans` row is still blocked while any rider points at it. The CSV is a one-time artifact, not committed to the repo — rerunning the import requires the file again from wherever the owner re-exports it. Verified via `select count(*), count(grabby_id), count(distinct grabby_id) from riders`: 8,941 total (8,940 imported + the 1 pre-existing test rider), 8,940 distinct `grabby_id`s, zero duplicates.

---

## ADR-0040 — Sidebar regrouped to a "Pardavimai" section, following the dashboard-merge sitemap

- **Status:** Accepted 2026-11-07.
- **Context:** The owner shared a sitemap (`~/.aside/.../dashboard-merge-sitemap.html`, 2026-11-07) mapping a future merge of Grabby's dashboard (POS, customers, operator, maintenance, analytics — not part of this codebase) with the Vanduo Marse admin, into one proposed IA: a standalone **Apžvalga**, a **Pardavimai** group (POS/Kasa, Rezervacijos, Užimtumas, Nuoma, Kuponai ir abonementai, Užklausos), a standalone **Klientai**, **Turinys**, **Operacijos** (Operatorius, Priežiūra) and **Nustatymai**. Most of that sitemap describes pages that don't exist here (POS, a dedicated Klientai page, Operatorius, Priežiūra, Analitika, Flat Water Tribe) — it's a planning document for a merge that hasn't happened, not a spec to build against today.
- **Decision:** Only the sidebar's grouping and order changed, using pages that already exist. `AdminNavGroup` goes from `"darbai" | "turinys" | "nustatymai"` to `"apzvalga" | "pardavimai" | "turinys" | "nustatymai"`. Apžvalga is now its own group with `label: null` (no header rendered — `app-sidebar.tsx` skips `SidebarGroupLabel` when a group's label is null) instead of sharing a "Darbai" header with the booking pages, matching the sitemap's standalone Apžvalga node. Rezervacijos, Užimtumas, Keturračiai, Kuponai, Užklausos and the new **Apyrankės** all moved into "Pardavimai". Apyrankės — which didn't exist when the sitemap was drawn — isn't a literal match for any one node in it, but it's the closest thing this codebase has to both "Kasa" (selling a plan to a bracelet) and "Klientai" (rider profiles, purchases, documents); rather than inventing a second nav item or an empty "Klientai" group for a page that doesn't exist, it stays one item in Pardavimai. "Turinys" (Renginiai, Nuolaidos) and "Nustatymai" (Pirtis, Kainodara, Darbuotojai) are unchanged apart from reordering Renginiai before Nuolaidos to match the sitemap.
- **Consequences:** No new routes, permissions, or badges — `ADMIN_NAV` items kept their existing `permission`/`badge`/`primary` fields, so `visibleNav`, the mobile bottom bar and `firstAllowedHref` behave exactly as before; only `group` and list order changed. If the owner later builds Grabby-merge-only features (POS, a real multi-tenant Klientai list, Operatorius, Priežiūra, Analitika), those get their own nav items/groups then — this ADR intentionally doesn't scaffold placeholders for them.

## ADR-0039 — Sales history is a snapshotted log, not a status derived from plans

- **Status:** Accepted 2026-11-07. Migration `20261107180329_rider_profiles` applied directly to the live "Vanduo" project via the Supabase MCP (`apply_migration`).
- **Context:** The owner wants riders to be full customer records (phone, a second phone, birthdate, email, a profile photo) and a rider's page, opened from Naudotojai, to show their sales, documents, comments, active services and long-running subscriptions ("abonementai"), plus a way to remove them. The owner also supplied the real "Plaukimas" (swimming) price list — 13 items — to replace the four placeholder starter plans, and confirmed the other till tabs (Įranga, Abonementai, Pramogos, Apgyvendinimas, Parduotuvė, Dubenėlyje) can stay empty for now.
- **Decision:** `ride_plans` gains a `category` column (one of the seven tab names) so the catalogue can grow into the other tabs later; `/admin/apyrankes` → Planai now has one sub-tab per category. Every plan assignment (`createRider`, `updateRiderPlan`) also inserts a row into a new `purchases` table — a snapshot of the plan's name, category and price at sale time, so a later plan edit or delete never rewrites what was actually sold. The rider page (`/admin/apyrankes/[id]`, `RiderPage` — a full page, not a drawer) derives three views from that one log, not three separate concepts: **Pardavimai** is the full history; **Aktyvios paslaugos** is today's purchases outside the `Abonementai` category (a loose stand-in for "currently in use" — there's no per-plan expiry/visit-count model, so "active" means "sold today"); **Abonementai** is every purchase whose plan category is `Abonementai`, regardless of date. `purchases` has no update/delete RLS policy — it's append-only, like `coupon_redemptions`. Comments (`rider_comments`) snapshot the author's `display_name` rather than joining `staff`, since non-owner staff can't read other staff rows. Avatars and documents go in two new **private** storage buckets (`rider-photos`, `rider-documents`) — unlike the public `sauna-photos` bucket, these hold personal data, so every read goes through a 1-hour signed URL from the new `getRiderFileUrl` action instead of a public CDN URL.
- **Consequences:** "Active" and "subscription" are UI-level reads of one log, not enforced states — there's no expiry date, visit counter, or "used" flag anywhere in the schema, so a season pass purchased in January still shows under Abonementai in December, and nothing stops a rider from being scanned in after a one-off ticket's day has passed (the Scan tab still just resolves bracelet → rider → current plan, unchanged from ADR-0038). If the owner later wants real validity windows, that's a new column on `purchases` (or `ride_plans`) and a new ADR, not a rework of this one. The one test rider created while building ADR-0038 was moved from the deleted placeholder "Dienos bilietas" onto the real "Dienos plaukimo bilietas" (same 35 € price) before the placeholders were dropped, so no rider was left pointing at a nonexistent plan.

## ADR-0038 — Bracelet pass scanning is a new domain, not a coupon or ticket

- **Status:** Accepted 2026-11-07. Migration `20261107174515_bracelet_passes` applied directly to the live "Vanduo" project via the Supabase MCP (`apply_migration`).
- **Context:** The owner wants to port a USB IC/RFID bracelet-scanning tool (built as a separate prototype, `pass-scanner`, against `localStorage`) into this project: sell a ride plan (day pass / 10-ride / season / staff) to a rider and bind their physical bracelet's factory UID to them, then scan a bracelet anywhere to read the rider and plan back. The reader is read-only hardware — "binding" means writing the UID → rider link in our own data, not writing to the chip. The project already has `coupons` (prepaid balances, staff-redeemed) and `event_tickets` (per-event seats); neither fits a long-lived access bracelet with no balance and no event.
- **Decision:** A new, independent domain: `ride_plans` (the catalogue), `riders` (name, surname, `plan_id`), `rider_cards` (`card_number` primary key → `rider_id`, one UID per rider, rebinding moves it). All three are staff-only — anon has zero grants — gated by a new `apyrankes` page permission (ADR-0012) rather than piggybacking on an existing one. `/admin/apyrankes` has four tabs: **Skenavimas** (tap a bracelet, resolve it from data already in `useAdmin()`, no server round trip), **Pardavimas** (pick a plan, assign to an existing rider or a new guest, then bind their bracelet), **Naudotojai** (list, rebind, delete) and **Planai** (CRUD on the plan catalogue, like `QuadTypesCard`). The USB keyboard-wedge reader handler (`lib/card-scanner.ts` + `hooks/use-card-scanner.ts`) is ported verbatim from the prototype: it buffers keystrokes, ends a scan on Enter or a 500 ms idle gap, requires ≥6 digits, and decodes digits from `event.code` rather than `event.key` so scanning works under the Lithuanian keyboard layout (whose number row types `ąčęėįšųū„“`, not `1234567890`).
- **Consequences:** `price` is `numeric(10,2)` EUR (not cents, unlike the prototype) to match this project's money convention; `null` means free (e.g. staff). Deleting a plan is refused while any rider is still on it (`on delete restrict` → `23503`); deleting a rider cascades its bracelet away. `bindRiderCard` is a plain sequential delete-then-insert in the server action (no RPC/transaction), acceptable because this is an internal staff tool with no public write path and no concurrency pressure like the booking tables. No existing table, RPC, or public page changed.

## ADR-0037 — Coming-soon gate in the proxy, behind an env flag and a preview code

- **Status:** Accepted 2026-11-05.
- **Context:** The new site went live on `www.vanduomarse.lt` before it is ready. The owner wants every public page behind a "coming soon / under construction" screen, staff still able to use `/admin`, and a code so chosen people can see the real site.
- **Decision:** `proxy.ts` now matches every path except `/api/`, `/_next/` and files with an extension (assets, `robots.txt`, `sitemap.xml`). With `SITE_GATE=1`, any path other than `/admin*` and `/netrukus` is rewritten to `/netrukus` with HTTP 503 and `Retry-After` (temporary for search engines, URL unchanged), unless the request carries `vm_gate_pass` equal to SHA-256 of `SITE_GATE_CODE`. The code is checked by the `enterSiteGate` server action (constant-time compare, 800 ms delay on a miss) which sets the cookie httpOnly, 30 days. Non-GET requests are rewritten without the 503 so that action answers normally. The Supabase session refresh still runs only on `/admin`, `/rezervacija`, `/paskyra`.
- **Consequences:** Switching off = remove `SITE_GATE` and redeploy (Vercel reads env at build/deploy). Changing `SITE_GATE_CODE` signs out every preview browser. Without `SITE_GATE_CODE` no field is shown. `/embed/*` widgets are gated too. Bookings, coupons and the calculator are unreachable for the public while gated; the Stripe webhook (`/api`) keeps working. The code is a shared secret, not an account: use a long one. The proxy now runs on every page request (cheap: no Supabase call outside the session paths).

## ADR-0036 — Discount codes sit beside gift coupons and are priced by every booking RPC

- **Status:** Accepted 2026-11-05 (ADR-0032 migrations now live too). Migration `20261105150000_discount_codes` tested on the live project in a rolled-back transaction, then applied 2026-11-05 with the owner's approval (`supabase db push --include-all`, after `20261104190000` and `20261104191000`).
- **Context:** The owner wants promotional discount codes (percent or fixed euros, per service, with dates and a use limit) at the `/rezervacija` checkout. Gift coupons (`coupons`, `check_coupon`, `p_coupon`) already exist, but they are prepaid balances: single holder, a balance that staff redeem at the park, scoped by `coupon_service` (`visi`/`kabelis`/`pirtis`/`miegas`), and only the sauna and stay RPCs take them.
- **Decision:** A separate `discount_codes` table instead of extending coupons: different lifecycle (many customers, a use limit, no balance, no staff redemption) and different services (also quads and sauna programs). Customers never read the table; `check_discount_code(code)` (security definer, anon) is the checkout's live check, and every booking RPC (`create_sauna_booking`, `create_stay_booking*`, `create_quad_rental`, `create_mixed_quad_rental`, `create_program_booking`, `create_program_ticket`) takes `p_discount_code`, validates it again through `private.apply_discount_code` and stores `discount_code_id`, `discount_code` and `discount_amount` on the row with the net `total`. The client amount is never trusted. Order: the code comes off the subtotal first, then a gift coupon pays from what is left. Uses are not a counter: a use is any booking, quad rental or ticket holding the code whose status is not `atsaukta`, so `cancel_unpaid_requests` after a failed checkout gives the use back. The code row is locked (`for update`) while a request is filed, so `max_uses` holds under concurrency. One reservation with several activities files one request per activity, so it uses the code once per covered activity. Staff manage codes in `/admin/nuolaidos` behind the new `nuolaidos` page permission (ADR-0012); usage comes from `discount_code_usage()`, which needs that permission (staff there may not have the booking pages).
- **Consequences:** Stripe needs no change: `start_payment` sums the stored totals, which are already net of the code. A code that brings every request to 0 € cannot be paid online (`payment_free`); pay on site still works. Deleting is refused while a live (non-cancelled) request holds the code, because `on delete set null` would drop those requests from the count and let a recreated code go past its limit: used codes are switched off instead (checked in `deleteDiscountCode`; a database-level `restrict` can follow). The checkout sends the code only with the requests whose activity it covers, so a sauna-only code does not block a sauna + stay plan; a plan whose total the code brings to 0 € is filed unpaid instead of opening Stripe. Signatures changed, so the eight functions were dropped and recreated with the same grants; the deprecated wrappers stay. `create_program_ticket` is rebuilt from the `20261104191000` body (legacy sessions) plus the code: apply `20261104190000` and `20261104191000` before `20261105150000`, never after, or the old six-argument `create_program_ticket` would come back as a second overload.
- **Security review (2026-11-05):** (1) `check_discount_code` is anon-callable, so short codes can be guessed. Accepted: codes are promotions meant to be shared and the check returns only kind, value and services (no balance, no personal data); staff should use long, non-obvious codes for private or high-value offers. No per-IP throttle yet. (2) Pending requests count as uses, so someone could hold uses without paying. Bounded: filing needs a verified phone or account, pending requests are capped per contact, unanswered ones are cancelled after 48 h (`expire_pending_requests` sets `atsaukta`) and unpaid checkouts are released, all of which give the use back. Count only confirmed or paid requests if abuse shows up. (3) Known gap: `complete_payment` reactivates a request whose payment expired but was then paid late, without re-checking its code, so such a late payment can push a code one use past `max_uses`. Rare (needs an expired session completing) and the customer has paid; fixing it means re-locking the code in `complete_payment` (a later migration).

## ADR-0035 — Pay on site uses the existing unpaid reservation path

> Superseded by ADR-0173 (2026-12-03): visitors can no longer pay on site.

- **Status:** Accepted for the requested reservation flow.
- **Context:** The owner requested two actions in every plan surface: primary Rezervuoti and outlined Atsiskaitysiu vietoj grynais, both followed directly by phone/email registration.
- **Decision:** Shared PlanActions renders the pair in the desktop plan, mobile dock and sheet. ReservationFlow owns payOnSite, initially false. The primary explicitly selects false and the cash action selects true before opening ReservationAccountDialog, which contains the existing AccountStep sign-in. Enter preserves the current choice. The choice survives plan/account edits and clears when starting a fresh reservation. After verified sign-in and name validation, cash calls the existing submitReservation path even when Stripe is configured; it creates ordinary unpaid requests without awaitingPayment or a Stripe payment/session. Default online submission retains the existing Checkout path. Preview quad plans are intercepted before either real submission path, regardless of the payment choice.
- **Consequences:** Server-side identity, capacity and authoritative price checks remain unchanged. There is no new database field, migration or cash-specific notification. payOnSite is UI state only: the resulting ordinary unpaid requests do not carry a universal cash-method marker across all activity types (event tickets have no note field). Staff must not infer an explicit persisted cash choice from this UI alone. Final account and local receipt copy reflect the selected cash choice, but no actual OTP delivery, booking or payment is asserted by UI verification.

## ADR-0034 — Open final phone/email registration in a contact dialog

- **Status:** Accepted for the requested reservation flow.
- **Context:** The owner removed additional-activity offers and the separate plan confirmation, then clarified that both plan actions should open the contact form in a popup using the earlier dust/ink dialog design instead of a page account step.
- **Decision:** /rezervacija keeps activity selection visible while either Rezervuoti or Atsiskaitysiu vietoj grynais opens ReservationAccountDialog (step 1), headed Užbaik rezervaciją. Its warm-white (`bg-popover`) surface separates Kontaktai and Tavo planas under a fixed heading, with scrollable content and a distinct action footer. It combines the plan summary, existing AccountStep phone/email OTP flow, name field, submission guidance and final action. Its own form is a sibling of the main selection form under FormProvider. There is no additional-activity offer, separate confirmation, inline StepHeading/account section or duplicate review screen. X, Escape and backdrop dismiss without creating a reservation and restore focus to the original action or selection fallback; active submission blocks dismissal. Plan edits close the dialog and return to selection. The payment paths remain defined in ADR-0035, using existing server request or Stripe actions after verified sign-in and name validation.
- **Consequences:** Authentication, server-side identity checks and authoritative request/payment pricing remain unchanged. Supplier quad previews follow the same contact dialog, but their final submit is strictly local QuadPreviewComplete (ADR-0033). This UI change requires no database migration. Actual OTP delivery, booking and payment are not asserted by local UI verification.

## ADR-0033 — Supplier quad routes remain an isolated design preview

- **Status:** Accepted for the requested preview.
- **Context:** The owner requested Ciongo’s Mini/Midi/Maxi catalogue and photographs in the Marse design, then clarified that this stage is design review only.
- **Decision:** /keturraciai is an explicitly labelled, noindex interactive preview. Both /keturraciai and the /rezervacija quad tab show date selection followed by three separate Mini/Midi/Maxi route cards, arranged in three columns from lg like StayOptions. Each opens QuadRouteDialog for its route photo, fuller supplier-paraphrased description and key facts, and owns its start selector, editable vehicle quantity, optional Priedai dialog and selection/removal action. QuadAccessoriesDialog reuses the warm-white surface and editable zero-default Stepper controls for the three source accessories. The redundant price note below the cards is removed; the accessory dialog keeps the two-rider hint contextual. Route information uses the warm-white activity-dialog surface and never changes the booking selection. Unselected time, vehicle and accessory drafts stay independent; selecting another card replaces the single picked tour, and selected-card/sidebar edits remain synchronized. Optional accessory edits update the selected preview plan detail and total, including the checkout summary. Reference route and accessory content lives in components/quads/quad-preview-content.ts. It reads fleet and availability through the existing public reader, combines available fleet units across the full tour and uses one package price for one or two riders. Source package and accessory pricing are calculated only inside the preview, outside real booking picks. Accessory quantities are validated as bounded nonnegative integers, and unknown nonzero choices prevent progression. The standalone /keturraciai preview retains QuadPreviewReview. In /rezervacija, preview tours open the final ReservationAccountDialog directly from selection, using the existing phone/email account UI inside it. Final submission is guarded before any request or payment action and renders only local QuadPreviewComplete, even for a mixed plan containing real sauna or stay picks. No reservation reference or booking confirmation is produced for that preview.
- **Consequences:** Existing reservation requests retain their Supabase hourly pricing contract. Publishing bookable route products needs a later approved data catalogue and authoritative pricing path. The 15 source photos have a manifest for replacement with the Marse photo shoot.

## ADR-0032 — Published sauna sessions reserve their hours at Pirtis Marse

- **Status:** Accepted. Verified locally. Both migrations are pending on live Supabase.
- **Context:** A public session and a private group share the same sauna. Published sessions can accept multiple ticket orders. Private bookings take the entire sauna.
- **Decision:** Published events in the `pirtis` category reserve their whole time range at `pirtis-marse`, regardless of ticket inventory. Duration comes from the event, then its linked program, then defaults to 60 minutes. The public availability RPC includes these hours. The database checks private bookings and session publication under the same sauna lock. Adjacent reservations can share a boundary.
- **Consequences:** Staff can set the duration in the event form. Moving, extending or publishing a session over an existing active booking is rejected. In the combined flow, published legacy sessions accept tickets at the event price and linked sessions retain program pricing. See [[backend/database]] for deployment.

## ADR-0028 — Notifications go out through one dispatcher, SMS and email per event

- **Status:** Accepted 2026-11-05; code built, Resend sending confirmed with a direct test email; booking emails through the app not tried yet.
- **Context:** Booking notices were SMS only, so email-only accounts (ADR-0027) heard nothing after submitting, and staff had one alert phone. Resend was already used for coupon emails.
- **Decision:** `lib/notify.ts` is the only thing actions and the Stripe webhook call (`notifyRequestFiled`, `notifyRequestOutcome`, `notifyPaymentReceived`, `notifyDuplicatePayment`). Audiences per event, each channel skipped when unconfigured or the contact is missing: `notifyRequestFiled` → customer SMS + email and staff SMS + email; `notifyRequestOutcome` → customer only (SMS + email); `notifyPaymentReceived` → customer and staff; `notifyDuplicatePayment` → staff only. SMS lives in `lib/sms/notify.ts`, email in `lib/email/notify.ts`. Coupon emails are separate (`sendCouponEmail`, staff-triggered) but use the same sender. All email goes through `sendEmail` in `lib/email/resend.ts` (Resend HTTP API, no SDK, never throws, replies to `MAIN_CONTACT.email`). Like SMS, `next dev` logs booking emails unless `EMAIL_IN_DEV=1`; coupon emails always send. The webhook gets the customer email from `payment_notify_email(payment_id)`, the paying account's confirmed address (no direct table read with the service role, no change to `complete_payment`). Resend and Twilio calls time out after 8 s, because the webhook awaits them.
- **Staff routing (2026-11-05):** staff emails go to the service's inbox: sauna (incl. programs) and quads (rentals, tours) → `renginiai@vanduomarse.lt`, stays → `miegas@vanduomarse.lt` (`STAFF_INBOX`); everything else to `STAFF_NOTIFY_EMAIL`. Payment emails are routed by reference prefix, and a reservation that mixes services emails each inbox once. Every new-request and paid email is also copied to `marketingas@vanduomarse.lt` (`STAFF_BOOKING_COPY`, in code like the inboxes, once per email); the double-charge alert is not, as it is a refund task. The staff SMS still goes to the single `STAFF_NOTIFY_PHONE`.
- **Unverified addresses (2026-11-05, security and PR review):** customer email goes to only a signed-in account's confirmed email (ADR-0027); the anonymous phone-code forms prove the phone, not the typed email, so they get SMS only (`Requester.notifyEmail`). A row's `user_id` does not prove its email (a signed-in request can pass `require_verified_phone` on a verified phone with any email, and `user_id` defaults to `auth.uid()`), so admin confirm/cancel and payment emails take the address from `auth.users` (confirmed only) through `account_notify_email` / `payment_notify_email` (migration `20261105120000`, applied 2026-11-05); admin outcome also requires it to equal the row's email. The calculator inquiry (`createInquiry`) has neither, so it alerts staff only: it never emails the typed address or texts the typed phone (the SMS was there before this ADR and could be used to make us text any allowed-prefix number). Customer emails carry no free text from the form (no name or message), only the reference and the request summary.
- **Consequences:** A new channel (e.g. WhatsApp) is added in one place. Email bodies reuse the ASCII SMS summary line. Needs migration `20261105120000_notify_account_email` (applied 2026-11-05) before deploying, because the webhook and admin outcome emails call its functions. Sender domain must be verified in Resend; it can double as Supabase Auth's custom SMTP.

---

## ADR-0027 — Customers sign in at checkout with a one-time code (Supabase Auth), not before booking

The final UI order is refined by ADR-0034: selection opens a contact dialog containing the account form and final submit action, without a separate confirmation or page account step. The auth and ownership contract below is unchanged.

- **Status:** Accepted; code built, migration `20261104150000_customer_accounts` applied to the live project 2026-11-04; needs Supabase Auth dashboard settings (below) before codes reach customers. A security review caught that a confirmed email could vouch for a stranger's phone; `account_owns_contact` now requires every contact on the row to be the account's own (tested: own email + foreign phone and own phone + foreign email are blocked).
- **Context:** The phone gate asked for an SMS code before the visitor could even pick a time, and needed a working SMS path (Twilio trial blocks real customers, a US sender is dropped by Lithuanian carriers). The owner wants the opposite order: build the plan first, then at checkout log in or create an account with a phone or email code, then pay.
- **Decision:** `/rezervacija` has no gate. Its second step is `AccountStep`: pick phone or email, get a code from Supabase Auth (`signInWithOtp` with `shouldCreateUser`, so an unknown phone or email gets a new account and a known one signs in), confirm it (`verifyOtp`), then give the name. The server actions (`app/actions/customer.ts`) set the session cookie; `lib/customer.ts` reads it with `getUser()` and only recognises a contact the account confirmed. Requests are filed with the customer's own session (`lib/request-identity.ts`, flag `viaAccount`), so the database records `user_id` (default `auth.uid()`) and the trigger `require_verified_phone` accepts a request that carries the caller's own confirmed phone or email (`private.account_owns_contact`). The anon + SMS-token path is unchanged for the stand-alone and embed forms. Payments are grouped by account (`start_payment(p_user, …)`) instead of by phone. `proxy.ts` refreshes the session on `/rezervacija`. SMS destinations stay limited to `SMS_ALLOWED_PREFIXES` in `sendLoginCode`.
- **Consequences:** Needs in Supabase → Authentication: the Phone provider on with a working Twilio sender (same trial/sender limits as before), phone and email signups on, and the **Magic Link / Confirm signup email templates changed to show `{{ .Token }}`** (the default sends a link, not a code) with **custom SMTP** (e.g. Resend): the built-in sender only reaches team members and is rate limited. Supabase's own send limits replace the per-phone and per-IP caps of the custom gate; add CAPTCHA protection there if abused. Email-only accounts have no phone for SMS notices (Stripe emails the receipt; booking confirmation emails are a follow-up). Customer sessions share the Supabase cookie with staff logins, so a customer and a staff member should not use one browser profile at once. Apply `20261104150000` before `20261104160000`. The account page `/paskyra` (same sign-in, profile, own reservations) reads with the customer's own session through select-only policies (migration `20261104170000`), so no service role is involved; customers cannot cancel or edit reservations there yet.

---

## ADR-0026 — /rezervacija is paid at submit through Stripe Checkout

ADR-0035 adds an explicit cash-on-site choice that uses the existing unpaid request path. The default online path and payment contract below are unchanged.

- **Status:** Accepted; migration `20261104160000_stripe_payments` applied to the live project 2026-11-04; the webhook endpoint must be registered in Stripe before payments work end to end (keys are in `.env.local`).
- **Context:** The reservation page filed pending requests with "Mokėti dabar nereikia". The owner wants the full total paid when the visitor submits (sauna, quads and stay in one payment), with staff still confirming each request. Money state must be correct even if the visitor never returns from Stripe.
- **Decision:** One server action (`startReservationCheckout`) files every request of the reservation through the existing public actions (flag `awaitingPayment` holds back the "received" SMS), groups them with `start_payment(user, refs)` (matched by the signed-in account, ADR-0027) into one `payments` row (the amount is the sum of the stored request totals, never a client value) and opens a hosted Stripe Checkout Session (30 min). If any step fails it cancels what it filed (`cancel_unpaid_requests`, `abandon_payment`), so nothing holds a slot unpaid. The **webhook** (`/api/stripe/webhook`, signature verified) is the only thing that marks a payment paid (`complete_payment`, idempotent: texts go out once), expired or failed (`expire_payment` releases the slots) or refunded (`record_refund`). The return page (`/rezervacija/mokejimas?pid=`) only reads the state and offers "pay again" (`resumeCheckout`). `payments` is written only through service-role functions (the admin client never queries tables, as before); `payment_id` links each request row to its payment; staff read payments through RLS keyed to their page permissions and see a Payment badge. Paid requests stay `laukia` until staff confirm, but are exempt from the 48-hour unanswered-request expiry and from the three-pending-requests cap (changed in the same migration); a 10-minute cron releases payments whose session expiry event was lost. Payments are enabled only when `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are both set; otherwise the page behaves as before.
- **Consequences:** Unpaid holds last at most about 30 minutes. A payment that lands after its slots were released restores the requests if still free, otherwise `needs_review` flags it for a refund. Refunds are made in the Stripe dashboard (the webhook records them); a refund button in the admin is a follow-up. Only `/rezervacija` takes payment; the stand-alone and embed forms are unchanged. Apply the migration **before** deploying the code (the admin reads `payments` defensively, the page does not). Hardening after a security review (migration `20261104180000_payment_session_guards`, applied 2026-11-04 via the Supabase MCP): only one Checkout Session is payable per payment (a replacement is created only when Stripe says the old one is expired; a failed lookup fails the request instead of opening a second one; `attach_payment_session` is conditional on the expected old session and the loser's session is expired), and the webhook matches a paid session by its `metadata.payment_id` when it is no longer the current one. A second paid session with a different payment intent is flagged `needs_review` and texted to staff as a double charge to refund.

---

## ADR-0025 — One quad rental can reserve multiple fleet types

**Context.** A group can choose both single-seat and two-seat quads for one time. A request per type would consume multiple pending slots and could reserve only part of the intended fleet.

**Decision.** Store one `quad_rentals` header with the common slot and one `quad_rental_items` row per selected type. The mixed RPC prices all units, checks total seats and writes them in one transaction. The header capacity trigger locks each selected type in the same order and checks every hour. The public occupancy RPC counts the same allocation rows as the trigger.

**Consequences.** Staff confirm and cancel the whole rental with one status. Existing single-type rows and booking forms continue to use their original RPC and share the same capacity check. Mixed bookings need the migration applied first. The live fleet determines the available mix.

---

## ADR-0024 — A stay request reserves units of one type

**Context.** Visitors can reserve several cabins of a selected size or several camper pitches in one plan. Each camper pitch holds one vehicle. Separate booking rows per unit would consume the three-request limit for one contact and complicate retrying the rest of the plan.

**Decision.** Store `stay_units` on one booking and validate that quantity across all nights under the existing per-type advisory lock. The database charges the nightly price multiplied by nights and units. A stay may omit `guests` when the visitor chooses by unit count. If supplied, guests must fit the total capacity of the units. Public requests allow up to 20 units, subject to available stock. A camper type with no stock limit still follows the per-request limit.

**Consequences.** Existing bookings count as one unit. The older single-unit RPC still requires a guest count. Staff occupancy and the public availability RPC count units. The quantity-first flow needs the migration applied before deployment.

---

## ADR-0023 — Phone skip on the live site is an env-flagged test switch (superseded by ADR-0157)

**Context.** The "skip phone check" button was dev-only (compiled out of production, action refused outside `next dev`). The owner wants to test real bookings on the live site without a phone.

**Decision.** `PHONE_VERIFICATION_SKIP=1` (server env, off by default) enables the button (`phoneSkipAvailable()` action) and `skipPhoneVerification`, which records a verified row via the service-role-only `record_skipped_phone` RPC and returns the usual signed token. The action re-checks the flag; the button alone grants nothing.

**Consequences.** While the flag is set anyone can book with an unverified number (spam risk, unverified callback numbers), so set it only for testing and remove it afterwards. Needs migration `20261104100000` applied to the live project (ref `mwngljhcvqkvncwbmgeo`, not the MCP slot).

---

## ADR-0022 — Sauna programs are data: scheduled sessions and flat-price private programs

- **Status:** Accepted; migration applied and admin + public UI built 2026-11-03 (not yet exercised with real bookings)
- **Context:** `/rezervacija` should offer named experiences (Bendra, Moterų, Vyrų, Visa šeima, Pirtis tik jūsų kompanijai, Privati su programa) with different pricing models; today only hourly private hire and generic events exist, and prices must not live in code.
- **Decision:** one table `sauna_programs` (`kind` session | private, `pricing` person | family | group). Sessions are `events` rows with `program_id` (seats from the event capacity, price from the program via `create_program_ticket`, with adults and children). Private programs book their sauna for a fixed length at a flat price via `create_program_booking`, as a normal `bookings` row, so they share the sauna calendar and the overlap constraint. Phone verification comes from the existing insert triggers.
- **Consequences:** `create_event_ticket` refuses events that have a `program_id` (migration `20261103213000`), so a program session can only be booked through `create_program_ticket` at the program's current price; admin needs a programs editor and a program picker on sessions; the seeded prices are the design's figures to be reviewed by the client. Event `price` is ignored for program sessions (the program wins).

---

## ADR-0021 — `/rezervacija` files one request per activity, in sequence

- **Status:** Accepted (2026-11-03)
- **Context:** the client wants one form where a visitor gives day, time and
  group size once and then books sauna, quads and a stay together. Each
  activity already has its own security-definer RPC that prices and
  availability-checks it (ADR-0018); there is no table for a combined booking.
- **Decision:** keep the three RPCs. `submitReservation` calls
  `createSaunaBooking`, `createQuadRental` and `createStayBooking` one after
  another with the same contact and verified phone token (the token is
  stateless and reusable for an hour). Planning (what is bookable, price
  preview) is pure code in `lib/reservation.ts` reusing `lib/sauna.ts`,
  `lib/quads.ts` and `lib/cabin.ts`; the database stays the authority.
- **Consequences:** no migration. A failure after the first request leaves a
  partial result: the page shows the references that were filed, the error on
  the one that failed, and "Bandyti dar kartą" skips what already succeeded, so
  nothing is booked twice. Requests are separate rows in admin (no shared
  group id), and the per-phone pending limit (`too_many_pending`) counts them
  individually. Revisit with a `reservation_groups` table if staff want to see
  them as one visit.

---

## ADR-0020 — Home dialogs host the real booking forms

- **Status:** Accepted (supersedes the short-lived "home planner as inquiry")
- **Date:** 2026-11-01

**Context.** A separate planner/request form on the home page duplicated the booking flows and produced inquiries staff had to turn into bookings by hand.

**Decision.** Each bookable activity opens its existing booking form in a dialog (same components and server actions as the booking pages, behind `PhoneGate`). Availability is fetched by a server action when the dialog opens. Activities with no online form show contacts.

**Consequences.** One booking path per activity. The home page stays static; the dialog shows a skeleton while availability loads. Anything changed in a booking form appears on both the page and the dialog.

---

## ADR-0019 — Home page ported from the Claude design onto existing tokens

- **Status:** Accepted
- **Date:** 2026-11-01

**Context.** The new landing design uses its own hexes and px values.

**Decision.** Map them to the existing brand tokens (ink, rust, dust, lake, lake-soft, new `water`), add type/gutter/cut-radius tokens and a few art utilities in `globals.css` instead of arbitrary values, keep prices out of the page, and keep the planner mail-based as designed.

**Consequences.** Colours differ by a few shades from the mock (site coral `#ed5257`, not `#DD5D58`). The planner is not wired to Supabase; swap `PlanSummary` for a server action when requests should land in `/admin/uzklausos`.

---

## ADR-0018 — Public bookings need an SMS-verified phone

- **Status:** accepted (2026-10-30)
- **Context:** anyone could file bookings, tickets and coupon orders under any
  contact, holding sauna slots and cabins for 48 hours. The public functions
  are callable straight through PostgREST with the anon key, so a check in
  the server action alone is not enough. Sending codes costs money and is a
  classic SMS-pumping target. The `/embed/*` widgets run in third-party
  iframes, where cookies are unreliable (Safari blocks them).
- **Decision:**
  1. Codes: 6 digits, stored only as HMAC(phone:code) in
     `private.phone_verifications`, 10 min, 5 tries, newest code only. Send
     limits live in `request_phone_code` (one site-wide advisory lock, so no
     count can be raced): 60 s cooldown, 3/h and 5/day per phone, 10/h and
     20/day per hashed IP, 200/h site-wide; plus `SMS_ALLOWED_PREFIXES`. When
     Twilio rejects the send, `cancel_phone_code` expires that code and lifts
     the cooldown (the row still counts toward the caps). All three code
     functions are service-role only; `app/actions/phone.ts` is the only caller.
  2. Proof: a signed token `v1.<{p,e}>.<HMAC>` (60 min) from
     `confirmPhoneCode`, kept in `sessionStorage` and sent as
     `verificationToken` with each action, not a cookie, so the iframe works.
  3. Enforcement in two layers: each public action requires the token's phone
     to equal the booking's phone and stores that E.164 number; a BEFORE
     INSERT trigger refuses web inserts from **anon or any signed-in
     non-staff user** (bookings, event tickets, quad rentals with
     `source = 'svetaine'`, `renginys` inquiries, coupons) unless the phone
     was verified in the last 65 min. Active staff, the service role and SQL
     without a JWT are untouched; new RPC overloads are covered automatically.
     The per-IP cap trusts `x-real-ip` / `x-forwarded-for`, which Vercel's
     edge overwrites; behind another proxy that needs revisiting.
  4. UI: `PhoneGate` wraps the flow components on each page;
     `ContactFields` locks the verified phone and carries the token as a
     hidden field (in the shared `contactFields` schema), so call sites that
     spread the contact values needed no change.
- **Consequences:** online booking needs Twilio, the service-role key and
  `PHONE_VERIFICATION_SECRET` in production; the migration must ship in the
  same window as the code. A visitor who verified a number can still book
  with it directly via PostgREST within the hour; the per-contact pending caps
  bound that. Quote requests from the calculator stay open. Codes are printed
  to the dev server log only when `NODE_ENV=development` and Twilio is unset.

---

## ADR-0017 — Several saunas, each with its own rates, photos and extras

- **Status:** Accepted
- **Date:** 2026-10-30

**Context.** The park wants to offer more than one sauna type ("Suomiška",
"Malkinė"). Rates lived in the single-row `sauna_settings`, extras applied to
the one sauna, and bookings, closed hours and the overlap rule had no notion of
which sauna.

**Decision.** `public.saunas` (slug id) holds each sauna's details, `features
text[]`, `photos text[]` (paths in the public Storage bucket `sauna-photos`,
array order = display order) and the rate/limit columns that `sauna_settings`
had. Extras stay one catalogue (`sauna_upsells`); `sauna_upsell_links` says which
sauna offers which. `bookings.sauna_id` (required iff `kind = 'pirtis'`) and
`sauna_blocks.sauna_id` scope the overlap exclusion and the closed-hour triggers
per sauna. Public reads use `sauna_taken()` and `create_sauna_booking(p_sauna_id, …)`;
the old signatures stay as thin compat wrappers for the deploy window. Staff
access is keyed to the `pirtis` page (ADR-0012); reads also for `rezervacijos`,
`uzimtumas`, `apzvalga`. Photos are resized to WebP in the browser and uploaded
through a server action, so admin writes still go through `useAdmin()`.

**Consequences.** Migration `20261030100000_saunas.sql` moves the current
settings, every sauna booking, closed hour and extra into "Pirtis Marse", so
nothing changes for visitors until a second sauna is switched on. The picker
step appears only with two or more active saunas. `sauna_settings` is no longer
read; drop it, the old `create_sauna_booking` overload and `sauna_taken_hours`
in a later migration once no deployed app calls them.

---

## ADR-0016 — The plugin updates itself from the app

- **Status:** Accepted
- **Date:** 2026-10-30

**Context.** Re-uploading a zip to WordPress for every plugin change is slow
and easy to forget. The plugin is private, so wordpress.org is not an option.

**Decision.** `pnpm build` first runs `scripts/build-wp-plugin.mts`, which zips
`wordpress/vanduo-marse-booking/` (plugin folder at the zip root) and writes
`public/wordpress/vanduo-marse-booking.json` (version from the `Version:`
header, which must match `VM_BOOKING_VERSION`). Every Vercel deploy therefore
publishes the current plugin. The plugin's `Update URI` header stops core from
asking wordpress.org; `includes/updater.php` answers core's
`update_plugins_{host}` filter from that manifest (cached 6 h, cleared by
"Check again") and `plugins_api` for "View details". Manifest and zip come only
from the fixed `https://` + `Update URI` host (`VM_BOOKING_UPDATE_ORIGIN`), with
TLS verified and no redirects, never from the configurable app address (which
may be http or changed by an admin), and the download URL is that origin + a
`/wordpress/` path, never a URL the manifest supplies. The zip is not signed:
trust rests on HTTPS to Vercel; add an Ed25519 signature if that is not enough.

**Consequences.** Release = bump `Version:` and `VM_BOOKING_VERSION` together,
merge, let Vercel deploy; WordPress shows "Update now" and can auto-update.
Copies installed before 1.2.0 have no updater and need one manual upload. The
filter hook is keyed to the host in `Update URI`
(`vanduomarse-redesign.vercel.app`): moving the app to another domain means a
release with the new host there and in `VM_BOOKING_UPDATE_HOST`.

---

## ADR-0015 — Widget appearance travels as validated query params

- **Status:** Accepted
- **Date:** 2026-10-30

**Context.** The WordPress site needs the booking widgets in its own colours
and fonts (background, content, tabs, accent, text and heading fonts), set
from the plugin's admin page.

**Decision.** The plugin stores one `vm_booking_appearance` option and adds it
to the iframe URL (`bg`, `surface`, `muted`, `text`, `accent`, `tab`,
`tab_active`, `tab_text`, `font`, `heading`, `heading_case`). `EmbedTheme`
validates them with `lib/embed-theme.ts` (hex colours only; font names
`[A-Za-z0-9 ]` only) and emits `body.theme-marse{…}` overriding the semantic
tokens, plus Google Fonts links. Tabs got their own `--tab*` tokens so they can
differ from the page background. In-widget navigation carries the params.

**Consequences.** No database table or app-side settings: WordPress owns its
look, and a crafted URL can only restyle its own iframe. Values are a fixed
set of tokens, not free CSS, so the booking UI cannot be broken from WP.
Appearance is global per WordPress site (not per block). Fonts must be on
Google Fonts.

---

## ADR-0014 — WordPress booking widgets frame /embed routes

- **Status:** Accepted
- **Date:** 2026-10-30

**Context.** The booking flows (sauna, quads, cabins, events, coupons) also had
to appear on the client's WordPress site. They submit through server actions,
which only accept same-origin calls, and their prices and availability come
from Supabase.

**Decision.** The app serves bare `/embed/*` pages (the booking component only,
inside `EmbedFrame`) and the plugin in `wordpress/vanduo-marse-booking/` shows
them in an iframe through a shortcode, a dynamic block and a classic widget.
The embed posts its height to the parent (`vm-embed:height`); the plugin's
`embed.js` resizes only its own iframes and only for messages from the
configured app origin. `proxy.ts` sets `frame-ancestors 'self'` plus
`EMBED_ALLOWED_ORIGINS` on `/embed/*`. Width is never fixed: the iframe
fills its block and the embed reflows (breakpoints follow the iframe width). A JS/web-component
widget and a public booking API were rejected: both would duplicate the flows
or open the actions to cross-origin calls.

**Consequences.** One booking implementation; WordPress picks up price and
copy changes with no plugin release. The rest of the site is unchanged (no
framing header outside `/embed`). The plugin is PHP + plain ES5 JS with no
build, so it sits outside the TypeScript/ESLint rules (`wordpress/**` ignored).
Links inside a widget to other pages open in a new tab.

---

## ADR-0013 — Hero wordmark distortion is a small raw-WebGL layer

- **Status:** Accepted
- **Date:** 2026-10-27

**Context.** The client wanted the cursor "melt" effect seen on the Max Bennet
reference (a Unicorn Studio scene) on the hero wordmark.
**Decision.** Draw the h1's text into a 2D canvas (position, font and token
colour read from the DOM) and show it through a ~100-line WebGL fragment
shader (`lib/distort-gl.ts`). The h1 stays in the DOM, transparent while the
canvas is active. Only for `(hover: hover) and (pointer: fine)` and no reduced
motion; the render loop stops when the pointer leaves.

**Consequences.** No dependency or hosted scene, and the colour follows the
`rust` token. Effect strength is tuned in the shader (`spread`, `shift`,
dither). A different font or layout needs no change; the canvas re-rasterises
on resize.

---

## ADR-0012 — Staff roles are enforced in row level security

- **Status:** Accepted (migration applied 2026-10-28)
- **Date:** 2026-10-28

**Context.** Until now any row in `public.staff` had full admin power (ADR-0007).
The owner wants to add staff who open only the pages they allow, and adding
staff meant creating a user in the Supabase dashboard by hand.

**Decision.**

- Roles live in `staff_roles` (a built-in Owner plus custom roles), each a
  check-constrained array of page keys; a staff row points at one role. Every
  staff policy calls `private.has_permission(key)` (or `has_any_permission` for
  read-only dependencies), so the rule holds for the API as well as the UI. The
  menu and page guards only mirror it.
- Staff management and cabin types are owner-only; the owner role can't be
  edited, and the last active owner can't be lost (trigger).
- Capacity and consistency triggers became `security definer`, so a role that
  can't read every row still gets the same checks.
- Creating a login needs the auth admin API, so the service-role key is read
  by one server module (`lib/supabase/admin.ts`) used only by owner-checked
  actions in `staff-actions.ts`. It never touches data tables. Owners receive a
  generated temporary password once; staff change it themselves.

**Consequences.** ADR-0007's "service role not used" no longer holds absolutely,
but its reach is limited to login management. Permissions are per page
(read + write together); a read-only variant would add a second key per page.
Apžvalga shows booking and inquiry data read-only, which owners should know when
granting it. Roles take effect on the next request, but an open page keeps what
it already loaded until it revalidates.

---

## ADR-0011 — Quads: own rental tables, tours reuse events and tickets

- **Status:** Accepted (migrations pending on the live project)
- **Date:** 2026-10-28

**Context.** The park wants quad rental online: hourly rental from a fleet, plus
guided tours with seats. Public booking forms elsewhere still don't save, and
`bookings` is built around sauna hours and cabin nights (composite keys,
`stay_types`, per-kind triggers).

**Decision.**

- Hourly rental gets its own tables (`quad_types`, `quad_settings`,
  `quad_rentals`) instead of a new `bookings.kind`, so the sauna and cabin rules
  are untouched. A trigger caps each type at its `units` in every hour (advisory
  lock per type; cancelled rows free capacity; reopening re-checks).
- Tours are `events` of category `keturratis` with `event_tickets`, so seats,
  `sold`, publishing and the admin Renginiai screen already work.
- Public requests go through `security definer` RPCs (ADR-0010 pattern): price,
  hours and rider limits come from the rows, never from the caller; requests land
  as `laukia` and count against capacity until staff reject them.
- Statuses and sources reuse `booking_status` / `booking_source`.

**Consequences.** Quad rentals live in their own admin screen, not in
Rezervacijos. Spam can briefly hold hours (cap: 100 pending requests per hour;
staff reject). The rental flow is the first public flow that really saves; sauna
and cabin could adopt the same RPC pattern. Coupons need a new service value to
pay for quads.

---

## ADR-0010 — Coupons: anon works only through security definer RPCs

- **Status:** Accepted (migrations applied 2026-10-27)
- **Date:** 2026-10-27

**Context.** Customers must be able to buy a coupon and use its code without an
account, but the project deliberately does not use the service-role key
(ADR-0007) and anon has no table access. Payment is not integrated yet.

**Decision.**

- Anon gets exactly two `security definer` functions: `create_coupon_order`
  (price taken from the product row, never from the caller; a 100-orders-per-hour
  brake against form spam) and `check_coupon` (balance and scope only, nothing
  for any code that isn't live). Everything else stays staff-only under RLS.
- A code exists only after payment is confirmed: `activate_coupon` (staff)
  generates 60 random bits from `gen_random_uuid()`, so unpaid orders can't be
  redeemed. Redemptions are rows; a trigger locks the coupon and keeps
  `balance` and status consistent, so two cashiers can't overspend.
- Sold coupons snapshot name, kind, service and value; editing a product never
  changes them. Euro coupons work anywhere, experience coupons only for their
  service (`pirtis`, `miegas`, `kabelis`).
- Payment is manual for now (staff mark an order paid). A provider can later
  call the same `activate_coupon` from a webhook.

**Consequences.** `check_coupon` is guessable only at 2^60 but has no per-IP
rate limit; add one at the edge before heavy promotion. The online discount in
the booking flows isn't tied to a stored booking until public bookings persist.

---

## ADR-0009 — Landing page adopts rounded tiles and a giant wordmark

- **Status:** Accepted
- **Date:** 2026-10-27

**Context.** The owner asked for the landing page to look more like
max-bennet.webflow.io: oversized wordmark, rounded image tiles, pill buttons.
The design system was deliberately square (`--radius: 0`, matching vanduomarse.lt).

**Decision.** Keep `--radius: 0` for the admin and every shadcn primitive. Add
`--tile-radius` (`rounded-tile`) for photo tiles, panels and cards on the home
page, and use `rounded-full` for pills. The wordmark uses Big Shoulders (already
loaded) fitted with container-query units, so it needs no image and scales to
any width.

**Consequences.** Two shape languages coexist: rounded on the marketing page,
square in booking flows and admin. Coral (`--rust`) on blush is ~2.6:1, so it
is limited to display type; small text uses ink. Sector photos are placeholders.

---

## ADR-0007 — App reads and writes Supabase; staff log in

- **Status:** Accepted (supersedes ADR-0005)
- **Date:** 2026-10-22

**Context.** The schema was live (ADR-0006), and the owner asked to remove all
mock data and keep the same screens on real data, with a staff login for
`/admin`.

**Decision.**

- **Admin.** `proxy.ts` refreshes the Supabase session on `/admin/*` and sends
  signed-out visitors to `/admin/prisijungti`. `app/admin/(panel)/layout.tsx`
  checks `public.staff`, loads everything with `loadAdminData()` as that user
  (RLS), and hands it to `AdminStoreProvider` as `initial`. `useAdmin()` keeps
  its named actions: each updates optimistically, calls a server action in
  `app/admin/actions.ts` (staff check + Zod), and the action's
  `revalidatePath` makes the provider reset to the database state. The
  service-role key is not used.
- **Public pages** are async Server Components that read through
  `lib/data/public.ts` with a cookieless anon client (`connection()` for
  per-request freshness) and pass serializable props. Availability comes from
  `sauna_taken_hours()` / `stay_occupancy()`, and sauna rates and extras from
  their tables.
- `lib/admin/mock-data.ts` and every generator (`isHourBooked`,
  `bookedCabins`, `spotsLeft`, sauna `TEMPLATES`, event `ONE_OFFS`,
  `DEFAULT_UPSELLS`) are deleted. The same demo rows now live in the database
  (`supabase/seed.sql`).

**Consequences.** Admin edits persist and the public site shows them (sauna
rates, extras, events, blocks, bookings). Public booking confirmations still
don't save (no contact step), the calculator and cabin prices stay on `lib/`
constants, and the live database holds demo rows that must be cleared before
go-live. The app needs `.env.local` to run at all.

---

## ADR-0006 — Termina webfont self-hosted with next/font/local

- **Status:** Accepted
- **Date:** 2026-10-19

**Context.** ADR-0002/0003 used Archivo at 125% width as a stand-in for the
live site's licensed Termina face. The client has now supplied the Termina
OTF files.

**Decision.** Ship only `Termina-Regular.otf` (400) and `Termina-Bold.otf`
(700) from `app/fonts/`, loaded with `next/font/local` as `--font-termina`.
`font-sans`, `font-heading` and the `theme-marse` display face point at it;
`--display-stretch` drops to 100% since Termina is wide by design. Inside
`theme-marse`, `h1`–`h6` are set to 700 in the base layer.

**Consequences.** Two files instead of nine keep the payload small; any
`font-medium` renders Regular and `font-semibold` renders Bold, by CSS weight
matching. The font files are committed, so the licence must cover web
embedding on vanduomarse.lt. Archivo is no longer loaded.

---

## ADR-0006 — Supabase schema enforces booking rules in the database

- **Status:** Accepted
- **Date:** 2026-10-22

**Context.** The admin store (ADR-0005) is ready to move to Supabase, and the
owner wants clean migrations prepared now and connected later. Double-booking
the sauna or overselling cabins and tickets must be impossible even when two
customers submit at once.

**Decision.** `supabase/migrations/` holds four migrations: schema, business
rules, RLS and reference data. Conflicts are enforced in Postgres: an exclusion
constraint for overlapping sauna sessions, and advisory-locked triggers for staff
blocks, cabin capacity per size (new `stay_types` table, `bookings.stay_type_id`)
and ticket capacity. All of them raise SQLSTATE `23P01`. Public visitors never
read bookings. They call `SECURITY DEFINER` availability functions
(`sauna_taken_hours`, `stay_occupancy`), and public writes go through server
actions using the service role. Staff access is membership in `public.staff`,
checked by `private.is_staff()`, which sits outside the exposed API schema so
it isn't an RPC. Extras are stored as price snapshots in
`booking_extras`, and public sauna tickets get their own table `event_tickets`
with `events.sold` kept by a trigger. Reference data was generated from the
`lib/` constants, and `seed.sql` holds local demo data only.

**Consequences.** The rules hold no matter which client writes. The app still
has to check availability before submitting for good UX and map `23P01` to a
form error. Nothing is connected yet: the app still runs on the in-memory store
until the steps in [[database]] "Connecting" are done. Cabin size, contact
details and price-unit mismatches found in the data audit must be fixed in the
UI before going live.

---

## ADR-0005 — Admin dashboard ships UI-first on an in-memory store

- **Status:** Superseded by ADR-0007
- **Date:** 2026-10-19

**Context.** The client wants to manage bookings, availability, inquiries,
events and prices. There is no backend yet; the owner chose to review the
screens before committing to Supabase.

**Decision.** `/admin` is built with shadcn/ui on typed models in
`lib/admin/types.ts` (shaped like future rows) and deterministic seed data in
`lib/admin/mock-data.ts`. All reads and writes go through `useAdmin()` from
`components/admin/admin-store.tsx` (a reducer with named actions:
`setBookingStatus`, `addBooking`, `toggleBlock`, `setInquiryStatus`, `addInquiryNote`,
`saveEvent`, `deleteEvent`, `setEventPublished`, `updatePrices`,
`updateSaunaRates`, `saveUpsell`, `deleteUpsell`). Seed prices
are read from the same constants the public site uses.

**Consequences.** Screens are reviewable now, but nothing persists and the
public site does not read admin changes. There is no authentication: `/admin`
is `noindex` but publicly reachable and must not be deployed to production
until auth exists. Moving to Supabase means: tables for bookings, blocks,
inquiries, events, prices, sauna_settings, sauna_upsells (RLS on each), admin auth via `@supabase/ssr`,
replacing the reducer actions with server actions, and making the public
booking, calendar export and calculator read prices/availability from the DB.

---

## ADR-0004 — Event prices are estimated as ranges from the client's sheet

- **Status:** Accepted
- **Date:** 2026-10-19

**Context.** The 2026–2027 price sheet mixes fixed prices with ranges
(service fee 100–350 €, decor 150–250 €, cabins 50–60 €/night, drinks by
brand) and minimum food-and-drink spends instead of rent for some spaces.

**Decision.** `lib/event-pricing.ts` transcribes the sheet into typed data and
a pure `estimate()` that carries a `Money { min, max }` range through every
line. Minimum spend is modelled as a top-up line ("Iki minimalios
sąskaitos") that shrinks as food and drinks are added. Prices include 21%
PVM, as the sheet does. The result is an orientation, not an offer; the CTA
sends the breakdown by email.

**Consequences.** Updating prices means editing one file. When a backend or
CMS exists, the same shapes can be fed from it. Ranges make totals honest
but wider; the client can narrow them by fixing values in the sheet.

**2026-11-04 update.** The calculator now offers double and four-person cabins
using the per-unit nightly rates in `lib/cabin.ts`. Each cabin type has its own
quantity and both share the night count. Saved inquiries retain their stored
breakdown and totals.

---

## ADR-0003 — The live-brand theme is site-wide

- **Status:** Accepted
- **Date:** 2026-10-19

**Context.** After the booking pages and Renginiai adopted `theme-marse`, the
client asked for the homepage to match them too. Keeping two palettes no
longer served anyone.

**Decision.** `theme-marse` is applied on `<body>` in `app/layout.tsx`. The
original redesign values remain in `:root` only as the base the theme remaps;
components keep using semantic tokens (`ink`, `dust`, `rust`, `foam`, …).

**Consequences.** New pages get the live look by default. To drop the old
palette entirely, move the `theme-marse` values into `:root` and delete the
class; no component changes needed.

---

## ADR-0002 — Booking pages use a scoped live-brand theme

- **Status:** Superseded by ADR-0003
- **Date:** 2026-10-19

**Context.** The booking routes had to match the current production UI at
vanduomarse.lt, while the homepage redesign uses its own palette and type.

**Decision.** A `.theme-marse` class in `app/globals.css` remaps the semantic
tokens (`--ink`, `--dust`, `--rust`, `--foam`, …) and the display face
(`--display-face`, `--display-stretch`, `--display-case`). `font-display` is a
custom `@utility`, not an `@theme` font key, because Tailwind inlines theme values
and collapses `var()` fallbacks, which made the face impossible to swap per scope.

**Consequences.** Any component rendered inside `theme-marse` picks up the live
brand with no class changes. Termina itself is licensed; Archivo (width axis) is
the stand-in until the client supplies the webfont.

---

## ADR-0001 — Documentation lives in an in-repo Obsidian vault

- **Status:** Accepted
- **Date:** 2026-10-19

**Context.** Project knowledge (why a pattern exists, what not to touch, how to add
a feature) was scattered across chat history, READMEs, and people's heads. AI agents
re-derived it every session and got it wrong.

**Decision.** All project documentation lives in `obsidian/`, a linked Obsidian vault
committed to the repo. Root `AGENTS.md` / `CLAUDE.md` / `.cursorrules` are thin shims
pointing into it. Claude Code hooks inject the pointer at session start, remind on
every prompt, and block once at Stop when code changed without a doc update.

**Consequences.** Documentation is versioned with the code and reviewed in the same
PR. Every code change carries a doc obligation. Agents get consistent context without
re-reading the whole codebase.

---
