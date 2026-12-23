---
tags: [backend, stable]
updated: 2026-12-04
---

# API Architecture

## The contract

- External / third-party calls run **server-side** — in `app/api/**/route.ts` or a
  server action. The browser only ever calls same-origin `/api/*`.
- Secret keys are server-only env vars, read through the typed accessor. Never
  `NEXT_PUBLIC_`. See [[environment-variables]].
- Validate every input with `zod` at the boundary.
- Return a consistent envelope:

```ts
type ApiResponse<T> = { data: T } | { error: { message: string; code?: string } };
```

- Map errors to real status codes (400 validation, 401/403 auth, 404, 429, 5xx).
  Never leak an upstream error body to the client.

## Routes

| Route | Method | Input | Output | Auth |
|-------|--------|-------|--------|------|
| `/api/cron/sirvoy-sync` | GET | `Authorization: Bearer $CRON_SECRET` (Vercel Cron, `vercel.json`, every 15 min) | `{ synced, failed }`; 401 wrong secret, 503 `CRON_SECRET` unset, 500 when the feed list could not be read. Reads each active Sirvoy room's iCal export (`lib/external-sync.ts`: only `secured.sirvoy.com`, no redirects, 15 s timeout, 2 MB cap), parses it (`lib/ical.ts`) and replaces that room's blocks through `sync_external_blocks`. A room that fails keeps its old blocks and records `last_error`; a response that is not an iCal calendar never clears anything | Shared secret (timing-safe compare) |
| `/api/ical/room/<token>.ics` | GET | Secret 64-hex token per Sirvoy room in the path (`external_calendar_exports`) | `text/calendar`, `no-store`: our confirmed stay bookings assigned to that room, one all-day event per unit (ADR-0134). 404 for an unknown or malformed token, 500 if the database call fails. Reads only through `stay_room_feed()` with the service role, which first runs `assign_stay_rooms()`. Not under the proxy (no site gate) | Unguessable token; no guest details in the feed |
| `/api/cron/review-requests` | GET | `Authorization: Bearer $CRON_SECRET` (Vercel Cron, hourly) | `{ claimed, sent }`, or `{ skipped }` outside 10:00–20:00 Vilnius; 401 / 503 as the Sirvoy cron, 500 when the claim RPC failed. `sendReviewRequests` (`lib/review-requests.ts`): RPC `claim_review_requests` picks yesterday's confirmed / done visits once per booking, then SMS to the phone and e-mail to the account's confirmed address, then `mark_review_sent` (ADR-0165) | Shared secret (timing-safe compare) |
| `/api/cron/newsletter-welcome` | GET | `Authorization: Bearer $CRON_SECRET` (Vercel Cron, every 5 min) | `{ welcomed }`; 401 / 503 as the Sirvoy cron, 502 when Omnisend is unavailable. See Newsletter welcome cron (ADR-0180) | Shared secret (timing-safe compare) |
| `/api/stripe/webhook` | POST | Raw body + `stripe-signature` | `{ received: true }`; 400 bad/missing signature, 503 not configured, 500 when the database update failed (Stripe retries) | Stripe signature (`STRIPE_WEBHOOK_SECRET`) |

## Server actions

| Action | File | Purpose | Validation |
|--------|------|---------|------------|
| `signIn` / `signOut` | `app/admin/actions/` (by domain) | Supabase password login → redirect `/admin`; sign-out → login page | Zod (`email`, `password ≥ 6`) |
| `createBooking` | `app/admin/actions/` (by domain) | Manual booking; DB assigns the reference; extras re-priced server-side from active upsells; returns the saved `Booking` | Zod; `23P01` → message for the slot field |
| `setBookingStatus` / `toggleBlock` | `app/admin/actions/` (by domain) | Status change; close/reopen a sauna hour (`created_by` = user) | Zod |
| `setInquiryStatus` / `addInquiryNote` | `app/admin/actions/` (by domain) | Inquiry pipeline; notes carry `author_id` | Zod |
| `saveEvent` / `deleteEvent` / `setEventPublished` | `app/admin/actions/` (by domain) | Upsert by UUID; delete refuses events with tickets (`23503`) | Zod |
| `updatePrices` | `app/admin/actions/` (by domain) | Value/max per price item | Zod (max ≥ value) |
| `updateSaunaRates` / `saveUpsell` / `deleteUpsell` | `app/admin/actions/` (by domain) | Sauna settings and extras; also revalidate `/rezervacija` and `/embed/pirtis` | `ratesSchema` / Zod |

