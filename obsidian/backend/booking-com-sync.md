---
tags: [backend, stable]
updated: 2026-11-16
---

# Booking.com / Sirvoy calendar sync

**Status: inbound built 2026-11-16 and live (14 feeds read). Outbound built 2026-11-26 (ADR-0134): the owner pastes 14 addresses into Sirvoy, see "Outbound" below.** Decision record: ADR-0102 in [[decisions-log]]. Where things are: migration `20261116144757_external_calendars` (applied), `lib/ical.ts`, `lib/external-sync.ts`, `app/api/cron/sirvoy-sync/route.ts` + `vercel.json`, `app/admin/actions/external-calendars.ts`, `components/admin/namukai/sirvoy-*.tsx`, stock in `lib/admin/occupancy.ts`, calendar entries in `lib/admin/calendar-entries.ts`.

**Turning it on:** (1) add `CRON_SECRET` in Vercel (and `.env.local` to test); the 15-minute schedule needs Vercel Pro; (2) in Sirvoy generate the 14 export URLs (Settings → Channels → iCal); (3) paste each into its room row at /admin/namukai and press Išsaugoti, which reads it at once; (4) check a known booking appears on Kalendorius and its nights are sold out on /rezervacija.

## Goal

Apartments listed on Booking.com show their Booking.com reservations on the admin
calendar, and a night that Booking.com has sold can no longer be booked on
/rezervacija. Since 2026-11-26 also the other way (ADR-0134): our confirmed cabin bookings
are published per Sirvoy room so Booking.com stops selling them (see "Outbound").

## Source: Sirvoy, not Booking.com (found 2026-11-16)

Booking.com's extranet shows the property has an **XML connection to Sirvoy**
(active since 2023-05-02), so Booking.com's own iCal export is not the source and
inventory is only editable in Sirvoy. Sirvoy is the channel manager and the one
place that holds every booking (Booking.com, front desk, other channels). We read
from it. Sirvoy has **no open API** (help.sirvoy.com), but two Pro-plan features:

| Feature | What it gives | Notes |
|---------|---------------|-------|
| **iCal export per room** (Settings → Channels → iCal → Connect property → Generate export URL) | Blocked dates per room: bookings and restrictions. One year ahead. | Pull, self-healing (each poll replaces the state). No guest name, price or contact. Dates only. Channels (and so we) may poll about hourly. **Chosen for v1.** |
| **Booking event webhook** (Settings → Sirvoy account → Booking event webhook → Add) | JSON on every new / modified / cancelled / restored booking: guest name, phone, e-mail, rooms (`RoomTypeName`, `RoomName`), dates, price, `channelBookingId`, `bookingSource` | Push, near real time. Needs an https endpoint answering 200 and GET health checks; events can arrive out of order (use `generatedAt`); 10 retries then the webhook is removed; only events from setup on (needs a backfill); IP allow-list. Up to 10 per account. A later upgrade if names are wanted. |

Both need **Sirvoy Pro** (check Settings → Subscription). Sirvoy's iCal covers all
sources, so blocks are not tagged "Booking.com" in the UI: label them "Sirvoy".

There are **14 rooms** in Sirvoy, so 14 per-room export URLs, one unit each. The
Booking.com extranet confirms two room types: Dvivietis (8 rooms to sell,
room id 960519601) and Ketурvietis (6, id 960519602).

## Data model (one migration, `external_calendars` + `external_blocks`)

| Table | Columns | Notes |
|-------|---------|-------|
| `external_calendars` | `id`, `stay_type_id` → `stay_types`, `label` (e.g. "Apartamentai 7"), `feed_url` (secret), `active`, `last_synced_at`, `last_error` | One row per Booking.com feed. Many feeds may point at one stay type. Owner-only (feed URLs are secrets). |
| `external_blocks` | `id`, `calendar_id` → `external_calendars` (cascade), `uid`, `starts_on`, `nights`, `booking_no` (Sirvoy booking number from `SUMMARY:Booking <n>`, ADR-0153), unique (`calendar_id`, `uid`) | One row per reservation. Replaced wholesale on each sync (insert new, update changed, delete vanished = cancelled on Booking.com). Staff read via the `rezervacijos` permission; writes only by the sync (service role). |

RLS on both. Feed URLs must never reach the browser: the admin store gets
`external_calendars` without `feed_url` (a view or a column-limited select), and
the URL is entered through a server action.

### Stock

Each block takes **1 unit** of its stay type for every night, like a booking
with `stay_units = 1`. Changes:

- `stay_occupancy()` adds the sum of blocks covering the night to `taken`, so
  /rezervacija greys out the dates (it already reads this function).
- The stay capacity trigger counts blocks too, so a direct insert or a staff
  booking on a taken night fails with `stay_full` (`23P01`).
- Cancelled-on-Booking.com reservations disappear from the feed, so the sync
  deletes the block and the unit frees up.

