# Task 39: Deleting a sold listing hides it, and activating a draft checks what publishing checks

**Depends on:** 37 (`listings.published_at` and `countWeeklyListings(userId, exceptId?)` came from it).
**Builder:** Opus: a migration, a rule every listing read must follow across seven features, and a download path for
the buyer that no longer goes through the listing page.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-09 from the todo [deleting a listing deletes its orders](../../todos/deleting-a-listing-deletes-its-orders.md).
After this brief, a seller who deletes a listing somebody ordered only hides it: the buyer keeps the order and the
files, and the seller keeps the sale and the balance. A draft can no longer go live through "Activează" without the
checks the publish button runs.

## Context

Checked against the code on 2026-12-09.

- `DELETE /listings/:id` ([`routes.ts:356`](../../../backend/app/src/features/listings/routes.ts)) calls
  `repo.delete` ([`listings-store.ts:123`](../../../backend/app/src/db/listings-store.ts)), which deletes the row.
  `orders`, `reviews`, `listing_assets`, `downloads`, `listing_images`, `favorites`, `conversations` and `bundle_items`
  all reference `listings(id) ON DELETE CASCADE`, so a paid order, its review and the sale go with it. The seller's
  balance is net on paid orders minus payouts
  ([`payouts/routes.ts:44`](../../../backend/app/src/features/payouts/routes.ts)), so a seller who was paid out is left
  below zero.
- Nothing removes files on a delete: the route deletes rows only, and the files stay on disk under
  `uploads/listings/<id>/` and `assets/listings/<id>/`.
- The buyer downloads from the listing page. Comenzile mele's "Descarcă" and the confirmation page's download button
  are links to `/anunturi/<id>` ([`MyOrdersPage.tsx:88,113`](../../../frontend/src/app/modules/orders/pages/MyOrdersPage.tsx),
  [`OrderConfirmationPage.tsx:142`](../../../frontend/src/app/modules/orders/pages/OrderConfirmationPage.tsx)), where
  `AssetFileList` ([`ListingDetailPage.tsx:33`](../../../frontend/src/app/modules/listings/pages/ListingDetailPage.tsx))
  fetches each file with the bearer token and saves the blob. Once the listing page answers 404, the buyer needs
  another way to the files.
- The seller's earnings list shows titles with no link
  ([`EarningsSection.tsx:56`](../../../frontend/src/app/modules/dashboard/components/EarningsSection.tsx)); the
  `/me/earnings` sales query inner-joins `listings`, so a kept row keeps the sale in it.
- The public profile shows no reviews today; reviews appear only on the listing page, per listing.
- `POST /listings/:id/activate` ([`routes.ts:473`](../../../backend/app/src/features/listings/routes.ts)) checks only the
  owner and the expiry, then `setActive(id, true)`. The Inactive tab of Anunțurile mele lists drafts too, so a draft
  with no file, a three-letter title or a full week goes live from there. The publish route (`routes.ts:376`) checks
  the user's verified email, the details (title 5-200, description 10+, a category), at least one row in
  `listing_assets`, and `countWeeklyListings(userId, id) >= 5`.
- `POST /orders` refuses an inactive listing with 422 "Anunțul nu este activ"
  ([`orders/routes.ts:88`](../../../backend/app/src/features/orders/routes.ts)).
- `getOldestWeeklyListing` (`listings-store.ts:458`) has no caller since brief 37.

## Decisions

All settled, none open.

The owner's call (2026-12-09, "hide"): **hide, don't delete, once a listing has an order.**

The controller's calls (2026-12-09), quoted:

- "Add a `deleted_at` column to listings in a migration. DELETE /listings/:id behaves this way: if the listing has any
  order row, whatever its status, it sets `deleted_at` and `active = 0`. The orders, the reviews, the listing's files
  and the seller's earnings all stay. If it has no orders, it deletes as today. Unsold listings shouldn't keep files on
  a box with no spare disk. Either way the seller sees the same success answer."
