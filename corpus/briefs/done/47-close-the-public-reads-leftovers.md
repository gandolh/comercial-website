# Task 47: Close the public-reads leftovers

**Depends on:** [46](46-hide-download-on-a-listing-the-viewer-cannot-download.md) (`canDownloadListing` is the one download rule).
**Builder:** Sonnet: four small backend changes with tests, one list in the orders page.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from the four items still open in the todo [public reads show drafts](../../todos/public-reads-show-drafts.md).

## Context

Checked against the code on 2026-12-11; all four still hold.

- **(a)** `GET /orders` (`features/orders/routes.ts`) names the bundle order's own listing only, and the orders page
  (`MyOrdersPage.tsx`) lists files for the order's own listing, and only when it is hidden. A bundle's children never
  show, hidden bundle or not.
- **(b)** `ListingFiltersSchema` has `active: z.coerce.boolean()` (`features/listings/routes.ts`): "false" becomes
  true. No caller sends it: the frontend's list call (`categories/services/listings.ts`) sends neither `active` nor
  `user_id`; only backend tests do.
- **(c)** The stats' `week_resets_at` (`features/users/routes.ts`) took the oldest `created_at` of the last seven days,
  while the publish route's limit counts `published_at` (`countWeeklyListings`).
- **(d)** `GET /listings/:id/download` (`features/assets/routes.ts`) has no frontend or e2e caller; the page uses
  `GET /listings/:id/assets/:asset_id/download`. Only backend tests and wiki pages name it.

## Decisions

All settled, none open.

The controller's calls (2026-12-11), quoted:

- (a) "In Comenzile mele a bundle order lists its children's files exactly when `canDownloadListing` allows each child
  for that buyer (call the shared function, no copy of the rule), whether or not the bundle is hidden."
- (b) "If no caller sends `active` to the public `GET /listings`, remove `active` from that route's schema and query
  (public reads are published-only since brief 40)." No caller does, so it goes.
- (c) "`week_resets_at` uses the same published-at rule as brief 37's weekly limit, through the function the publish
  route already uses (share it, don't copy it)."
- (d) "If neither the frontend nor any e2e spec calls `GET /listings/:id/download`, remove the route and its tests (the
  asset routes stay the download path); update any API doc that lists it."

Builder's calls: `GET /orders` carries `children: [{ listing_id, title }]` (empty unless the order is paid), children
the seller later hid included, since a buyer keeps them; the page lists each child's files with the existing
`HiddenListingFiles`. `countWeeklyListings` and the stats share one `weeklyWindow` query (count and oldest
`published_at`). `getPrimaryAsset` loses its only caller and goes too.

## Steps

1. `children` on the order response, a repository method for a bundle's children with the hidden ones, the page list.
2. Remove `active` from `GET /listings` and from `repo.search`.
3. `weeklyWindow` in the listings store; the stats use it.
4. Remove `GET /listings/:id/download` and `getPrimaryAsset`; move its tests to the asset route; fix the wiki pages.

## Files you OWN

`features/orders/routes.ts` and its test, `db/bundles-store.ts`, `db/listings-store.ts`, `db/assets-store.ts`,
`features/listings/routes.ts` and its test, `features/users/routes.ts`, `features/assets/routes.ts` and its test,
`MyOrdersPage.tsx`, `orders.service.ts`, wiki pages naming the removed route, this brief, the todo, `corpus/log.md`,
`corpus/wiki/status.md`.

## Acceptance

- The new tests (hidden bundle's children listed, `active=false` not read as true, a listing created last month and
  published this week moves the reset date) failed on the old code and pass now.
- `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

`node cli.ts piataro all` from vps-deploy (the API and the page changed).

## Outcome

Done 2026-12-11. `GET /orders` carries `children` (the downloadable ones, by `canDownloadListing`, hidden ones included),
and Comenzile mele lists their files. `GET /listings` no longer takes `active`. `week_resets_at` and the weekly limit share
`weeklyWindow` in the listings store. `GET /listings/:id/download` and `getPrimaryAsset` are gone; the wiki pages name the
asset route. The three new backend tests failed on the old code and pass now. No shot of Comenzile mele (the dev stack
was not started to keep the run light). API and page changed: `node cli.ts piataro all`.
