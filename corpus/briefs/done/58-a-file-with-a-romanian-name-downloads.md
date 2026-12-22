# Task 58: A file with a Romanian name downloads

**Depends on:** none.

**Builder:** Sonnet: one header.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

A buyer downloads a file whose name has Romanian letters.

`backend/app/src/features/assets/routes.ts:263` puts the stored name straight into `Content-Disposition`. Node refuses
letters such as ș, ț and ă in a header (`ERR_INVALID_CHAR`), so the route answers 500 every time. The download is
counted and the seller gets the "first download" mail before that (lines 248-257), so the seller believes the buyer
has the file. Run on 2026-12-22 with a small Fastify app.

## Decisions

All settled. None is open.

- **Send both forms:** `filename="sablon.zip"` with the letters reduced to plain ones, and
  `filename*=UTF-8''%C8%99ablon.zip`. A quote or a backslash in the name is escaped.
- **Count and mail after the headers are set**, so a failure before the first byte counts nothing.
- **The stored name stays as uploaded.**

## Files you OWN

- `backend/app/src/features/assets/routes.ts`, `backend/app/src/features/assets/routes.test.ts`, a small helper in
  `backend/app/src/lib/`

## Files you must NOT touch

- `backend/app/src/features/orders/`

## What to do

1. Test a download of `șablon "final".zip`.
2. Write the helper, use it for every attachment header in the backend, and move the counting.

## Acceptance

- The answer is 200, and both forms decode to the right name.
- `npm run check` exits 0. Deploy step: the backend, the owner's.

## Outcome (2026-12-22)

- `attachmentDisposition` in `lib/content-disposition.ts` builds the header for the one attachment route. A client
  without `filename*` gets `sablon tara.zip` for `șablon țară.zip`; a letter with no plain form becomes `_`.
- The route finds the file and sets the headers before it records the download and mails the seller.
- Checked in Chromium against a scratch server: the app's button and the header both give the whole name, and with
  `filename*` cut off the plain one. The app's button names the file from the listing's data, not from the header.
- A browser sends a `"` in an uploaded file's name as `%22`, and the upload stores it that way. Not changed: the stored
  name stays as uploaded.
- `npm run check` exits 0. Deploy, the owner's: from vps-deploy, `node cli.ts piataro server`.
