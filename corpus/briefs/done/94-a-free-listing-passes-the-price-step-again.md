# Task 94: A free listing passes the price step again

**Depends on:** none.

**Builder:** Sonnet: one schema and its test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

A seller who marks a listing as free, goes on to the review and comes back can't leave the price step. "Continuă"
answers "Preț
invalid" on a field that is switched off, so there is nothing to correct. The way out is to unmark it, type a price
and mark it again.

The wizard stores a free listing as price 0
(`frontend/src/app/modules/create-listing/components/CreateListingWizard.tsx:123`) and gives
that 0 back to the step. `priceStepSchema` wants a positive number whether or not the listing is free
(`frontend/src/app/modules/create-listing/schemas.ts:10-15`). `locationPriceStepSchema` in the same file has the same
rule, and the edit
page uses it (`frontend/src/app/modules/listings/pages/EditListingPage.tsx:166`), so "Salvează" on the price of a free
listing should
fail there the same way. The wizard was seen on 2026-12-22, the edit page is read in the code.

## Decisions

All settled. None is open.

- **A free listing's price isn't judged.** With "Gratuit" on, whatever number is in the switched-off field is ignored.
  That covers the 0
  and a wrong price that was typed before the switch.
- **Without "Gratuit" nothing changes:** no price asks for one or the switch, and 0, a negative or a broken number
  says "Preț invalid" or
  "Prețul trebuie să fie un număr întreg", in today's words.
- **The two steps share one rule in the file.** They are the same today, and the fault is in both.
- **What is sent stays the same:** 0 for a free listing. The switched-off field still shows it.

## Files you OWN

- `frontend/src/app/modules/create-listing/schemas.ts` and a test beside it
- `frontend/e2e/listing-publish.spec.ts`

## Files you must NOT touch

- `frontend/src/app/modules/create-listing/steps/`, `backend/`

## What to do

1. A failing unit test over a table: free with 0, with no price, with a negative number; not free with the same, and
   with 50.
2. The rule.
3. In the browser test, on a draft that isn't published (the weekly limit counts published ones): mark as free, go on,
   go back, go on
   again. Then the edit page of a free listing: save its price.

## Acceptance

- In a browser the second "Continuă" reaches the review, and the edit page of a free listing saves without an error.
- The request that is sent for a free listing is the same as before the change.
- The other tests of the browser suite that touch the price step pass unchanged.
- `npm run check` exits 0.

## Outcome (2026-12-25)

- The wizard's price step and the edit page share one rule, `priceOrFree` in `create-listing/schemas.ts`. With "Gratuit"
  on, the number in the switched-off field isn't judged, whatever it is. Without it, 0, a negative, a broken number and
  no price answer in the same words as before.
- `schemas.test.ts` holds the table for both steps. In `e2e/listing-publish.spec.ts` a draft marked free goes on to the
  review, back, and on again, then its price is saved on the edit page. Each of the three requests carries
  `{ "price_ron": 0 }`, and the draft stays unpublished.
- The edit page had the fault too, as the brief read in the code: "Salvează modificările" on the price of a free
  listing answered "Preț invalid" and sent nothing.
- Deploy, the owner's: `node cli.ts piataro deploy` from vps-deploy.
