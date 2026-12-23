# Task 91: A sold listing keeps a file

**Depends on:** none.

**Builder:** Sonnet: one check in a transaction, one more on Activate, two sentences.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by task 57. The [verify-orders skill](../../../.claude/skills/verify-orders/SKILL.md) found the paths,
and `backend/app/src/features/orders/orders.replay.test.ts` walks them on the real routes.

## Context

A buyer downloads what they paid for from Comenzile mele with no time limit. The seller may replace the files, and every
buyer gets the new ones (the decision of task 49).

Today a seller can leave a sold listing with no file at all. The buyer is let in and finds nothing.

1. **A paused listing may lose its last file.** `DELETE /listings/:id/assets/:asset_id`
   (`backend/app/src/features/assets/routes.ts`) refuses the last file of an active listing only. Task 49 left drafts
   and paused listings out and did not think of a paused listing that was sold.
2. **Two deletes at once empty an active listing.** The route counts the files, waits for the disk to delete one, then
   deletes the row. Two requests both count two. Over two real connections, 100 tries of 100 ended with no file.
3. **An emptied listing goes live again.** Activate asks a listing that was published before only for its date. A page
   that was open before then still sells it, and there is nothing to download.

## Decisions

All settled. None is open.

- **The last file stays while the listing is active or has any order.** Any status counts, because an order that waits
  can still be paid (`half-file` in the model). An order of a bundle that holds the listing counts too. That is the
  question `deleteOrHide` in `backend/app/src/db/listings-store.ts` asks already: one function for both.
- **The check and the row's deletion are one transaction.** The file leaves the disk after it, as with pictures; a file
  that can't be removed is logged.
- **Activate needs a file,** with the answer publishing gives (422).
- **The sentences.** The files section says "Un anunț publicat sau cumpărat are nevoie de cel puțin un fișier." on a
  422. Anunțurile mele says "Adaugă cel puțin un fișier descărcabil înainte să activezi anunțul." when Activate answers
  422. Both come from the status, never from the server's text (task 50).
- **A draft, and a paused listing nobody ordered, may still be emptied.**
- **Listings that are empty today stay as they are.** The seller adds a file.

## Files you OWN

- `backend/app/src/features/assets/routes.ts` and its test, `backend/app/src/db/assets-store.ts`,
  `backend/app/src/db/listings-store.ts`, `backend/app/src/features/listings/routes.ts` (Activate) and its test
- `frontend/src/app/modules/create-listing/steps/AssetUploadStep.tsx` (the sentence),
  `frontend/src/app/modules/dashboard/pages/MyListingsPage.tsx`
- `backend/app/src/features/orders/orders.replay.test.ts`, `.claude/skills/verify-orders/`

## Files you must NOT touch

- `backend/app/src/features/orders/routes.ts`, `backend/app/src/features/bundles/`, the migrations

## What to do

1. Write the failing tests: a paused listing with a waiting order, one sold inside a bundle, and Activate on an empty
   listing that was published before.
2. Change the two routes and the two pages.
3. Take the `.fails` off the tests of `today-paused` and `today-two-files`.
4. In the skill, follow "When you change the code", step 3: `LastFile = "ordered"` in every `today` config, and one
   config of the old code that still breaks `BuyerCanDownload`.
5. Update `corpus/wiki/listing-lifecycle.md` and `corpus/wiki/business-rules.md`.

## Acceptance

- A listing with an order of any status keeps one file, paused or not, also when two files are deleted at once.
- An empty listing can't be activated, and the page says why.
- `check-models.mjs run verify-orders` gives the recorded result for every config, and `today-paused` and
  `today-two-files` hold.
- `npm run check` exits 0. Deploy step: the API, then the web app, the owner's.

## Outcome (2026-12-23)

- `deleteAssetUnlessNeeded` (`db/assets-store.ts`) checks and deletes in one SQL statement, which takes SQLite's write
  lock before it reads. A transaction of several statements would not work over two connections in one process: the
  second one waits for the lock without letting the first go on. The file leaves the disk after the row.
- `wasOrdered` (`db/listings-store.ts`) is the one question about orders, for `deleteOrHide` and for the file.
- Activate asks a published listing for a file too, after the date (409 first).
- `today-paused` and `today-two-files` hold, and `old-file` is the old code that still breaks `BuyerCanDownload`.
- The pages say the two sentences above; `e2e/my-listings.spec.ts` and `e2e/edit-files.spec.ts` cover them.
- Deploy, the owner's: `node cli.ts piataro all` from vps-deploy.