**Resolved (2026-11-16): the 14 apartments are the existing cabins.** 8 for 2
guests = `namelis-2` (`units = 8`), 6 for 4 guests = `namelis-4` (`units = 6`).
No new stay types: 8 feeds point at `namelis-2`, 6 feeds at `namelis-4`. Because
the units within a type are interchangeable, a block takes "one of the type's
units"; /rezervacija shows a type as sold out only when blocks plus bookings
reach `units`. **Sirvoy room map (from Settings → Accommodations, 2026-11-16):**
Double (2 guests, Booking.com room 960519601) = rooms 1, 2, 3, 4, 11, 12, 13, 14 → `namelis-2`.
Quadruple (4 guests, Booking.com room 960519602) = rooms 5, 6, 7, 8, 9, 10 → `namelis-4`.
A third, **internal** room type "Perkelimui" (room `perkelimui`, not sold on Booking.com)
is a parking spot for moving bookings: it gets no feed and is ignored. Seed label
= the Sirvoy room number, so the owner pastes URL 1 against room 1, and so on.

Seed `external_calendars` with 14 empty inactive rows (label = Sirvoy room
number, stay type from the map above) so the owner only pastes URLs.

## Sync job

- Route `app/api/cron/booking-sync/route.ts`, `Authorization: Bearer $CRON_SECRET`
  checked, runs on Vercel Cron every 15 min (add `vercel.json`; none exists yet).
- For each active calendar: `fetch(feed_url)` with a timeout, parse `VEVENT`s
  (a small parser in `lib/ical.ts` with unit tests: all-day `VALUE=DATE`, line
  folding, `STATUS:CANCELLED`, ignore events that end in the past), then upsert
  via a `security definer` function `sync_external_blocks(calendar_id, blocks jsonb)`
  granted to `service_role` only. It runs in one transaction, so a failed fetch
  leaves the old blocks in place and only sets `last_error`.
- A feed that returns an empty body or a non-iCal page must **not** wipe the
  blocks: require `BEGIN:VCALENDAR` before replacing anything.
- New env vars: `CRON_SECRET` (tell the owner what to add; `.env.example` stays
  in sync). `SUPABASE_SERVICE_ROLE_KEY` is already server-only.

## Admin UI

- **Calendar:** blocks render in the existing stay lanes in a distinct token
  colour with a "Sirvoy" badge, read-only, no customer panel (nothing to
  show). Reuse the existing occupancy rendering; do not add a new calendar.
- **Settings screen** (`/admin/...`, owner): table of the 14 feeds with label,
  apartment (stay type), URL field, last synced, last error, "Sinchronizuoti
  dabar" button (calls the same sync for one calendar). Lithuanian copy, tokens
  only, 44 px targets, React Hook Form + Zod for the URL (must be https and a
  `booking.com` host).
- Data flows through `useAdmin()` and server actions in `app/admin/actions/`
  like every other admin screen (ADR-0007).

## Build order

1. Sirvoy Pro confirmed (2026-11-16; an existing booking webhook to a Google Apps Script is in use, do not touch it; limit is 10). Owner generates the 14 export URLs (8 x Dvivietis, 6 x Ketурvietis).
2. Migration: tables, RLS, `stay_occupancy()` + capacity trigger, `sync_external_blocks`.
   Apply, regenerate `lib/supabase/database.types.ts`.
3. `lib/ical.ts` + tests (`pnpm test`).
4. Cron route + `vercel.json` + `CRON_SECRET`.
5. Admin settings screen, then calendar rendering.
6. Verify in the browser at 375 / 768 / 1024 px, and check /rezervacija greys out a synced night.
7. Docs: [[database]], [[api-architecture]], changelog, catalogs.

## Risks

- Booking.com's refresh delay (15–60 min) allows a short double-booking window. Accepted; staff see the clash in the calendar and resolve it by phone.
- A feed URL leak lets anyone read reservation dates; keep it out of the client bundle and logs.
- Booking.com may rotate a feed URL when sync is re-enabled; the screen shows `last_error` so a dead feed is noticed.

## Outbound: our bookings → Sirvoy (ADR-0134, 2026-11-26)

**Before 2026-11-26 a cabin booked on the website was NOT blocked on Booking.com** (inbound only). Now:

- `GET /api/ical/room/<token>.ics` (`app/api/ical/room/[token]/route.ts`, `lib/ical-export.ts`): one feed per Sirvoy room, 64-hex secret token per room (`external_calendar_exports`), 404 for anything else, `no-store`, `noindex`. Content: our `patvirtinta` / `ivykdyta` stay bookings assigned to that room, one all-day VEVENT per unit (DTEND = check-out), summary "Vanduo Marse MM-1234" only. Blocks read from Sirvoy are never in it.
- Room choice: `assign_stay_rooms()` (runs on every feed read) gives each unit a room of its type free of Sirvoy blocks and of our other bookings, in creation order, and keeps it. A unit with no free room is not exported (staff already see the overbooking).
- Echo: once Sirvoy imports our event, its export of that room contains it; `private.external_units_on()` ignores that room's blocks on nights it holds our booking, so stock counts it once.
- Pending (`laukia`) requests are not exported until confirmed.

