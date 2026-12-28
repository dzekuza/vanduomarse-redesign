---
tags: [frontend, stable]
updated: 2026-12-18
---

# Routing

App Router conventions for this project.

## The rule

`app/**/page.tsx` stays small: `metadata` plus composition of feature
components. Interactive parts are client components imported by the page; the
page itself stays a Server Component. Shared page chrome is a component
(`BookingPage` = header + content + footer). Admin pages render one view each
(`<BookingsView />`, `<SaunaView />`, …) inside `app/admin/layout.tsx`.

```tsx
// app/renginiai/page.tsx
export const metadata: Metadata = { title: "Renginiai Marse", description: "…" };
export default function RenginiaiPage() {
  return <BookingPage><EventsBoard /></BookingPage>;
}
```

Every new route: add a row below, set `title` and `description` ([[seo-metadata]]).

## Route map

| Route | View | Status |
|-------|------|--------|
| `/` | `app/page.tsx`: `LandingProvider` + `components/landing/` sections (hero, ticker, activities, night, all-in, gallery, FAQ, place, footer). Activity cards link to their service pages. The all-in section can open the `CalculatorDrawer`; static page | stable |
| `/netrukus` | Coming-soon gate page (`ComingSoon`, `GateCodeForm`). While `site_settings.coming_soon` is on (owners switch it at `/admin/svetaine`, ADR-0068) the proxy rewrites every public path here with a 503 (URL unchanged); `/admin`, `/api`, static files stay open; a browser with the preview-code cookie passes. With the gate off it redirects to `/`. Not indexed. ADR-0037. | stable |
| `/kuponai` | `BookingPage` + `.theme-reservation` + `BookingHeader` + `CouponShop` (steps, picker, sticky order form, confirmation). The intro describes one-time use of paper coupons and suggests several smaller denominations for larger gifts. Products come from `getCouponProducts()` and orders wait for staff to confirm payment. | stable |
| `/registracija` | `BookingPage` + `.theme-reservation` + `BookingHeader` + `RegistrationFlow` (`components/registration/`): 3 steps (contacts, a required camera/file photo, both rule documents + a canvas signature pad), then `registerRider` (`app/actions/registration.ts`). Public self-registration ahead of a till visit (ADR-0043); no phone verification, a honeypot field like the other public forms. With `?abonementas=<id>` (and `/registracija/wake/black-friday`) it is instead the plan purchase page: pay first with a name and e-mail, register later (ADR-0109) | new |
| `/kuponai/apmoketa` | Where Stripe returns a coupon buyer (`?sid=` Checkout Session id): `CouponPaymentStatus` shows paid (code emailed), still checking (`PaymentPoller`) or cancelled. Reads only; the webhook issues the code. Not indexed. ADR-0075. | stable |
| `/paskyra` | Nav label and title "Mano rezervacijos". `BookingPage` + `BookingHeader` + `AccountLogin` (signed out) or `RequestList` (left, two columns) + `ProfileCard` (right) when signed in. Code sign-in, own reservations with status and payment, name, sign out. Not indexed. ADR-0027. | stable |
| `/rezervacija/mokejimas` | Return page of the Stripe Checkout (`PaymentStatus`): paid, being checked, cancelled (the slots are freed at once, ADR-0077; "pay again" only if that release failed), expired or refunded. Not indexed. ADR-0026. | stable |
| `/keturraciai` | Noindex quad tour showcase with a link to the live booking panel at `/keturraciu-nuoma#rezervuoti`. | stable |
| `/rezervacija` | `BookingPage` and streamed `ReservationFlow`. One booking per visit (ADR-0147). It opens with nothing chosen ("Tipas": Pirties seansai, Privati pirtis, Nakvynė, CIONGO keturračiai, Wake) unless `?veikla=` / `?tipas=` / `?seansas=` name one; picking another type starts fresh. The sauna and cabins end in the checkout dialog (online card payment only, ADR-0173). The CIONGO tab is the same package inquiry as `/keturraciu-nuoma`, and Wake is the same coupon order as `/vandenlentes`. The summary sits on the right (below the form on phones, no dock). | stable |
| `/rezervacija/sirvoy-kalendorius` | Unlinked, noindex preview, second variant: a full-width photo grid and check-in / check-out fields in the panel (`SirvoyCalendarPanel`), "Rezervuoti dabar" opens Sirvoy's engine in a full-screen dialog. White page and header (`ServicePage white`). Bookings there are real. | preview |
| `/rezervacija/sirvoy` | Unlinked, noindex preview: `ServicePage` for `nakvyne` with Sirvoy's booking engine (`SirvoyWidget`) in the panel, no availability section. Bookings there are real; the live flow stays on `/rezervacija`. | preview |
| `/renginiai` | `BookingPage` + `EventsBoard`; data from `getParkEvents()`. Sauna ticket links open the selected session on `/pirtis`. Every other event, quad tours included, registers in place ("Registruotis"); quad tours no longer link to `/rezervacija?veikla=keturraciai` (ADR-0147). | stable |
| `/pirtis`, `/nakvyne`, `/keturraciu-nuoma`, `/restoranas`, `/vandenlentes`, `/sventes`, `/vestuves`, `/imoniu-renginiai`, `/gimtadieniai` | Allowlisted `ServicePage` with gallery, details, pricing, schedule, FAQ and a booking or contact sidebar. `/pirtis` uses admin-managed durations and attendants. `/nakvyne` opens the calendar after the guest chooses a stay type and shows availability for that type before checkout. `/keturraciu-nuoma` books scheduled tour departures. `/vandenlentes` orders rides and season passes through the coupon catalogue. `/sventes` shows the sidebar calculator and 60-day celebration calendar, with generic markers for private dates. `/vestuves`, `/gimtadieniai` and `/imoniu-renginiai` show the same calculator in their own panel, opened on their event type (no link out to `/sventes`, ADR-0147). On /sventes a free calendar day becomes the calculator's date (and scrolls to it); every "Skaičiuoti šventės kainą" button on the site leads to `/sventes#rezervuoti`. Celebration pages link to the CIONGO packages ("Su keturračiais: CIONGO paketai") unless the quads page is switched off. The header "Rezervuok" always leads to `/rezervacija` (on /rezervacija itself it brings the booking card into view). | stable |
| `/skaiciuokle` | "Šventės skaičiuoklė" (nav label and H1), the general celebration calculator like /rezervacija is for bookings; the celebration pages carry the same calculator in their own panel. Standalone price calculator (`CalculatorPage`), laid out like `/rezervacija`: the tab bar under the title and the choices in a card below it on the left (`CalculatorGroups`, all groups open), a sticky `BookingPanel` on the right (photo, live price, estimate, inquiry form, help contacts), a fixed total bar on phones. Reads `getCalculatorCatalog()`, `connection()` for the date. The redirect to `/sventes` is gone; `/sventes` keeps its own `CelebrationCalculator` in the `#rezervuoti` panel. In the sitemap. |
| `/bendruomenes-ispudziai` | `BookingPage` + `CommunityWall`: full-width photo walls of 120 x 64 cells; members post a photo and pick its size and spot (ADR-0205). Static, revalidated every 5 min and on every change; `noindex` and out of the sitemap while empty | stable |
| `/admin/bendruomene` | `CommunityView`: approve or remove community wall photos. `klientai` permission | stable |
| `/embed/pirtis`, `/embed/keturraciai`, `/embed/miegas`, `/embed/renginiai`, `/embed/kuponai` | `app/embed/layout.tsx` (`EmbedFrame`, noindex) + the bare booking component of the matching page (same data reads, same `?skirtukas=`); no header, footer, hero or sticker dock. Framed by the WordPress plugin; only `EMBED_ALLOWED_ORIGINS` may frame them (ADR-0014) | stable |
| `/admin` (+ `/rezervacijos`, `/uzklausos`, `/keturraciai`, `/kuponai`, `/nuolaidos`, `/renginiai`, `/pirtis`, `/kainos`, `/apyrankes`, `/klientai`, `/klientai/[id]`, `/instruktorius`) | `app/admin/layout.tsx` (noindex metadata) → `app/admin/(panel)/layout.tsx` (staff check, `loadAdminData`, sidebar shell, `AdminStoreProvider`) + one view per page. Pirtis/Namukai/Keturračiai are expandable sidebar **domains**, not single routes — each expands to a Kalendorius and a Valdymas child page (`admin-nav.ts`'s `ADMIN_NAV_DOMAIN`, ADR-0046) | Supabase, staff login (ADR-0007); each page checks its role permission (`requirePermission`, ADR-0012, now also accepts an array of permissions for merged pages) and bounces to the first page the role allows |
| `/admin/keturraciai?tab=parkas` | `QuadsView`'s "Inventorius" tab (`QuadTypesCard` + `QuadSettingsCard`) — the sidebar's Keturračiai → Valdymas destination (ADR-0046) | `keturraciai` permission |
| `/admin/rezervacijos` | `BookingsView`: "Sąrašas" (table, filters, CSV export) and "Kalendorius" tabs (`BookingCalendarTab` — sauna week grid, nightly cabin/camper strip, now also a quad fleet-load strip, `QuadsStrip`). `?view=kalendorius` opens the Kalendorius tab directly. Replaces the old standalone `/admin/uzimtumas` page, which now 307-redirects here (ADR-0044) | `rezervacijos` or `uzimtumas` permission |
| `/admin/uzimtumas` | Redirect only, to `/admin/rezervacijos?view=kalendorius` (ADR-0044) | `uzimtumas` permission |
| `/admin/apyrankes/[id]` | Redirect only, to `/admin/klientai/[id]` — the Naudotojai tab and its rider profile merged into Klientai (ADR-0044) | `apyrankes` permission |
| `/admin/klientai` | `KlientaiView`: tabs in `?skiltis=` (Visi, Pirtis, Nameliai, Wake, Keturračiai; owners also Omnisend), each rider tab with its count, search, 25/page, plan badge and bracelet assign/rebind per row. Omnisend (`OmnisendPanel`, ADR-0215): every contact 100 per page with search by full e-mail, or the website-form subscribers (`?rodyti=svetaine`); both loaded by owner-only server actions. Riders are read in pages, so the tabs cover everyone | `klientai` or `apyrankes` permission; Omnisend tab owner only | built; checked with made-up rows, not signed in |
| `/admin/prenumeratoriai` | Redirect only, to `/admin/klientai?skiltis=omnisend&rodyti=svetaine` (ADR-0214) | owner |
| `/admin/klientai/[id]` | `CustomerPage` — profile, a unified Veikla activity timeline, documents, comments; also the canonical rider profile for bracelet/plan data (ADR-0044) | `klientai` or `apyrankes` permission |
| `/admin/klientai/[id]` | `CustomerPage` (`components/admin/klientai/customer-page.tsx`), own page like `/admin/apyrankes/[id]`: Profilis, Veikla (a unified timeline of purchases/bookings/quad rentals/event tickets/coupons), Dokumentai, Komentarai. Profile/documents/comments tabs are the shared `RiderProfileTab`/`RiderDocumentsTab`/`RiderCommentsTab` from `components/admin/rider-profile-tabs.tsx`, also used by `/admin/apyrankes/[id]` | `klientai` permission Owners also get a Rolė tab (make the customer an admin / assign a role, ADR-0051). |
| `/admin/wake` | `WakeView` (`components/admin/wake/`): top tabs Plaukimas (`PamokosPanel`: grupinės treniruotės, instruktoriai, `PlansCard` bilietai ir abonementai), Skenavimas (`ScanPanel`), Įranga (`PlansTab`, Įranga plans), `?skiltis=` picks one; tabs shown per permission (ADR-0198). `/admin/apyrankes`, `/admin/pamokos`, `/admin/instruktorius` redirect here | `apyrankes` or `instruktorius` |
| `/admin/pamokos` | `PamokosView` (`components/admin/pamokos/`): tabs Pamokos (upcoming `akademija` events via `CategoryEventsList`), Istorija (duplicate); an Instruktoriai card (`lesson_instructors`) beside them; create/edit in `EventDialog` with `presetCategory="akademija"` (ADR-0197). Not yet browser-checked | `apyrankes` permission |
| `/admin/instruktorius` | `InstruktoriusView` (`components/admin/instruktorius/`): scan a bracelet to check a rider in/out of the water (`scanRiderSession`), plus a live "Šiuo metu vandenyje" list of everyone currently out (ADR-0045). Not yet browser-checked | `instruktorius` permission |
| `/admin/darbuotojai` | `StaffView` (tabs Darbuotojai / Rolės; staff profiles and the pirtininkai role, ADR-0174). Owner-only: `requirePermission("owner")` | stable |
| `/admin/puslapiai` | `PageContentView` (`components/admin/page-content/`): owner-only editor for the public service pages, page chosen with `?puslapis=<slug>`; `requirePermission("owner")` (ADR-0083) | built, not browser-checked |
| `/admin/svetaine` | `SiteSettingsView` (`components/admin/site-settings/`): switch for the public "coming soon" gate; owner-only: `requirePermission("owner")` (ADR-0068) | built, not browser-checked (needs the migration applied) |
| `/admin/pranesimai` | `NotificationsView` (`components/admin/notifications/`): staff SMS recipients, each with topics; owner-only: `requirePermission("owner")` (ADR-0056) | built, not browser-checked |
| `/admin/analitika` | `AnalyticsView` (`components/admin/analytics/`): owner-only reporting, range chosen with `?dienos=7\|28\|90`; a server component that reads Google Analytics 4 and Search Console through `lib/analytics/` (ADR-0204). `requirePermission("owner")`; each source shows a setup hint until its env vars exist | built, UI browser-checked with sample data at 375 px; not run against live Google yet (needs the service account) |
| `/admin/prisijungti` | `AuthCard` + `LoginForm` (outside the panel group) | stable |


## Conventions

- Route groups `(name)/` for layout grouping without a URL segment.
- `loading.tsx` / `error.tsx` / `not-found.tsx` at every meaningful boundary.
- Navigation via `next/link` and `next/navigation` `useRouter`.
- Public sauna session links use `/pirtis?seansas=<event-id>#rezervuoti` or `/rezervacija?veikla=pirtis&seansas=<event-id>`. Direct visits select the session date and open its details. The browser history changes the dialog URL in place so the reservation plan stays in memory. See ADR-0048 and ADR-0050.

## Related

[[folder-structure]] · [[component-conventions]] · [[seo-metadata]]
