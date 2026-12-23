# Task 70: Every listing of yours can be reached

**Depends on:** none.

**Builder:** Sonnet: the existing pagination on two lists, one query option, one refresh.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

A seller sees only their 12 newest listings. The others are public, but the seller has no way to edit, renew, pause or
delete them.

`GET /me/listings` returns 12 per page, newest first. `MyListingsPage.tsx:51` keeps a page number, but nothing on the
page changes it. Measured with 24 active listings: 12 are shown and there are no page buttons. The limit of 5 new
listings a week gets a seller there in the third week.

Two other places read the same first page.

- **The dashboard's "Anunțuri care expiră curând"** picks from the 12 newest (`DashboardPage.tsx:18`, `:47-53`). The
  ones about to expire are the oldest. In the same test the red line on top said that a listing was about to expire,
  and the section with its renew button was missing.
- **The bundle editor** offers only the 12 newest active listings (`BundleManagerSection.tsx:33`). An item that is
  older, paused or expired stays in the bundle, but it can't be seen or taken out.

And right after publishing, "Anunțurile mele" can say "Niciun anunț" for 30 seconds, because the wizard doesn't
refresh that list.

## Decisions

All settled. None is open.

- **`MyListingsPage` gets the `Pagination` component** the search page uses, from `modules/categories/components/`
  (there is an unused one with the same name in `core/components/ui/`). When the last listing of a page is deleted, it
  goes to the page before.
- **`GET /me/listings` accepts `expiring_days`** (1 to 30): active listings that expire within that many days, soonest
  first. The dashboard asks for 7.
- **The red line still counts 3 days** and gets a plural form. Today it says "Ai 2 anunț care expiră".
- **The bundle editor asks for 50 a page and shows the same pagination.** The chosen items come first, whatever their
  state, with "Pus pe pauză" or "Expirat" next to the title.
- **Publishing refreshes everything under `["me"]`.**

## Files you OWN

- `frontend/src/app/modules/dashboard/`, `frontend/src/app/modules/bundles/components/BundleManagerSection.tsx`
- The publish mutation in `CreateListingWizard.tsx`
- `listByOwner` in `backend/app/src/db/listings-store.ts`, the `/me/listings` route and its test, a few keys in the
  Romanian locale

## Files you must NOT touch

- `backend/app/src/features/bundles/`, `Pagination.tsx`

## What to do

1. Add the option to the route with a test, including the order.
2. Add the pagination to the two lists and change the dashboard's query.
3. Write an e2e with 24 listings on a phone.

## Acceptance

- With 24 active listings each can be opened for editing from "Anunțurile mele".
- Every listing the red line counts is in the section under it, with its renew button.
- A paused item can be seen in its bundle, and taken out while the bundle's rules allow it.
- A published listing is in the list at once.
- `npm run check` exits 0. Deploy step: the API and the web app, the owner's.

## Outcome (2026-12-23)

- `GET /me/listings` takes `expiring_days` (1 to 30): live listings that expire within that many days, soonest first,
  compared through `expiryIs`. It sets `active` and `expired` aside.
- "Anunțurile mele" has the search page's page buttons, 12 to a page. When a page empties (delete, pause, renew) it goes
  to the page before. A page that waits for the network shows placeholders.
- The dashboard asks for 7 days, 50 at most, so what the red line counts (3 days) is under it. The line has Romanian and
  English plural forms.
- The bundle editor shows the bundle's own listings first, paused and expired ones marked, then those ticked on another
  page, then 50 live ones to a page. What is ticked stays ticked and stays in the sum. Categories show their names. A
  page that waits for the network shows placeholders, and one that fails says so.
- Publishing refreshes everything under `["me"]`.
- Tests: the route's in `listings/routes.test.ts`, and `e2e/my-listings.spec.ts` on a 390 px screen. The spec stands in
  for `/me/listings` to have 24 listings, because the weekly limit keeps a seller from publishing that many at once; a
  walk with 24 rows in a scratch database opened each one's editor.
- Deploy, the owner's: `node cli.ts piataro all` from vps-deploy.
