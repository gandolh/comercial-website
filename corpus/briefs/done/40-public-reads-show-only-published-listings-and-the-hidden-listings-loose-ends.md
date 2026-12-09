# Task 40: Public reads show only published listings, and the hidden listing's loose ends

**Depends on:** 37 (`countWeeklyListings`, the published rule) and 39 (`deleted_at`, `optionalUserId`,
`getByIdIncludingHidden`, `saveAssetFile`, `listing_hidden` on orders).
**Builder:** Sonnet: route filters, one store transaction and two small screens, each with its test.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-09 from the todo [public reads show drafts](../../todos/public-reads-show-drafts.md), which brief 39's
builder wrote. After this brief a stranger can no longer list a seller's drafts or expired listings, the dashboard shows
the weekly count the publish route enforces, and a hidden listing leaves favourites, plain-texts its conversation and
sends no download email.

## Context

Checked against the code on 2026-12-09.

- `GET /users/:id/listings` ([`users/routes.ts`](../../../backend/app/src/features/users/routes.ts)) needs no sign-in
  and returns every listing of the user that isn't hidden; `active=false` returns only the drafts. `GET /listings` takes
  `user_id` and `active` and `ListingsRepository.search` skips its `active = 1` and expiry conditions whenever `user_id`
  is set (the plain query, its count and the FTS SQL). Anunțurile mele uses `GET /me/listings`; the public profile uses
  `GET /users/:id/listings?active=true`. No screen calls `GET /listings` with `user_id`.
- `/users/me/stats` computes `weekly_post_count` from `created_at`; the publish route enforces
  `countWeeklyListings`, which counts `published_at`.
- `deleteOrHide` ([`listings-store.ts`](../../../backend/app/src/db/listings-store.ts)) looks for a direct order only.
  A child sold inside a bundle has none, so it still hard-deletes and the bundle's buyer loses its files.
- `/users/me/stats`'s `favorites_count` and `GET /me/favorites/ids` count favourites of hidden listings;
  `GET /me/favorites` already leaves them out.
- `buildConversationSummary` ([`messaging/routes.ts`](../../../backend/app/src/features/messaging/routes.ts)) joins the
  listing with no flag; `ConversationPage` links the info icon to the listing's page, a 404 once hidden.
- `sendFirstDownloadNotification` ([`assets/routes.ts`](../../../backend/app/src/features/assets/routes.ts)) reads the
  listing with no `deleted_at` filter, so a seller hears about a download of a listing they deleted.
- `PricingCard`'s `downloadAsset` read JSON from `GET /listings/:id/download`, which streams the file. Run in the
  browser on a scratch stack on 2026-12-09, the buyer's and the free listing's "Descarcă asset" both saved
  `undefined.html` from `/anunturi/undefined`. It is broken.
- `getOldestWeeklyListing` and `getByUserId` have no caller (knip does not check class members here).

## Decisions

All settled, none open.

The controller's calls (2026-12-09), quoted:

- "Public reads return published listings only. `GET /users/:id/listings` and `GET /listings` (its `user_id` and
  `active` query) need no sign-in. For a caller who isn't that seller (use `optionalUserId`), they return only listings
  that are active, unexpired and not hidden, whatever `active` asks for. When the signed-in caller is the seller named
  by `user_id` or `:id`, today's behaviour stays, `active` filter included."
- "The stats' `weekly_post_count` uses `repo.countWeeklyListings(userId)`, so the dashboard shows the number the
  publish route enforces."
- "A listing sold inside a bundle hides too: a child of a bundle with any order hides like one with a direct order."
- "Hidden listings leave favourites: the stats' favourites count and `/me/favorites/ids` exclude them."
- "A conversation about a hidden listing shows the title as plain text: the route adds `listing_hidden: boolean`, and
  the frontend drops the link when it is true."
- "No first-download email for a hidden listing."
- "Check the listing page's download in the browser: if it is broken, switch it to `saveAssetFile` and add an e2e check;
  if it works, leave it and say why."
- "Delete `getOldestWeeklyListing` and `getByUserId` after grepping for callers."
- "No other change, and no new copy."

