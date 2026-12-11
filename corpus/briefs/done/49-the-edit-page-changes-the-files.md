# Task 49: The edit page changes the files, and buyers see "Fișiere actualizate"

**Depends on:** nothing.
**Builder:** Sonnet: one migration, two small route changes, one page section, one order line, tests.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Promoted 2026-12-11 from the todo [the edit page cannot change the files](../../todos/the-edit-page-cannot-change-the-files.md).

## Context

Checked against the code on 2026-12-11.

- The edit page (`frontend/src/app/modules/listings/pages/EditListingPage.tsx`) has sections for details, photos and
  location/price, then the bundle manager. It has no files section. A seller who uploaded the wrong file deletes the
  listing, which loses its orders too.
- The create wizard's files step (`frontend/src/app/modules/create-listing/steps/AssetUploadStep.tsx`) already
  uploads, lists and deletes files. It takes `listingId`, `assets`, `onAssetsChange` and `hideFooter`, so it can sit on
  another page without its Back and Continue buttons. The page's query returns `listing.assets` (the detail response).
- `POST /listings/:id/assets` and `DELETE /listings/:id/assets/:asset_id`
  (`backend/app/src/features/assets/routes.ts`) check only that the caller owns the listing (`getById`, so a hidden
  listing is refused). They work on a published listing today. The upload caps a listing at 10 files.
- Buyers download through `GET /listings/:id/assets/:asset_id/download` (`assets/routes.ts`, after `assertCanDownload`).
  It reads the listing's current `listing_assets` rows, so a replaced file reaches past buyers with no change.
- Publishing needs at least one file (`features/listings/routes.ts:122`). Nothing stops a seller deleting the last file
  of a published listing.
- Where the date can come from. `listings.updated_at` moves on every price or text edit. `listing_assets.created_at`
  only records uploads, not deletions, and the first upload at creation looks like an update. Neither is right, so a
  new column is needed: **this brief needs a migration**. The migrations are plain `.sql` files in `backend/migrations`
  (newest `20261209020000_listings_deleted_at.sql`), run by `runMigrations` in `backend/app/src/db/migrator.ts`.
- `paid_at` on orders is written as an ISO string (`new Date().toISOString()`, `features/orders/routes.ts:269`); the
  seeds write `datetime('now')` style text (`2026-12-11 10:00:00`, UTC, no zone). Compare dates after parsing both
  into a `Date`, reading the seeds' form as UTC.

## Decisions

All settled, none open.

The owner, 2026-12-11: "New files for all". The seller replaces the files on the edit page, and past buyers download
the new files, as on Etsy and Gumroad. The buyer's order shows "Fișiere actualizate pe <date>". Mail is retired
(2026-12-10), so no email to buyers. Rejected by the owner: per-order file versions, and locking the files after the
first sale. Recorded in [decisions.md](../../wiki/decisions.md) because replaced files are gone for past buyers and
that is hard to reverse.

The controller's calls, from the code above:

- **The date is a new column**, `listings.files_updated_at` (TEXT, nullable, no backfill, so old listings show no
  line). Migration `20261211010000_listings_files_updated_at.sql`: `ALTER TABLE listings ADD COLUMN files_updated_at TEXT;`
  with a one-line comment in the file's style. Add the field to `ListingsTable` in `backend/app/src/db/schema.ts`.
- **Who writes it.** Both asset routes (upload and delete) set it to `new Date().toISOString()` after they succeed,
  through one helper in the assets store (`touchFilesUpdatedAt(listingId)`), not inline twice. Uploads and deletes
  while the listing is still a draft write it too; that does no harm, because the order line (next point) shows only
  when the date is after the order was paid.
