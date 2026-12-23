# Task 90: A failed checkout leaves the order waiting

**Depends on:** none. Build it before a real payment provider is connected.

**Builder:** Sonnet: one statement goes, and four tests lose their `.fails`.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by task 57. The [verify-orders skill](../../../.claude/skills/verify-orders/SKILL.md) found the paths,
and `backend/app/src/features/orders/orders.replay.test.ts` walks them on the real routes.

## Context

When a payment page can't be opened, the buyer reads that something went wrong and presses Buy again. Nothing else
about their order changes.

Today `POST /orders` also sets the order to `failed`, by its id alone (the `catch` around `createCheckout` in
`backend/app/src/features/orders/routes.ts`). The answer of a provider takes a moment, and the order can be paid in
that moment, because every tab of a buyer shares one waiting order.

1. The buyer presses Buy in two tabs. Both get the same order.
2. They pay in the first tab.
3. The checkout of the second tab fails. The paid order becomes `failed`.

The download answers 403, the sale is gone from the seller's earnings, and a payout made in between leaves the balance
below 0. When the buyer presses Buy again, the server makes a second order and asks for the money a second time.

There is a second path: the checkout of the second tab fails first. Buy then makes another order, while the page of the
first tab is still open, and both can be paid.

The fake provider never fails, so nobody meets this today.

## Decisions

All settled. None is open.

- **The order stays `pending`.** The next press of Buy finds it, gives it the price of the moment and asks for a new
  payment page.
- **Not "fail it only while it waits".** The model runs that too (`half-waiting-fails`): the second path stays open.
- **`mark-paid` goes on taking a `failed` order.** Refusing it leaves a buyer who paid with nothing
  (`half-refuse-failed`). Rows that failed before this fix keep their status.
- **The provider's error is logged** with the order's id. Today it is swallowed.
- **Comenzile mele shows "În așteptare"** for such an order, where it would say "Eșuat". No page changes.
- **No migration.** `failed` stays in the column's list of values.

## Files you OWN

- `backend/app/src/features/orders/routes.ts` (the `catch`), `backend/app/src/features/orders/orders.replay.test.ts`
- `.claude/skills/verify-orders/`

## Files you must NOT touch

- Everything else of the order: the lookup, the price of a waiting order, `mark-paid`
- The migrations

## What to do

1. Take the update out of the `catch` and log the error.
2. Take the `.fails` off the tests of `today`, `today-second-order`, `today-payout` and `half-waiting-fails`.
3. In the skill, follow "When you change the code", step 3: `OnFailure = "stays"` in every `today` config, and one
   config of the old code that still breaks `PaidStaysPaid`.
4. Update the page's lines in `corpus/wiki/business-rules.md`.

## Acceptance

- The five tests of the four paths pass without `.fails`.
- `check-models.mjs run verify-orders` gives the recorded result for every config, and `today-second-order` and
  `today-payout` hold.
- `npm run check` exits 0. Deploy step: the API, the owner's.

## Outcome (2026-12-23)

- The `catch` around `createCheckout` logs the provider's error with the order's id and answers 500. The order stays
  `pending`. A test reads the log line.
- The five replay tests pass without `.fails`. In the model `today`, `today-second-order` and `today-payout` hold, and
  `old-failure` is the old code that still breaks `PaidStaysPaid`.
- No page changed, so none was looked at.
- Deploy, the owner's: `node cli.ts piataro server` from vps-deploy.
