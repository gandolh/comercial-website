# Task 71: Long transfers finish or say so

**Depends on:** none. Task 58 changes the header lines of the same download route: build one after the other.

**Builder:** Sonnet: one setting, one shared upload helper, two messages.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

A large file can arrive cut, on the way up and on the way down, and in most cases nobody is told.

- **A pause of 10 to 20 seconds ends a download.** `backend/app/src/server.ts:15` sets `connectionTimeout` to 10
  seconds, and it counts any silence on the connection. Node sometimes grants one more turn of 10 seconds. Measured
  with a 40 MB file and a phone that stops reading: after 25 seconds 2.6 MB had arrived and the server closed the
  connection, 3 times of 3. A 13 second pause ended it once and passed 4 times. A tunnel or a weak signal is enough.
- **The page doesn't say so.** Both download buttons on the listing page only write to the console
  (`PricingCard.tsx:50-52`, `ListingDetailPage.tsx:54-56`). The comment there says the user is told. The buyer sees
  the button go back to normal.
- **A file over 500 MB is saved cut.** The upload stops at the limit, and the route never checks for that
  (`backend/app/src/features/assets/routes.ts:149`). Measured with the limit lowered to 100,000 bytes and a file of
  300,000: the answer is 200, the size says 100,000, and buyers get a broken archive. Pictures and the profile picture
  have the same hole.
- **Leftovers stay on the disk for good.** An upload that breaks off leaves its part behind (400,000 bytes, no row).
  Deleting a listing nobody bought removes its rows but not its files, and its pictures stay public at their
  addresses.

## Decisions

All settled. None is open.

- **`connectionTimeout` becomes 120 seconds.** `keepAliveTimeout` stays.
- **One helper saves an upload** for the three routes: it writes the stream, and on a break or at the limit it deletes
  the part. At the limit it answers 413 with "Fișierul depășește 500 MB".
- **The files step refuses a file over 500 MB before sending it**, with the same words. The picture step already does
  this at 10 MB.
- **Deleting a listing also deletes its files and pictures**, after the rows are gone, and only when the row is really
  deleted. A sold listing is hidden and keeps everything.
- **A failed download shows the message Comenzile mele already has** (`orders.list.downloadError`), in both places.
- **Files already left behind stay.** No clean-up script.

## Files you OWN

- `backend/app/src/server.ts` (one line), `backend/app/src/lib/storage.ts`
- `features/assets/routes.ts` and `features/images/routes.ts` (the upload), `features/users/routes.ts` (the picture
  upload), the delete route in `features/listings/routes.ts`, and their tests
- `PricingCard.tsx`, the file list in `ListingDetailPage.tsx`, `AssetUploadStep.tsx`, one key in the Romanian locale

## Files you must NOT touch

- The download's headers (task 58), `deleteOrHide`, the 500 MB limit itself

## What to do

1. Let the test app take a lower limit, then write the tests: over the limit, broken off, deleted with and without an
   order. For the download, start the app with the real server options and pause for 25 seconds: a shorter pause
   passes by luck.
2. Write the helper and use it three times.
3. Change the setting and the two messages.

## Acceptance

- A download that pauses for 30 seconds finishes.
- A file over the limit answers 413 and leaves nothing on the disk. So does an upload that breaks off.
- After deleting a listing with no orders its folder is empty and its picture's address answers 404. After deleting a
  sold one the buyer still downloads.
- A failed download shows the message.
- `npm run check` exits 0. Deploy step: the API and the web app, the owner's.

## Outcome (2026-12-22)

- `connectionTimeout` is 120 seconds (`SERVER_TIMEOUTS` in `app.ts`, which `server.ts` spreads).
  `download-pause.test.ts` runs a 40 MB download with those options and a 30 second pause, and takes about 40 seconds;
  with 10 seconds it got 4.7 MB.
- `StorageService.saveUpload(key, stream, record)` serves the three upload routes: it deletes the file when the upload
  breaks off, stops at the limit (413, "Fișierul depășește 500 MB") or the record fails.
- `appendImage` counts inside its transaction, so uploads at once cannot pass ten pictures. The ten-file limit of a
  listing's downloads is still checked outside its insert.
- Deleting a listing removes its files and pictures once the row is gone; a file that cannot be removed is logged.
  A file uploaded in the instant between reading the list and the delete would stay.
- A failed download shows `orders.list.downloadError` from the price card and the file list; the files step refuses a
  file over 500 MB before sending it.
- `buildApp` and `startTestApp` take `maxUploadBytes`, for tests.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro all`.