- **The order line.** `GET /orders` adds `files_updated_at: string | null` to each order. It is the later of the
  order's own listing's `files_updated_at` and, for a bundle order, the `files_updated_at` of the children already
  listed in `children`, and it is `null` unless the order is `paid` and the date is later than `paid_at`. The
  orders page (`MyOrdersPage.tsx`) shows, inside a paid order's card, the line `Fișiere actualizate pe 14 decembrie
  2026` (the same `toLocaleDateString("ro-RO", ...)` shape the card's own date uses, line 98), from a new locale key
  `orders.list.filesUpdated` with `{{date}}`. It is plain text, not a badge, and nothing else on the card changes.
- **The last file stays.** `DELETE /listings/:id/assets/:asset_id` answers 422 `Un anunț publicat are nevoie de cel
  puțin un fișier` when the listing is active and the file is its only one (the same rule as publishing,
  `features/listings/routes.ts:122`). The seller replaces a file by adding the new one, then deleting the old. A draft
  or paused listing may still be emptied. The files section never shows the server's text raw (brief 50's rule); the step already
  has its own Romanian line for a failed delete, and a 422 on delete shows the sentence above through a local mapping
  of the status, not the response body.
- **The edit page section.** A fourth section, "Fișiere", after "Fotografii", in the same card style
  (`SECTION_TITLE` + `SECTION_RULE` over a bordered card, new key `edit.sections.files`), holding `AssetUploadStep`
  with `hideFooter`. The step gets an optional prop `showHeading` (default `true`); the edit page passes `false`, because
  the section already has its title. The step's `assets` come from `listing.assets`, and `onAssetsChange` refetches the
  page's listing query (`refetch`, already in the page). The step's own errors stay inside it. After a successful
  upload or delete the page does not toast: the step announces it to screen readers already.
- `ListingAsset` on the frontend has no `createdAt`; nothing here needs it, so leave the type alone.
- No change to the create wizard, to the download routes, to the seller-side listing page, or to the Help page except
  where it names the file rules (grep `AjutorPage.tsx` for "fișier"; fix a line only if it now says something false).

## Steps

1. Migration, schema field, `touchFilesUpdatedAt` in the assets store, called by the two routes; the last-file rule on
   delete.
2. `files_updated_at` on the order response (schema in `orders/routes.ts`, the later-of rule next to
   `downloadableChildren`), `orders.service.ts` type, the line in `MyOrdersPage.tsx`, the locale key.
3. The files section on `EditListingPage.tsx`, the `showHeading` prop, the locale key.
4. Backend tests in `assets/routes.test.ts` and `orders/routes.test.ts`; one e2e spec.
5. Wiki: the decision, `wiki/status.md` line, `corpus/log.md`; close the todo.

## Files you OWN

`backend/migrations/20261211010000_listings_files_updated_at.sql`, `backend/app/src/db/schema.ts`,
`db/assets-store.ts`, `features/assets/routes.ts` and its test, `features/orders/routes.ts` and its test,
`EditListingPage.tsx`, `AssetUploadStep.tsx`, `MyOrdersPage.tsx`, `orders.service.ts`,
`frontend/public/locales/ro/common.json` (the two new keys; the English locale is dead, `ai-tells.md`, so it gets none), one new spec
`frontend/e2e/edit-files.spec.ts`, `AjutorPage.tsx` only as above, this brief, the todo, `corpus/log.md`,
`corpus/wiki/status.md`, `corpus/wiki/listing-lifecycle.md` (one line on replacing files).

## Acceptance

- [ ] A seller uploads a file on the edit page and deletes the old one; a buyer who paid before the change downloads
      the new file through the same download route. A backend test covers this (order made, files replaced, download
      returns the new file's bytes), and it failed before the change.
- [ ] Deleting the only file of an active listing answers 422 with the sentence above and leaves the file; the same on
      a draft succeeds. Tests for both.
- [ ] `files_updated_at` is set by upload and by delete and is `null` on a listing nobody touched.
- [ ] `GET /orders` carries `files_updated_at`: `null` for an unpaid order, for an order paid after the last change, and
      for old rows; the date for a paid order whose listing's files changed afterwards; the later child date for a
      bundle order. Tests cover each (a date given as `datetime('now')` text and as an ISO string both compare right).
- [ ] The e2e spec: on the edit page the Fișiere section lists the files, adds one and deletes one; Comenzile mele
      shows `Fișiere actualizate pe …` for a paid order after that change and not before. It runs at 390 and 1280 wide
      and leaves no horizontal overflow on the edit page.
- [ ] `npm run check` exits 0; `bash corpus/lint.sh` exits 0.
- [ ] Shots of the edit page's files section and of the order card at 390 and 1280, light and dark.

## Owner steps

`node cli.ts piataro all` from vps-deploy: the API (a migration runs on start) and the page both change. The migration adds one nullable column, so a rollback to the previous
image still starts.

## Outcome (2026-12-11)

Built in 7543b71 (the API) and cb4152c (the page), Ready for deploy, as decided. Notes:

- **One addition.** The listing page shows the format and size kept on the listing row, which only the first upload wrote.
  After a replacement they would have described the deleted file, so deleting the first file now takes them from the
  file that is first after it. A test covers it.
- **Dates.** `paid_at` text with no zone is read as UTC; a paid order with no `paid_at` shows no line.
- **`reorder-pictures.spec.ts`** looked for the page's only file input; there are two now, so it asks for the picture one.
- `edit-files.spec.ts` needs a freshly seeded database: the seller's change stays in it.
- The Help page says nothing false about files; it was left alone.
- **Found, not changed:** re-activating a listing that was published before checks only its expiry, so a seller can pause
  it, delete every file and activate it again with none. It is noted in
  [listing-lifecycle](../../wiki/listing-lifecycle.md).
