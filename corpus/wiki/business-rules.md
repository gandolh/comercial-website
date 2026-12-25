---
summary: The enforced marketplace rules (listing rate limit, expiry, the publish requirement, activating a draft, deleting a sold listing, pricing, the platform fee) and where each is checked.
updated: 2026-12-25
---

# Business Rules

Enforced constraints that define how the marketplace operates. All violations are caught in the `services/` layer and returned as `AppError` variants mapped to HTTP status codes.

## Listings

- **Rate limit:** Max **5 listings per 7-day rolling window** per user (free tier). Enforced in `services/listings.ts`.
- **Expiry:** Every listing expires **30 days** after it first goes live. A listing created live starts them at
  creation; a draft starts them at its first publish or activate (brief 68). Expired listings are invisible to buyers from
  that hour: SQL compares through `expiryIs` in `db/listings-store.ts`, never the stored text as it is (brief 59),
  and TypeScript reads it with `storedDate` in `lib/stored-date.ts`, which takes a time without a zone as UTC (brief 93).
- **Price:** never below 0 (422 on create and edit). A missing price means free, so the wizard does not publish
  without an answer. A waiting order takes the listing's price of the moment when the buyer presses the button again;
  a paid order never changes (brief 68). While "Gratuit" is on, the number left in the switched-off price field isn't
  judged, in the wizard and on the edit page (brief 94), and 0 is sent.
- **An expired listing sells nothing** (brief 92): `POST /orders` answers as for one that isn't active (422), also for an
  order that waits, unless the buyer has paid already. Activating a paused one whose 30 days are over answers 409, and
  "Anunțurile mele" says to renew it first.
- **Publish requirement:** A listing cannot be published until ≥1 downloadable asset file is attached. Preview images alone do not satisfy this.
- **Activating a draft** (`POST /listings/:id/activate` on a listing whose `published_at` is null) runs the publish
  route's checks through one helper, `assertPublishable` in `features/listings/routes.ts`: a verified email, the
  details (title 5-200, description 10+, a category), a file, and the weekly limit without the listing itself (429).
  Re-activating a listing published before checks its expiry (brief 39) and that it has a file (brief 91).
- **Deleting a sold listing hides it** (owner, 2026-12-09; brief 39). `DELETE /listings/:id` on a listing with any
  order, whatever its status, sets `listings.deleted_at` and `active = 0` in one transaction; a listing with no order
  is deleted as before. The seller gets `{}` either way. A hidden listing:
  - answers as if it didn't exist: `GET /listings/:id` is 404 (to its owner too), and it is gone from search, the
    category and home lists, related listings, suggestions, bundle contents, the seller's public profile, Anunțurile
    mele and its tab counts, and favorites; every write route on it (edit, delete, publish, activate, deactivate,
    renew, pictures, files, bundle items, a review, a new conversation, checkout) answers 404;
  - keeps its orders (`listing_hidden: true` on each, so Comenzile mele shows the title as plain text and lists the
    files with a download button each), its reviews, its files on disk, the seller's sales and balance, and its
    `published_at`, so it still counts toward that week's limit;
  - lets only a buyer with a paid order on it, or a paid order of a bundle with it in the order's list, list
    (`GET /listings/:id/assets`) and download its files; everyone else, the owner included, gets 404.
  - `getById` in `db/listings-store.ts` leaves hidden rows out; `getByIdIncludingHidden` is for the buyer's files.
  - also hides (not deletes) a child sold only inside a bundle that has an order; leaves favourites (the stats' count
    and `/me/favorites/ids`); marks its conversation `listing_hidden: true` (no link to its page); sends no first-download
    email (brief 40).
- **Bought files stay reachable** (brief 65). Each order carries `listing_open`: active, not expired (compared as
  `datetime(expires_at)`) and not deleted. When it is false, Comenzile mele and the page after paying show the title as
  plain text and list the files under the order, because the listing's page answers 404 to everyone but its seller. A
  file list that fails to load says so and offers a retry.
