---
summary: Event-template bundles: a listing that sells several child listings at one price, and how buying it grants their downloads, and what a seller may change once it is sold.
updated: 2026-12-23
---

# Event-Template Bundles

A **bundle** is a special listing that groups several existing listings (children) and is sold at a
bundle price. Buying the bundle grants download access to every child listing's assets. The motivating
use case is event packs that pair with the new `invitatii` category — e.g. a **"Pachet Nuntă"** =
invitație + meniu + place cards + plan de masă + mulțumesc.

## Model: bundle = listing + join table

Chosen over a standalone bundle entity so the feature reuses all existing listing / order / download
machinery instead of duplicating it.

- Migration `20260621030000_bundles.sql`: adds `is_bundle INTEGER NOT NULL DEFAULT 0` to `listings`,
  and creates `bundle_items` (bundle_listing_id, child_listing_id, position; PK on the pair; FKs
  ON DELETE CASCADE). Kysely: `is_bundle` on `ListingsTable`, new `BundleItemsTable`.
- `db/bundles-store.ts`: `setBundleItems` (checks and saves the list in one transaction), `getBundleChildren` (as
  listing cards), `hasBundlePurchaseForChild` (JOIN `bundle_items` → `orders` WHERE status='paid'). All of them count
  only children of the bundle's own seller.

## What a bundle may hold, and when it may change

`bundle_items` is also the record of what was sold: a buyer's access is read from it, so the list only grows once
somebody has paid.

| The seller saves | Nobody has paid | Somebody has paid |
|---|---|---|
| a longer list | saved | saved; earlier buyers get the new files too |
| a list without a child it had | saved | 409, with a Romanian sentence the page shows |
| an empty list | the bundle is off (`is_bundle = 0`), the rows go | the bundle is off, the rows stay |

- The children are the seller's own listings, each named once, at most 50. An id that is unknown and an id of somebody
  else's listing get the same 422.
- A bundle can't be inside a bundle: 422, whether the child is a bundle or the listing itself is in one.
- A child the seller deleted after the sale stays in the bundle for its buyers. The seller no longer sees it, so a list
  without it is not a removal.

## Download access (the key wiring)

The download-access check in `features/assets/routes.ts` was extended (via a `canDownloadListing()` helper) to
grant access when, **in order**: the listing is free → the user owns it → the user has a direct paid
order → the user purchased a **bundle** of the same seller that contains this listing as a child. Additive — direct
purchases behave exactly as before. See [digital-asset-commerce](digital-asset-commerce.md) for the order/download base.

## Endpoints

- `POST /listings/:id/bundle-items` — auth + **owner only**; sets the child listing ids by the rules above and marks the
  listing `is_bundle=1`, or `0` on an empty list.
- `GET /listings/:id/bundle-items` — public; returns the child listing cards.
- `ListingDetailResponse` gained `is_bundle: boolean`. Children are fetched via the dedicated endpoint.

## Frontend

- Feature module `frontend/src/app/modules/bundles/` (types, service, hooks, `BundleContents`).
- On the listing detail page, when `isBundle` is true, a `<BundleContents>` section lists the child
  items as cards. i18n `bundles.*` in ro/en.

## Bundle-builder UI (added 2026-05-29)

Children are no longer API-only. `bundles/components/BundleManagerSection.tsx` renders on the listing
**edit page** (`EditListingPage`): the owner toggles "this listing is a bundle", picks child listings
from their own active listings (reuses `useMyListings`, 50 a page with page buttons, excludes the current listing),
and saves via a new `useSetBundleItems` mutation hook wrapping the existing `setBundleItems` service. A
**price-comparison helper** sums the selected children's prices ("Preț individual total") against the
bundle's own price and shows the discount % (warns if the bundle price ≥ the sum). i18n `bundles.edit.*`.
A refused save (409, 422) shows the API's sentence. Switching the bundle on shows the list the API holds, so a sold
bundle that was turned off comes back with its listings ticked, and Save waits until that list has loaded.
The bundle's own listings come first, paused and expired ones marked so, and what is ticked stays ticked, and in the
sum, from one page to the next.

> Integrated manually onto `main` rather than merged: the rebuild branch had forked from a stale base
> and would have reverted the `city`/`is_negotiable` removal. Only the genuinely-new files were taken.

## Open questions / limits

- **No server-side discount enforcement** — bundle price is just the listing's own `price_ron`; the
  discount helper is UI guidance only. No create-listing wizard step (the edit-page surface was the
  must-have; a wizard step was skipped to avoid destabilising the 6-step happy path).

## See also

- [digital-asset-commerce](digital-asset-commerce.md) — orders + download gate the access check extends
- [listing](listing.md) — gains `is_bundle`; bundle is a listing variant
- [product-ideas](product-ideas.md) — event packs as a revenue idea; pairs with the `invitatii` category
