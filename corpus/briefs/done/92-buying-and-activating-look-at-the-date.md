# Task 92: Buying and activating look at the listing's date

**Depends on:** 91, which changes Activate and the page Anunțurile mele too. The model of the orders covers the route that
buys, so follow the skill `verify-orders`.

**Builder:** Sonnet: one check on the server, and four small changes on the pages.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 from the hand-back of task 57. The code was read again before filing. Line numbers are from that day.

## Context

1. **An expired listing can still be bought.** `POST /orders` asks whether the listing is active and never looks at its date
   (`backend/app/src/features/orders/routes.ts:152`). A page that was open when the 30 days passed still sells it.
2. **Activating a paused listing whose 30 days are over can't work.** The server answers 409, and Anunțurile mele says
   "Încearcă din nou" (`frontend/src/app/modules/dashboard/pages/MyListingsPage.tsx:65`). Only a renewal helps.
3. **"0 RON" for a free file.** The price card shows "Gratuit" only when there is no price
   (`frontend/src/app/modules/listings/components/PricingCard.tsx:75`), while the wizard can store 0 and the server treats 0 as
   free (`isFree` in `backend/app/src/features/orders/service.ts:38`).
4. **Signing in forgets the listing.** A visitor who presses download, contact or buy goes to `/autentificare` without the
   way back (`PricingCard.tsx:44`, `:61`, `ListingDetailPage.tsx:46`). `SellerCard.tsx:26` does it right with `?next=`.

## Decisions

All settled. None is open.

- **Buying an expired listing answers as for one that isn't active,** 422 with "Anunțul nu este activ", unless the buyer has
  paid for it already: they get `already_paid` as today. An order that waits isn't paid at a new price on an expired listing
  either: the same 422.
- **On a 409, Anunțurile mele says:** "Cele 30 de zile ale anunțului au trecut. Reînnoiește-l din Expirate, apoi activează-l."
  It comes from the status, never from the server's text.
- **Free is the same on the page and on the server:** no price or 0 shows "Gratuit". One function for the frontend, used
  wherever a price is shown. Search for the other places first.
- **Every way to the sign-in from a listing carries `?next=`,** by the function `SellerCard` or `RequireSignIn` uses today, not
  a third way to write it.

## Files you OWN

- `backend/app/src/features/orders/routes.ts` (the check) and its test, `.claude/skills/verify-orders/`
- `MyListingsPage.tsx`, `PricingCard.tsx`, `ListingDetailPage.tsx`, the places that show a price, and their tests

## Files you must NOT touch

- `mark-paid`, the payouts, the migrations

## What to do

1. Tests first: buying after the date with no order, with one that waits and with one that is paid.
2. The check, then the skill: the model has the expired page that still sells written down as left out. Change the model the
   same way and take the sentence out.
3. The three changes on the pages, each with a test.

## Acceptance

- A page left open past the 30 days answers "Anunțul nu este activ", and no order is made.
- A buyer who paid still gets the files.
- After signing in from a listing, the person is on that listing again.
- `npm run check` exits 0. Deploy step: `piataro all`, the owner's.

## Outcome (2026-12-23)

- `POST /orders` refuses an expired listing with 422 "Anunțul nu este activ", after the lookup of a paid order. The
  model buys only from a listing inside its 30 days, and every config gave its recorded result.
- `isFree` (`core/lib/formatters.ts`) decides "Gratuit" on the price card, the listing cards, the bundle contents and
  editor, the wizard's review, the conversation's header and Anunțurile mele. An order's amount and the earnings are
  sums paid, so they stay as numbers.
- The price card, the author card and the file list send a visitor to sign in with `?next=`, through `signInPath`.
- A 409 from Activate shows the sentence above. `e2e/listing-buy.spec.ts` and `e2e/my-listings.spec.ts` cover the pages.
- Deploy, the owner's: `node cli.ts piataro all` from vps-deploy.