**What the owner does (once):** /admin/namukai → "Svetainės rezervacijos į „Sirvoy“" → "Rodyti adresus". In Sirvoy: Settings → Channels → iCal → Connect property → for each room, paste that room's address into "Enter iCal URL here", choose the room type (Double for rooms 1–4, 11–14; Quadruple for 5–10), "Add import URL". Room N's address goes to Sirvoy room N. Addresses look like `https://www.vanduomarse.lt/api/ical/room/<64 hex>.ics`. If Sirvoy answers "Incompatible iCal format", report the exact message.

## Cancellations and booking numbers (2026-11-30, ADR-0153)

Sirvoy's room feed lists only active bookings (no `STATUS` property); a booking cancelled in Sirvoy leaves the feed and the next sync deletes its block. Each event is titled `Booking <number>`, stored as `external_blocks.booking_no` and shown on Kalendorius as "Sirvoy #<number>", so a row can be looked up in Sirvoy (Bookings → search the number). If a "cancelled" booking still shows, look up that number: it is still active in Sirvoy.

## Outbound blocked: Sirvoy rejects our feed URLs (2026-11-30)

Tried adding all 14 room addresses in Sirvoy (Settings → Channels → the connected "Ical (Airbnb)" channel, one import field per room 1–14). Sirvoy rejected every one: "Given URL is not supported. Try valid iCal provider link." Nothing was saved. The feeds themselves are fine (200, `text/calendar`, valid VCALENDAR). Sirvoy's import seems to accept only providers it recognises. Open question for Sirvoy support: can a custom iCal URL (www.vanduomarse.lt) be imported or allow-listed. Until then website cabin bookings do not reach Sirvoy / Booking.com automatically.

Duplicate cleanup the same day: Sirvoy copies 26857, 26858, 26859, 26860, 26862 cancelled (no guest email/SMS); the website bookings were kept (most were paid online). MM-1118 extended to 31 Dec–2 Jan (140 €, 100 € paid, 40 € due) to match the guest's real stay.

## Booking engine embed: preview (2026-12-04)

`/rezervacija/sirvoy` (unlinked, noindex) embeds Sirvoy's booking engine (`components/booking/sirvoy-widget.tsx`, form id `988844e5a21c2744`, Lithuanian). A booking made there is created in Sirvoy, so Booking.com is updated without our outbound feeds. It is real: do not finish a test booking. The live cabin flow on /rezervacija is unchanged.

Before it could replace the live flow:
- No payment provider is set up in Sirvoy (Settings → Financials → Card payments), so bookings there are unpaid.
- Prices and room texts come from Sirvoy, not Supabase `stay_types`; our pet fee, coupons and extras do not apply.
- Our database and /admin learn of such a booking only as a dates-only block from the room iCal sync (up to 15 minutes).
- Styling is changed in Sirvoy (engine → Custom CSS).

## Webhook and own-form preview (2026-12-04, ADR-0175)

- `POST /api/sirvoy/webhook/<SIRVOY_WEBHOOK_SECRET>`: Sirvoy's booking event webhook. Only a signal: the body is never read or stored; all room feeds are re-read at once (the 15-minute cron stays as repair). `GET` answers the health check; wrong key 404, unset secret 503.
- `/rezervacija/sirvoy-ical` (unlinked, noindex): our cabin form (`ReservationFlow`), with `refreshSirvoyBlocks()` (`lib/sirvoy-refresh.ts`, shared for 60 s per instance) reading the feeds before it renders. Bookings there are real.
- Turning the webhook on (after deploy): add `SIRVOY_WEBHOOK_SECRET` in Vercel, redeploy, then Sirvoy → Settings → Sirvoy account → Booking event webhook → Add. Leave the existing Google Apps Script webhook alone. Repeated failures make Sirvoy remove a webhook.
- Still open: our bookings do not reach Sirvoy (outbound feeds rejected, above). The webhook only runs Sirvoy → us.

**2026-12-04:** the owner's screenshots show one general "iCal" connection (the one tried on 30 November), no other iCal channel. Sirvoy's [channel list](https://help.sirvoy.com/setting-up-new-channels/all-of-sirvoy%E2%80%99s-booking-channel-partners) names the two-way iCal partners: Costasur, Glamping Hub, Campanyon, Campcation, GoTo HUB, Campio, Vrbo. Neither custom URLs nor Google Calendar are listed, so the import most likely accepts only these (inferred, not confirmed). Ask support@sirvoy.com.