| `submitReview` / `optOutOfReviews` | `app/actions/reviews.ts` | Public, no login: the unguessable 64-hex token from the SMS / e-mail is the credential. Anon RPCs `submit_review` (once, `ok` / `already` / `unknown`) and `opt_out_review`; the page reads `review_by_token` (ADR-0165) | `reviewSchema` (`lib/review-schema.ts`: rating 1–5, comment ≤ 1000), `reviewTokenSchema` |
| `setReviewVisibility` | `app/admin/review-actions.ts` | Staff (`klientai`): "Rodyti svetainėje" on a review through RPC `set_review_visibility`; refused unless the review is 4-5 stars with a comment (ADR-0166). Public pages read `getPublicReviews` (`lib/data/public-reviews.ts`) | uuid, boolean |
| `approveCommunityPhoto` / `deleteCommunityPhoto` | `app/admin/community-actions.ts` | Staff (`klientai`): approve a community wall photo, or delete the row and its file (ADR-0205) | id |
| `loadMyWall` / `placeCommunityPhoto` / `removeMyCommunityPhoto` | `app/actions/community.ts` | Signed-in customer: own wall photos; take a spot (RPC `place_community_photo`) then upload; remove own photo (ADR-0205) | `placePhotoSchema` (`lib/community-wall.ts`) |
| `createCouponOrder` | `app/actions/coupons.ts` | Public checkout: stores an order awaiting payment via the service-role RPC `create_coupon_order` (amount comes from the product row); honeypot field; no phone verification (ADR-0073), phone optional; optional `recipientEmail`; emails the buyer and staff after the insert (`notifyCouponOrdered`, ADR-0074) | `couponOrderSchema` (`lib/coupon-schema.ts`, shared with the form) |
| `checkCoupon` | `app/actions/coupons.ts` | Public booking flows: service-role RPC `check_coupon_limited` (hashed IP; 10 misses in 10 minutes then refused, ADR-0171) returns balance/scope only; wrong service gets its own message | code normalised to 12 chars |
| `checkCheckoutCode` | `app/actions/checkout-code.ts` | The checkout's one code field (ADR-0206): `checkDiscountCode` first, then `lookupCoupon` (`lib/coupon-lookup.ts`, the rate-limited lookup `checkCoupon` also uses) when the text has a coupon's shape. Returns `{ kind: "discount" \| "coupon" }` |
| `saveCouponProduct` / `deleteCouponProduct` | `app/admin/actions/` (by domain) | Coupon catalogue; also revalidates `/kuponai`; delete refuses sold products (`23503`) | Zod (euro coupon ⇔ service `visi`) |
| `activateCoupon` | `app/admin/actions/` (by domain) | Staff confirm payment: RPC `activate_coupon` issues the code + 12-month expiry, then `sendCouponEmail`; returns `{ code, expiresAt, emailSent }` | Zod |
| `resendCouponEmail` / `redeemCoupon` / `cancelCoupon` | `app/admin/actions/` (by domain) | Re-send code; insert a `coupon_redemptions` row (trigger spends the balance, hints `coupon_balance` / `coupon_inactive` / `coupon_expired`); cancel an order or coupon | Zod |