Left out, still in the todo: a hidden bundle's buyer sees only the bundle's own files in Comenzile mele.

The builder's technical calls:

- **One flag in the store:** `search(..., userId, active, ownerView = false)`. With a `user_id` and `ownerView`, the
  `active` filter applies as today; otherwise the public conditions (`active = 1`, unexpired) apply in the plain query,
  its count and the FTS SQL. The route sets `ownerView` when `user_id` equals `optionalUserId`.
- **`/users/:id/listings`** adds the same two conditions unless the caller is `:id`.
- **`weekly_post_count` only.** `week_resets_at` keeps reading `created_at`.
- **The listing page's download** gets `savePrimaryFile(listingId)` in the listings service: it lists the files
  (`GET /listings/:id/assets`), takes the one at position 0, the file `GET /listings/:id/download` streams, and calls
  `saveAssetFile`. `downloadAsset` is deleted.
- **`z.coerce.boolean()` on `GET /listings?active=`** turns the string "false" into true. It is left as it is: no
  screen sends `active` there, and a stranger's `active` no longer matters.

## Steps

1. Tests first, in `backend/app/src/features/listings/routes.test.ts`, through `startTestApp()`: a stranger and another
   signed-in user get only the live listing from `/users/:id/listings` and `/listings?user_id=` with no `active`,
   `active=false` and `active=true`; the seller signed in still gets the draft, the expired and the live listing, and
   `active=false` gives the draft; the weekly count ignores drafts and old listings; a child sold only inside a bundle
   hides and its file downloads for the bundle's buyer; favourites count and ids leave a hidden listing out; the
   conversation carries `listing_hidden`; the first download of a hidden listing sends no email while a visible one does.
   See them fail on today's code.
2. The store and the routes: `deleteOrHide`, `search`, `GET /listings`, `GET /users/:id/listings`, the stats, favourites,
   the messaging schema and summary, the download email.
3. Delete `getOldestWeeklyListing` and `getByUserId`.
4. Frontend: `ConversationSummary.listing.listing_hidden`; the info link hides when it is true; `savePrimaryFile` in
   `PricingCard`.
5. Playwright (scratch stack): `listing-download.spec.ts` (the buyer and a free listing save the seeded file under its
   own name; failed first with `undefined.html`) and `conversation-hidden.spec.ts` (the list answered through
   `page.route` with the flag set: no link; unmocked: one link).

## Files you OWN

`backend/app/src/db/listings-store.ts`, the `routes.ts` of listings, users, favorites, messaging and assets,
`backend/app/src/features/messaging/schemas.ts`, `backend/app/src/features/listings/routes.test.ts`,
`frontend/src/app/modules/messaging/` (the service and `ConversationPage`),
`frontend/src/app/modules/listings/services/listings.ts`, `frontend/src/app/modules/listings/components/PricingCard.tsx`,
`frontend/e2e/listing-download.spec.ts`, `frontend/e2e/conversation-hidden.spec.ts` and the corpus files.

## Acceptance

- The new route tests failed before the change and pass after.
- `npm run check` exits 0. Playwright: the two new specs only (scratch stack, every server stopped).

## Owner steps

`node cli.ts piataro all` from vps-deploy.

## Outcome (2026-12-09)

Built as written, in two code commits (backend, frontend). Seven new route tests failed on the old code on behaviour
(drafts and expired listed to a stranger, a bundle-only child deleted, favourites counting the hidden listing, no
`listing_hidden`, the email sent, the weekly count 4 instead of 1) and pass. The listing page's download was broken:
in the browser on the scratch stack the buyer's and the free listing's "Descarcă asset" saved `undefined.html` from
`/anunturi/undefined`; `PricingCard` now calls `savePrimaryFile` (the file at position 0, through `saveAssetFile`), and
`listing-download.spec.ts` failed first and passes. `conversation-hidden.spec.ts` passes. The full check exits 0.

Noticed, not touched: `GET /listings?active=false` reads as true (`z.coerce.boolean()` on the string "false",
`listings/routes.ts`); `week_resets_at` in the stats still reads `created_at`; `GET /listings/:id/download` is no
longer called by the frontend.