- "Every public read answers as if it didn't exist: search, the category and home lists, related listings, the
  seller's public profile listing, and GET /listings/:id (404). The seller's own list, Anunțurile mele, doesn't show it
  either. Every write route answers 404 for it: edit, activate, deactivate, pictures, files and checkout. Reviews stay
  on the seller's profile."
- "A buyer's Comenzile mele keeps the order with the listing's title. The download keeps working for a buyer who paid.
  The seller's sales and earnings keep counting it, and the payouts balance is unchanged. Wherever an order links to the
  listing page, drop the link when the listing is hidden: show the title as plain text, with no dead link. A hidden
  listing keeps its `published_at`, so it still counts toward that week's limit."
- "POST /listings/:id/activate checks what publishing checks. When `published_at` is null, activate runs the same checks
  as the publish route: the details, at least one downloadable file, and the weekly limit with its own id excluded. Move
  those checks into one helper that both routes call. Re-activating a listing that was published before stays as it is
  today, with no weekly check."
- "Tests: route tests for each case, each seen failing first."
- "Update `corpus/wiki/business-rules.md` with the hide rule and the activate rule."
- "Deploy: `node cli.ts piataro all` from vps-deploy. The backend migrates at start."

The builder's technical calls:

- **The column:** `listings.deleted_at TEXT`, nullable, no backfill, in
  `backend/migrations/20261209020000_listings_deleted_at.sql`. A hidden listing is a row with `deleted_at` set.
- **The delete runs in one transaction** (the pattern of `payouts/routes.ts:140`): look for any `orders` row on the
  listing; if there is one, one UPDATE sets `deleted_at = datetime('now')` and `active = 0`; otherwise delete the row as
  today. No child row is deleted on a hide: favorites, conversations, images and bundle items stay. Files stay on disk in
  both branches, as today (see Noticed below).