- **Public lists show published listings only** (brief 40). `GET /users/:id/listings` and `GET /listings?user_id=` give
  anyone but that seller only active, unexpired, unhidden listings, whatever `active` asks for; the seller signed in
  keeps the `active` filter. The stats' `weekly_post_count` is `countWeeklyListings`, the number the publish route enforces.

## Assets (downloadable files)

- **Required for publish:** ≥1 file with a real format (zip, pdf, psd, mp4, etc.) must be uploaded before going live.
- **The last file stays** while the listing is active or has any order, its own or a bundle's (422; brief 91).
- **Max assets per listing:** 10 files.
- **Metadata stored:** `file_format`, `file_size_bytes`, `download_count`, `license_type`.
- **License types:** `personal | commercial | extended`.
- **Download endpoint:** `GET /listings/:id/assets/:asset_id/download` — authenticated users only; records each download.

## Images (preview screenshots)

- Optional; shown on listing page only.
- Max 10 images per listing.
- Uploaded as multipart directly to backend; stored on disk under `data/uploads/listings/<id>/`.
- Do NOT count toward the publish requirement.

## Pricing

- **Currency:** RON only.
- **Optional:** Price may be `null` or 0, both meaning the listing is free (`isFree`, one on the server and one in the
  frontend's `core/lib/formatters.ts`; brief 92).
- **Platform fee: 2.5%** of each paid order (`PLATFORM_FEE_RATE`, `app/src/lib/payout-fee.ts`), rounded to
  the ban half up and recorded on the order when it is paid (`platform_fee_ron`, `seller_net_ron`), so a
  new rate never touches past orders.
- **Payouts are simulated** (`features/payouts/routes.ts`): a seller's balance is their net on paid orders minus
  payouts; a payout takes the whole balance at once, moves no money, and is idempotent per request id.

## Orders, when things happen at once

The [verify-orders skill](../../.claude/skills/verify-orders/SKILL.md) model-checks the way from Buy to the payout, and
`features/orders/orders.replay.test.ts` walks its paths on the real routes (brief 57).

- **Holds:** a buyer has one waiting order for a listing, however many tabs press Buy. The fee and the seller's share are
  counted from the amount on the order. Two payout requests pay the balance out once. The buyer keeps the files of a
  paused, an expired and a deleted listing, and a sold listing keeps a file (brief 91).
- **One order for two presses hangs on the driver:** better-sqlite3 answers in the same turn of the event loop, so no
  other request gets in between the statements of `POST /orders`. Something that waits between them needs a transaction.
- **A checkout that fails leaves the order waiting** (brief 90): the provider's error is logged with the order's id, the
  next press of Buy takes the same order at the price of the moment, and a paid order stays paid. `mark-paid` still takes
  an order with the status `failed`, which older rows can have. The fake provider never fails.

## Users

- **Auth:** JWT + Argon2. `password_hash` stored; plaintext never persisted.
- **Roles:** Seller = buyer = same account type. No role distinction yet.

## Categories (exhaustive)

`grafica`, `sabloane`, `software`, `cod-sursa`, `audio`, `video`, `ebook`, `fonturi`, `documente`, `3d`, `mestesugart`, `invitatii`, `diverse`

> Canonical list is the 13 above (see [digital-pivot-cleanup](digital-pivot-cleanup.md) for the 12-category overhaul; `invitatii` — "Invitații Digitale" — added 2026-05-29 for Romanian event templates: nuntă, botez, cununie, logodnă, majorat, aniversări, sărbători).

## Localization

- Romanian required throughout the UI.
- Correct diacritics: ă â î **ș ț** (comma-below, not cedilla-below ş ţ).

## Open questions

- Premium tier: higher listing limit? How many/week?
- Expiry: should sellers be able to renew manually? Auto-renewal?
- Download limits per buyer per purchase?
- Should `categories` be extended to include `ai-art`, `sabloane-sociale` (social media templates), `modele-3d`?

## See also

- [listing](listing.md) — listing entity and lifecycle
- [asset](asset.md) — downloadable file entity
- [overview](overview.md) — project context