| `createQuadRental` / `createTourTicket` | `app/actions/quads.ts` | Public: file a rental request / tour seats via anon RPCs; DB hints map to Lithuanian messages; honeypot field | `quadRentalSchema` / `tourTicketSchema` (`lib/quad-schema.ts`) |
| `reportOrderToOmnisend` | `lib/omnisend-order.ts` | Server only, called by `lib/stripe-events.ts` (`reportSale`) right after the Meta report for every paid coupon, plan order, plan pass deposit and reservation. Verifies the order with `verifyPurchase` (same paid-status and 48-hour rules, same value: a pass paid in parts counts its deposit), looks the buyer's e-mail up in Omnisend (`GET /api/contacts`), and only for an existing contact sends a `placed order` v2 event (`POST /api/events`, `Omnisend-Version: 2026-03-15`, `X-API-KEY`) with the order id, total, discount code and one line item. Nothing without `OMNISEND_API_KEY`. Never throws (ADR-0150) | — |
| `reportMetaEvent` | `app/actions/meta-capi.ts` | Public, called by `trackPixel` after marketing consent; the server checks that consent itself through the `vm_mkt=1` cookie the banner sets, and sends nothing without it. Forwards one Pixel event (same `event_id`, source URL without query) to the Meta Conversions API, adding IP, user agent, `_fbp` / `_fbc` and a signed-in customer's confirmed contact (or the contact typed into the checkout form, hashed in `lib/meta-capi.ts`). It does **not** accept `Purchase` any more (ADR-0111): sales are reported by the Stripe webhook through `reportPurchaseFromWebhook` in `lib/meta-purchase.ts`, called from `lib/stripe-events.ts` after a paid coupon, plan order, plan pass or reservation is recorded. That function reads the buyer's consent, `_fbp`, `_fbc`, IP and user agent from the Checkout Session metadata (`mk`, `mk_fbp`, `mk_fbc`, `mk_ip`, `mk_ua`, written by `trackingMetadata()` in `lib/meta-tracking-context.ts` when each session is created, only with the `vm_mkt=1` consent cookie), finds the paid order from the session (reservations: the payment id), sends only a row in its paid status (payments `apmoketa`; coupons `aktyvus` / `panaudotas` with nothing refunded; plan orders `apmoketa`; passes `apmoketa` / `priskirtas` without `refunded_at`) paid in the last 48 hours, and takes the event id (`purchase-<id>`, the browser Pixel's id), value (coupons: face value), discount code and contact only from the row. Never fails the webhook. Only this site's hosts; `localhost` only with a test code. Never throws (ADR-0107) | zod: event name from `CAPI_EVENTS` except `Purchase`, event id, URL, value ≤ 100 000, optional typed `contact` |
| `createMixedQuadRental` | `app/actions/quads.ts` | Public: book a mix of fleet types for one slot with one reference through `create_mixed_quad_rental`. Requires a verified phone | `mixedQuadRentalSchema` (`lib/quad-schema.ts`): distinct types, up to 20 quads total. Database checks seats and hourly stock |
| `createStayBooking` | `app/actions/requests.ts` | Public: file one request for the chosen cabin or camper pitch type and number of units. Requires a verified phone. The existing single-unit RPC remains available for the older forms | `stayBookingSchema` (`lib/request-schema.ts`): quantity 1–20, guest count required when quantity is omitted |
| `sendLoginCode` / `confirmLoginCode` | `app/actions/customer.ts` | Customer sign-in for `/rezervacija`: one-time code to a phone (E.164, only `SMS_ALLOWED_PREFIXES`) or an email through Supabase Auth (`signInWithOtp` creates the account on first use, `verifyOtp` signs in and sets the session cookie). Supabase's own send limits apply. ADR-0027. `sendLoginCode` and `requestPhoneCode` first verify the Turnstile token (second argument, `captchaPassed` in `lib/turnstile.ts`) when both keys are set (ADR-0170) | `loginTargetSchema` / `loginCodeSchema` (`lib/customer-schema.ts`) |
| `saveCustomerName` / `signOutCustomer` | `app/actions/customer.ts` | Stores the name on the account (`user_metadata.full_name`) / signs the customer out | `customerNameSchema` |
| `startReservationCheckout` | `app/actions/payments.ts` | `/rezervacija` pay at submit: files each request through the public actions (flag `awaitingPayment`), `start_payment`, opens a Stripe Checkout Session for the stored total; on any failure cancels what it filed. Needs a signed-in customer and both Stripe secrets; requests are filed with `viaAccount`. ADR-0026 | `checkoutInputSchema` (`lib/payments.ts`: one request per activity, each re-validated by its own action) `couponCode` (ADR-0206): `redeem_coupon_on_payment` before points; if it fails the payment is released and nothing is charged; at 0 € left `settlePayment` confirms without Stripe |
| `createCouponOrder` (online payment, ADR-0076) | `app/actions/coupons.ts` | Stripe only (refused without it); per-IP cap via `p_ip_hash` (computed on the server; the RPC is service-role only, called with the admin client); returns `checkoutUrl` from `openCouponCheckout` (`lib/coupon-checkout.ts`); the webhook branch in `lib/coupon-payment.ts` issues the code and sends the emails (ADR-0075). Service-role RPCs: `attach_coupon_session`, `complete_coupon_payment`, `expire_coupon_session`, `refund_coupon_payment`, `coupon_payment_state` | see above |
| `releaseMyUnpaidPayments` | `app/actions/payments.ts` | Browser Back from Stripe: cancels the signed-in customer's own `laukia` payments through `releaseCancelledPayment` (session expired first, a paid one is left alone). ADR-0078 | none |
| `cancelUnpaidPayment` | `app/actions/payments.ts` | "Atšaukti rezervaciją" on `/paskyra`: signed-in customer gives up their own unpaid payment (checked through RLS); expires its Stripe session (a paid one stops it), then `abandon_payment` releases the slots | uuid |
| `resumeCheckout` | `app/actions/payments.ts` | "Mokėti dar kartą" on `/rezervacija/mokejimas`: the open session of a payment still `laukia` (by its unguessable id) | uuid |
| `saveQuadType` / `deleteQuadType` / `updateQuadSettings` | `app/admin/actions/` (by domain) | Fleet and rules; also revalidate `/rezervacija` and `/embed/keturraciai`; delete refused once rented (`23503`) | Zod (close > open) |
| `createRental` / `setRentalStatus` / `setTourTicketStatus` | `app/admin/actions/` (by domain) | Staff-entered rental (price from the fleet row, DB guards capacity); status changes (reopening a cancelled row re-checks capacity) | Zod |

| `createStaff` / `resetStaffPassword` / `removeStaff` | `app/admin/staff-actions.ts` | Owner-only. Creates the login (service-role key, server only) with a generated temporary password shown once; reset; remove (staff row first, so the last-owner guard runs) | Zod |
| `setStaffRole` / `setStaffActive` / `saveRole` / `deleteRole` | `app/admin/staff-actions.ts` | Owner-only. Role changes take effect on the next request; deleting a role in use is refused; yourself can't be switched off or removed | Zod, `PERMISSION_IDS` |
| `saveStaffProfile` / `uploadStaffPhoto` / `removeStaffPhoto` | `app/admin/staff-actions.ts` | Owner-only. Profile and pirtininkas settings through `save_staff_profile`; photo (JPG, PNG, WebP, AVIF, up to 3 MB) in the public `staff-photos` bucket under a random name (ADR-0174) | `staffProfileSchema` (`lib/staff-profile.ts`) |
| `changeOwnPassword` | `app/admin/actions/` (by domain) | Any active staff member, via their own session | Zod (8-72 chars) |

| `saveRidePlan` / `deleteRidePlan` | `app/admin/actions/` (by domain) | `/admin/apyrankes` plan catalogue, grouped by `category`; delete refused while a rider is still on it (`23503`) | Zod |
| `createRider` / `updateRiderPlan` | `app/admin/actions/` (by domain) | New guest + plan, or reassign an existing rider's plan; both also insert a snapshotted `purchases` row (the sale) | Zod |
| `updateRiderProfile` | `app/admin/actions/` (by domain) | Name, surname, phone, additional phone, email, birthdate. `apyrankes` or `klientai` (ADR-0042) | Zod |
| `uploadRiderAvatar` / `removeRiderAvatar` | `app/admin/actions/` (by domain) | Profile photo in the private `rider-photos` bucket; upload replaces (and removes) any previous one. `apyrankes` or `klientai` | File type/size |
| `getRiderFileUrl` | `app/admin/actions/` (by domain) | 1-hour signed URL for a private `rider-photos`, `rider-documents` or `rider-waivers` object. `apyrankes` or `klientai` | Zod |
| `addRiderComment` / `deleteRiderComment` | `app/admin/actions/` (by domain) | Staff notes on a rider; `author_name` snapshotted from `staff.display_name` at write time. `apyrankes` or `klientai` | Zod |
| `addRiderDocument` / `deleteRiderDocument` | `app/admin/actions/` (by domain) | Files (ID scan, signed waiver, …) in the private `rider-documents` bucket. `apyrankes` or `klientai` | File type/size |
| `deleteRider` | `app/admin/actions/` (by domain) | Removes the rider and their avatar/document storage objects; bracelet, purchases, comments and documents cascade in the database. `apyrankes` or `klientai` | uuid |
| `bindRiderCard` | `app/admin/actions/` (by domain) | Binds a scanned bracelet UID to a rider; one UID → one rider, rebinding moves it; returns the rider it was moved from, if any | Zod (digits only, 6-32 chars) |

| `registerRider` | `app/actions/registration.ts` | Public: `/registracija` self-registration. Anon RPC `register_rider_public` creates the rider + `rider_waivers` row, then uploads the photo (`rider-photos` bucket) and signature (`rider-waivers` bucket, both via Storage insert policies scoped to that new row), then anon RPC `finalize_rider_registration_public` links the two paths. Registration takes no payment any more: anonymous visitors buy a plan first with `buyPlanPass` (ADR-0109); only a signed-in member who already finished registering can pay directly with `buyPlanAsMember`. No service role, no raw table/storage write — same contract as the rest of this section (ADR-0010, ADR-0043) | `registrationSchema` (`lib/registration-schema.ts`); file type/size checked server-side; honeypot field |
| `buyPlanPass` | `app/actions/plan-pass.ts` | Public: buys a bracelet plan with only a name and an e-mail (ADR-0109). Service-role RPC `create_plan_pass` (prices the discount code, caps unpaid passes per IP hash), then Stripe Checkout (`lib/plan-pass-checkout.ts`, `metadata.plan_pass_id`); the webhook (`onPlanPassPaid` in `lib/plan-payment.ts`) issues the code and e-mails the buyer, staff get a notice. Returns only the Checkout URL | `planPassSchema` (`lib/plan-pass.ts`); honeypot; `campaignDiscountError` (`lib/wake-campaign.ts`) |
| `getPassBalanceLink` | `app/admin/actions/plan-passes.ts` | Staff (`apyrankes`): the balance link of a WAKE pass paid in parts (ADR-0139). Reads the pass as the staff user (RLS), then `openPassBalanceCheckout` (`lib/plan-pass-balance.ts`, service role: reuses the open balance Checkout Session or creates one of ~24 h with `metadata.plan_pass_part = likutis`, `attach_plan_pass_balance_session`). `email` mode sends it with `emailPassBalanceRequest`; `copy` only returns the URL. |
| `redeemPlanPass` | `app/admin/actions/riders.ts` | Staff (`apyrankes`): attaches a paid pass to a registered rider through RPC `redeem_plan_pass` (photo and signed waiver required; an existing plan needs `replace`); returns the logged purchase | uuid ids, `replace` boolean; server messages for each refusal hint |

Every action in `app/admin/actions/` (by domain): `staffClient(need)` (`lib/admin/action-helpers.ts`) (session + `public.staff` row, else `unauthorized`
/ `forbidden`; `need` is the page permission, a list of alternatives, `"owner"` or `"any"`), Zod parse, write as the user (RLS), then
`revalidatePath("/admin", "layout")`. Returns `ActionResult<T>`
(`{ data } | { error: { message, code } }`); Postgres errors map to Lithuanian
messages (`23P01` conflict by trigger hint, `23503` in use, `23514` invalid).

Public coupon actions use narrow `security definer` RPCs and have no table access (ADR-0010). `create_coupon_order` and `check_coupon_limited` run with the service role so a caller cannot choose the per-IP key (ADR-0171). Codes carry 60 bits and `create_coupon_order` refuses a 101st pending order within an hour. The booking RPCs still accept `p_coupon` from anon without a per-IP limit.

Planned (public): create booking / ticket / inquiry once the forms collect
contact details. Those need a server action with rate limiting that writes with
the service role (anon has no insert grants) and recomputes the price.

## Related

[[data-flow]] · [[database]] · [[environment-variables]]

## Notifications

Staff SMS go to the numbers owners keep in `/admin/pranesimai`, per topic, through `sendStaffSms` (`lib/sms/staff-recipients.ts`); `STAFF_NOTIFY_PHONE` is only the fallback while that list is empty (ADR-0056).

Booking and payment notifications go only through `lib/notify.ts` (ADR-0028); coupon emails are the exception (`sendCouponEmail`, same Resend sender). Customer SMS goes to a verified phone; customer email to only a signed-in account's confirmed email (read from `auth.users` via `account_notify_email` / `payment_notify_email` for outcomes and payments) (ADR-0027); the anonymous phone-code forms prove the phone, not the typed email, so they get SMS only; calculator inquiries notify staff only. Staff SMS goes to `STAFF_NOTIFY_PHONE`; staff email to the service inbox from `STAFF_INBOX` in `lib/contacts.ts` (sauna and quads → renginiai@vanduomarse.lt, stays → miegas@vanduomarse.lt), with `STAFF_NOTIFY_EMAIL` only as the fallback for other services; new-request and paid emails are also copied to `marketingas@vanduomarse.lt` (`STAFF_BOOKING_COPY`). Sends run in `after()` (or after the DB write in the webhook) and never fail the request.

## Newsletter welcome cron (ADR-0180)

`GET /api/cron/newsletter-welcome`, every 5 minutes (`vercel.json`), `Authorization: Bearer $CRON_SECRET`. Greets Omnisend website signups of the last 24 hours through `welcomeSubscriber`; answers `{ welcomed }`; 401 wrong secret, 503 `CRON_SECRET` unset, 502 when Omnisend is unavailable.