- **One invariant carries the `active = 1` reads.** A hidden row has `active = 0`, and no route can set `active` on it
  (they all answer 404), so every read that already requires `active = 1` (the public search, featured, related, the
  public profile's counts, the seller summary, the expiry reminders) needs nothing new.
- **Reads that must stop seeing a hidden row** get `deleted_at IS NULL`: `getById` (so every listings, assets and bundles
  route that loads through it answers 404, the owner's `GET /listings/:id` included), `listByOwner`, `search` with
  `user_id` (the query, its count and the FTS SQL), `getSuggestTitles`, `getBundleChildren`, and the direct selects in
  images (3 routes), reviews (`POST` and `GET /listings/:id/reviews`), `GET /users/:id/listings`, `GET /me/favorites`,
  `POST /listings/:id/conversations` and `POST /orders`. `GET /users/me/stats` leaves hidden rows out of its tab counts
  (active, inactive, expired, expiring soon) and keeps them in `weekly_post_count`.
- **Reads that must keep seeing it:** the orders' titles (`listingTitles` in `orders/routes.ts`), the earnings join,
  `countWeeklyListings`, the two download routes, and existing conversations (they already outlive a deactivated
  listing, and the decision does not list them).
- **Routes left as they are:** `DELETE /listings/:id/reviews/mine` (the buyer's own row), `POST /orders/:id/mark-paid`
  (it acts on an order the buyer already holds), and the favorites add and remove routes (they never load the listing).
- **The download on a hidden listing** is allowed only for a signed-in user with a paid order on it or on a bundle that
  holds it (`hasPaidOrder`, `hasBundlePurchaseForChild`); everyone else gets 404. The free-listing and owner shortcuts do
  not apply to a hidden listing, because the price can be edited to free after a sale.
- **The buyer's file list:** `GET /listings/:id/assets` stays public. On a hidden listing it answers the list to a
  signed-in caller allowed to download it (the bearer is read the optional way `GET /listings/:id` reads it today), and
  404 to everyone else. `extractOptionalUserId` (`routes.ts:28`) moves to `plugins/auth.ts` as `optionalUserId(request,
  secret)` so both routes use it.
- **The order carries the flag:** `listing_hidden: boolean` on every order the API returns (`orderSchema`,
  `toOrderResponse`, `listingTitles` returns it with the title).
- **Comenzile mele, on a hidden listing:** the title is plain text. A paid order lists the listing's files (from
  `GET /listings/:id/assets`), each with its own "Descarcă" button that saves the file the way `AssetFileList` does; that
  fetch-and-save moves into the listings service as `saveAssetFile(listingId, assetId, filename)` and `AssetFileList`
  calls it. The confirmation page drops its download link for a hidden listing and keeps "Vezi comenzile mele". No new
  copy: the buttons reuse `orders.list.downloadAction` and `orders.list.downloadActionNamed` with the file name.
- **Activate:** the publish checks move into one helper in `routes.ts`, `assertPublishable(listing, userId)`: the
  verified email, the details, a file, and `countWeeklyListings(userId, id) >= 5` → 429, with the same statuses and
  messages as today. `publish` always calls it; `activate` calls it only when `published_at` is null. A listing
  inserted by raw SQL (`seed-samples`, `seed-dev-mock`) or deactivated before brief 37's migration has a null
  `published_at`, so re-activating it now takes the draft path: it needs its details, a file and a free slot in the week.
  The seeded listings all have a file.
- **`getOldestWeeklyListing`** is deleted if knip reports it unused.

## Steps

1. Tests first, in `backend/app/src/features/listings/routes.test.ts`, through `startTestApp()`, a verified seller and
   buyer, and a priced listing with a real file under `assetsDir`. Order through `POST /orders` and
   `POST /orders/:id/mark-paid`, review through `POST /listings/:id/reviews`, pay out through `POST /me/payouts`:
   - delete with an order hides it: 200 `{}`; the buyer's `GET /orders` still lists the order with its title; the
     review row is there; `/me/earnings` keeps the sale and the balance is 0 (on today's code it goes below zero);
   - delete without orders deletes the row;
   - the buyer's two download routes answer 200 with the file's bytes; another user and the owner get 404; the buyer's
     `GET /listings/:id/assets` lists the file, a signed-out caller gets 404;
   - on a hidden listing: `GET /listings/:id` (signed out, as the buyer, as the owner), related, seller phone, reviews,
     bundle items and assets answer 404; search (plain, by word, by `user_id`), suggestions, `/me/listings` (every tab),
     `/users/:id/listings`, `/me/favorites` and the stats tab counts leave it out; every write route (edit, delete,
     publish, activate, deactivate, renew, images add/reorder/delete, assets add/delete, bundle items, review, new
     conversation, checkout) answers 404, each with a body its schema accepts;
   - activate on a draft with no file answers 422; on a draft with a file over the weekly limit, 429;
   - re-activating a published listing with five published that week answers 200.
   Run them on today's code and see them fail. The 404 sweep needs the hide first: see it fail after step 3 and before
   step 4. The re-activate test passes today; see it fail with the helper's `published_at` condition removed by hand.
2. The migration, `ListingsTable.deleted_at` in `schema.ts`, `ListingRow.deleted_at`.
3. The delete: a store method that hides or deletes in one transaction; the route calls it.
4. `deleted_at IS NULL` on every read in the first list above; `getByIdIncludingHidden` for the download routes and the
   assets list; the download and file-list rule; `optionalUserId` in `plugins/auth.ts`.
5. `listing_hidden` on the order; `assertPublishable`, called by publish and by activate on a draft.
6. Frontend: `Order.listing_hidden`; `saveAssetFile` in `modules/listings/services/listings.ts`, used by
   `AssetFileList`; Comenzile mele's plain title and file list for a hidden listing; the confirmation page's link.
7. A Playwright check in `frontend/e2e/orders.spec.ts`: the dev account's `/comenzi` with `GET /orders` answered
   through `page.route` with the paid order marked `listing_hidden: true` (the dev seed can't hide a listing the demo
   buyer bought): the title is not a link, the file has a "Descarcă" button, and choosing it saves the file.
8. `corpus/wiki/business-rules.md`: the hide rule and the activate rule.

## Files you OWN

`backend/migrations/20261209020000_listings_deleted_at.sql`, `backend/app/src/db/schema.ts`,
`backend/app/src/db/listings-store.ts`, `backend/app/src/db/bundles-store.ts`, `backend/app/src/plugins/auth.ts`, the
`routes.ts` of the listings, assets, images, reviews, orders, users, favorites and messaging features,
`backend/app/src/features/listings/routes.test.ts`, `frontend/src/app/modules/orders/` (the service and both pages),
`frontend/src/app/modules/listings/services/listings.ts`,
`frontend/src/app/modules/listings/pages/ListingDetailPage.tsx`, `frontend/e2e/orders.spec.ts`, and the corpus files.

## Acceptance

- The new route tests failed before the change (or before step 4, or with the condition removed, as step 1 says) and
  pass after.
- `npm run check` exits 0. Playwright: `orders.spec.ts` only (scratch stack, every server stopped).
- A migrated database has `listings.deleted_at`, null on every row.

## Owner steps

`node cli.ts piataro all` from vps-deploy (the backend migrates at start).

## Noticed, not in this brief

- A child listing bought only inside a bundle has no order row of its own, so deleting it still deletes it, and the
  bundle's buyer loses that file.
- Deleting an unsold listing leaves its files on disk, today and after this brief.

## Outcome (2026-12-09)

Built as written, in two code commits (backend, frontend). The migration adds `listings.deleted_at`; a migrated scratch
database has it null on all 46 rows. Seven new route tests failed on the old code on behaviour: the buyer's order list
came back empty after the delete, the row was gone, the download answered 404, the stats dropped the listing from its
week, and activate let three bad drafts go live. The 404 sweep also failed after the hide and before the filters. The
two guards (deleting an unsold listing, re-activating a published one) pass on the old code; each failed with its
condition removed by hand (the hide forced, the `published_at` check dropped: 429). `orders.spec.ts` failed on the old
frontend (two links on the hidden order) and passes. The full check exits 0. The balance below zero on the old code was
not observed: the test stops at the empty order list first. Nothing tests the weekly limit counting a hidden listing; it
holds because `countWeeklyListings` has no `deleted_at` filter.

Differences from the text above:

- `listingTitles` became `orderedListings` (it returns the title and the hidden flag).
- One new string, `orders.list.downloadError`, for a file that fails to save; the listing page logs such a failure only.
- `listings-store.test.ts` builds its own `listings` table; it got the `deleted_at` column (no assertion changed).
- `getAssetDownloadUrl` is no longer exported (its one caller is `saveAssetFile`, beside it).
- `getOldestWeeklyListing` stays: knip checks no class members, so it never reports it (nor `getByUserId`; both have no
  caller).
- The seeded draft with no file ("Șablon în lucru — ciornă") is also expired, so activate stops it at the expiry check.
- The public profile shows no reviews today, so "reviews stay on the seller's profile" is met by the rows staying.

Noticed, not touched: the favorites count and `/me/favorites/ids` still count a hidden listing; a conversation about a
hidden listing links to its 404 page; the first-download email can tell a seller about a listing they deleted; a hidden
bundle's buyer sees only the bundle's own files in Comenzile mele; `PricingCard`'s `downloadAsset` expects JSON from a
route that streams the file; `GET /users/:id/listings` and `GET /listings?user_id=` list a seller's drafts publicly;
the stats' `weekly_post_count` counts `created_at`, not brief 37's published rule; the edit-page todo still says a delete
costs the listing's orders.
