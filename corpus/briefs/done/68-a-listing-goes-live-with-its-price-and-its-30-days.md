# Task 68: A listing goes live with its price and its 30 days

**Depends on:** none. 71 changes `PricingCard.tsx` and the file list, not the condition named here. 65 changes
`features/orders/routes.ts` too: build one after the other.

**Builder:** Sonnet: the wizard's saves, one condition on the listing page, three server rules.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

The steps from draft to published can lose the price, the public days or the Buy button.

- **A lost price means free.** The wizard sends the price and moves on at once (`CreateListingWizard.tsx:128-137`). If
  that request fails, a message says so, but the last step opens, shows "Gratuit", and "Publică anunțul" works. A
  missing price means free, so anyone can download the file. The title and description step does the same
  (`:112-122`).
- **An old draft is published but nobody sees it.** The 30 days start when the draft is created
  (`backend/app/src/db/listings-store.ts:75-87`). Publishing a draft that is 32 days old answers 200 and the page says
  "Anunțul a fost publicat", but its public page is a 404. "Activează" on it answers 409.
- **The server accepts a negative price.** `PATCH` with `-5` answers 200, and the file is then free.
- **An unfinished order keeps the old price.** A buyer starts an order at 50 RON and leaves. The seller lowers the
  price to 10. The buyer comes back, sees 10 on the page, buys, and the order and the seller's earnings say 50
  (`backend/app/src/features/orders/routes.ts:184-185` reuses the waiting order as it is). A raised price goes wrong
  the other way.
- **A file with no extension can't be bought.** The listing page decides from `fileFormat` whether there is anything
  to sell (`ListingDetailPage.tsx:182-184`). A file named `LICENSE` has an empty format, so the page has no Buy button
  and no file list.

## Decisions

All settled. None is open.

- **Each step waits for its save.** The button shows its loading state. When the save fails, the step stays open with
  its values and the message that exists today.
- **The last step can't publish without an answer about the price.** With no price and no "gratuit" it goes back to
  the price step. The server keeps reading a missing price as free.
- **The first publish starts the 30 days**, for "Publică" and for "Activează" on a draft. Activating a listing that
  was public before still checks only its expiry (brief 39).
- **The server refuses a price below 0** with 422, on create and on edit.
- **A waiting order takes the listing's price of the moment** when the buyer presses the button again. A paid order
  never changes.
- **A listing with files is something to buy.** The page asks for `assets.length > 0`. The "Format" line is left out
  when the format is empty.

## Files you OWN

- `frontend/src/app/modules/create-listing/components/CreateListingWizard.tsx` and the steps `PriceStep.tsx`,
  `DetailsStep.tsx`, `ReviewStep.tsx`
- `ListingDetailPage.tsx` (only `isDigitalAsset`)
- `backend/app/src/features/listings/routes.ts` (the price schemas, publish, activate), `features/orders/routes.ts`
  (the waiting order), their tests, one e2e spec

## Files you must NOT touch

- The renew route, the weekly limit, `backend/app/src/features/assets/`

## What to do

1. Write the server tests: an old draft published and activated, a negative price on both routes, a price changed
   under a waiting order.
2. Write an e2e that fails the price save once, and one with a file named `LICENSE`.
3. Make the changes, then correct the 30 days line in `corpus/wiki/business-rules.md`.

## Acceptance

- With the price request blocked, the wizard stays on the price step and nothing is published.
- A 32 day old draft is public after publishing and expires 30 days later.
- After the price goes from 50 to 10, a waiting order is paid at 10.
- The file with no extension can be bought and downloaded.
- `npm run check` exits 0. Deploy step: the API and the web app, the owner's.

## Outcome (2026-12-22)

- The wizard leaves a step only when its save is answered (category, title and description, price); a failed save keeps
  the step and its values. Publishing with no price goes back to the price step.
- `goLive` in `features/listings/routes.ts` starts the 30 days at a draft's first publish or activate. Activating a
  draft no longer checks its old expiry.
- `price_ron` below 0 is 422 on create and edit. A waiting order is repriced from the listing.
- The listing page sells a listing that has files (`assets.length > 0`).
- Tests: three server tests; `frontend/e2e/listing-publish.spec.ts` (needs a freshly seeded database). The full `npm run check`
  ran after brief 59; its outcome note says how it ended.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro all`.
