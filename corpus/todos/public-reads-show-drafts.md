# Public reads show drafts, and brief 39's leftovers

**Status:** promoted

Promoted 2026-12-09 to [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md): every item below except the hidden bundle's buyer. The rest went to [brief 47](../briefs/todo/47-close-the-public-reads-leftovers.md) on 2026-12-11.

Captured 2026-12-09 by brief 39's builder; the first item was confirmed in the code the same day.

- **Anyone can list a seller's drafts.** `GET /users/:id/listings` (`backend/app/src/features/users/routes.ts`) needs
  no sign-in and returns every listing of the user that isn't hidden, drafts and expired ones included, unless the
  caller passes `active`. With `active=false` it returns only the drafts. `GET /listings` takes `user_id` and `active`
  from the query string too (`features/listings/routes.ts`, `repo.search`). The single listing page already refuses
  a draft to anyone but its owner, so these two lists are the gap. A public read should return published, unexpired
  listings only; the seller's own list (Anunțurile mele) has its own signed-in route. Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- **The stats' `weekly_post_count` counts `created_at`** (`features/users/routes.ts`, around line 257), not the
  published rule brief 37 gave the limit, so the dashboard can show a different count from the one the publish route
  enforces. Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- **A listing sold only inside a bundle still hard-deletes.** `deleteOrHide` looks for a direct order only, so the
  bundle's buyers lose that child's files. Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- **Hidden listings still count in favourites:** `/users/me/stats` and `/me/favorites/ids` include them
  (`features/users/routes.ts`, `features/favorites/routes.ts`). Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- **A conversation about a hidden listing links to its 404 page** (`features/messaging/routes.ts`). Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- **The first-download email can name a listing the seller deleted** (`features/assets/routes.ts`). Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- **A hidden bundle's buyer sees only the bundle's own files** in Comenzile mele, not its children's. Promoted: [brief 47](../briefs/todo/47-close-the-public-reads-leftovers.md).
- **`PricingCard`'s `downloadAsset` expects JSON** from a route that streams the file
  (`frontend/src/app/modules/listings/services/listings.ts`). Check whether the listing page's download works today. Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).
- **Unused store methods:** `getOldestWeeklyListing` and `getByUserId` in `backend/app/src/db/listings-store.ts` have
  no caller; knip doesn't check class members here. Promoted: [brief 40](../briefs/done/40-public-reads-show-only-published-listings-and-the-hidden-listings-loose-ends.md).

Found by brief 40's builder, 2026-12-09, promoted 2026-12-11 to [brief 47](../briefs/todo/47-close-the-public-reads-leftovers.md):

- **`GET /listings?active=false` is read as true.** `z.coerce.boolean()` turns the string "false" into true
  (`features/listings/routes.ts`, `ListingFiltersSchema`), so the seller's own "inactive" filter on that route can't
  work. A string enum ("true" | "false") parsed by hand fixes it.
- **The stats' `week_resets_at` still reads `created_at`**, not `published_at` (`features/users/routes.ts`), so the
  reset date can disagree with brief 37's limit.
- **`GET /listings/:id/download` has no caller** in the frontend since brief 40.
