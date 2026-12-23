# Task 65: A buyer reaches the files of a paused listing

**Depends on:** none.

**Builder:** Sonnet: one field in the reply and two pages.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

A buyer downloads every file they paid for from Comenzile mele, whatever the seller did with the listing since. The
terms page promises that bought files stay in the account with no time limit.

Today the files disappear from the app when the seller pauses the listing or its 30 days pass. The server still serves
them. But Comenzile mele shows the files only for a deleted listing
(`frontend/src/app/modules/orders/pages/MyOrdersPage.tsx:134`). For any other one "Descarcă" opens the listing's page,
which answers 404 to everyone but the seller (`backend/app/src/features/listings/routes.ts:300-305`). The buyer reads
that the listing wasn't found. The page after paying has the same link (`OrderConfirmationPage.tsx:92`). Run on
2026-12-22: page 404, files 200, download 200, for a paused and for an expired listing.

## Decisions

All settled. None is open.

- **Each order says whether its page can be opened.** `GET /orders` and the order's own route add `listing_open`:
  active, not expired, not deleted. When it is false, the title is plain text and the files are listed under the order
  with their buttons, as for a deleted listing. The page after paying does the same.
- **Expiry is compared with `datetime(expires_at)`**, as task 59 settles it.
- **A file list that fails to load says so**, with "Încearcă din nou". Today `HiddenListingFiles` shows nothing.
- **The listing's own page stays a 404** for everyone but its seller.

## Files you OWN

- `backend/app/src/features/orders/routes.ts`, its reply schemas and its test
- `frontend/src/app/modules/orders/`, two keys in `frontend/public/locales/ro/common.json`

## Files you must NOT touch

- `backend/app/src/features/assets/`, `backend/app/src/features/bundles/`, the money columns of `orders`

## What to do

1. Write the failing tests: `listing_open` for an active, a paused, an expired and a deleted listing.
2. Add the field and change the two pages.
3. Write one e2e on a phone: buy, pause as the seller, download as the buyer.
4. Update `corpus/wiki/business-rules.md`.

## Acceptance

- After the seller pauses the listing, lets it expire or deletes it, the buyer downloads every file from Comenzile
  mele, on a phone.
- With the file list answering 503 the order shows the message, and the button loads the list.
- `npm run check` exits 0. Deploy step: the API, then the web app, the owner's.

## Outcome (2026-12-23)

- `GET /orders`, `GET /orders/:id` and the checkout and mark-paid replies carry `listing_open`: active, not expired
  (`datetime(expires_at)`) and not deleted. The listing's page still answers 404 to everyone but its seller.
- When it is false, Comenzile mele and the page after paying show the title as plain text and list the files under it.
- A file list that fails to load says "Nu am putut încărca fișierele." with "Încearcă din nou".
- `frontend/e2e/bought-files.spec.ts` (phone size): buy, pause as the seller, fail the file list, retry, download from
  both pages. The stub in `orders.spec.ts` now answers `listing_open: false` with `listing_hidden: true`, as the API does.
- `verify-orders`: no action changed (the new field is read only); runs as recorded, then synced.
- `docs/user-flows.md`: the dead end after paying is gone from the chart.
- Deploy, the owner's: `node cli.ts piataro all` from vps-deploy.
