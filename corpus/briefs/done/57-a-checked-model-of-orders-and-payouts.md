# Task 57: a checked model of orders and payouts, and charts of the main flows

**Depends on:** my-personal-skills task 79 (house-style 1.11.0 and plugin 0.98.0).

**Builder:** Opus: it reads code where the order of steps matters, writes a model of it and judges what a broken rule
costs.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by my-personal-skills after reading this repo's code (its wiki page `state-machines-2026-12-22.md`).
Nothing was run here.

## Context

A buyer presses Buy, the server keeps an order and sends them to pay, and the paid order is their right to download
the file for good. The seller's share comes from the same row. The payment provider is a fake today, so no real money
moves. The answers matter before a real one is connected.

The tests run this code in one order. A model runs it in every order: `create-formal-verification-skill` describes the
steps in TLA+, a small language for this, and its checker, TLC, tries each order and prints the shortest path that
breaks a rule. `statechart` draws a user flow as a checked Mermaid chart. Both come with the personal-skills plugin.
The rules for using them are one page, the house-style skill's `references/state-machines.md`. Read it first.

## Decisions

All settled. None is open.

- **One skill per subsystem:** `verify-orders`, in `.claude/skills/`.
- **"Suspected" means read, not run.** It is a bug once TLC finds the path and a test replays it on the real code. One
  that doesn't happen is written down too, with the reason.
- **A rule that holds is a result.** The model stays, with a second config that breaks the rule, so that a later
  change to the code is checked against it.
- **No product code changes.** Each bug gets its own brief with the path, the harm and a fix the model has already
  passed. Its replay is a test that is expected to fail, so `npm run check` stays green until the fix is in.
- **TLC stays out of `npm run check`,** because it needs Java. `check-models.mjs` goes in: it fails when code changes
  under a model.

## `verify-orders`: orders to payouts

**What can happen at the same time.** Two `POST /orders` for one listing, from two tabs or a double click. A checkout
that fails while another tab's checkout of the same order is paid. A price change between the first try and the
second. A payout asked for while an order turns paid.

**The rules it must keep**

1. A paid order stays paid, and its buyer can always download.
2. A buyer pays at most once for one listing.
3. The amount asked at checkout is the amount on the order, so the fee and the seller's share are counted from what
   was paid.
4. Every paid order is in exactly one payout, or still waiting for one.

**Read first**

- `backend/app/src/features/orders/routes.ts`: `POST /orders`, `POST /orders/:id/mark-paid`
- `backend/app/src/features/orders/service.ts`: `createCheckout`, `hasPaidOrder`, `canDownloadListing`
- `backend/app/src/features/payouts/routes.ts`, `backend/app/src/lib/payout-fee.ts`
- `backend/migrations/20260620020000_orders.sql` and `20261103020000_payout_ledger.sql`: which rules the database
  holds

**Suspected**

1. Two `POST /orders` at once both find no order and both insert a pending one. No unique index stops the second, so
   both can be paid.
2. A pending order is used again at the listing's new price. Checkout asks the new price, `amount_ron` keeps the old
   one, and the fee is counted from the old one.
3. When `createCheckout` fails, the order is set to `failed` by its id alone. If another tab's checkout of that order
   was paid meanwhile, the paid order becomes failed and the buyer loses the download.
4. `mark-paid` refuses only an order that is already paid, so a failed one can become paid.

Two states belong in the model beside the order's: a paused and an expired listing. A buyer keeps the files of both
(task 65), and task 68 changes the price a waiting order is paid at. Build this one after those two, or model the code
as it is that day.

The payouts read well: each request carries its own id and claims its orders in one step. Rule 4 probably holds.

**Where a replay gets in.** `routes.test.ts` beside the routes already drives them.
`vi.spyOn(FakePaymentProvider.prototype, "createCheckout")` holds or fails one checkout while another runs.

## The user flows

`docs/user-flows.md`, one chart for each, 20 arrows or fewer, in the words on the screen. Under each chart: what it
leaves out, and the commit it was read from. The words in the charts are the ones on the screen, so they are Romanian.
The text around the charts is English.

| Flow | Chart these too |
|---|---|
| Sell a file: upload, publish, 30 days on the site | The weekly limit, an expired listing and its renewal |
| Buy and download | Already bought, a free file, a payment that fails, a listing the seller deleted |
| Review a file after buying it | Who may review |
| Take a payout | Nothing to pay out |

## Files you OWN

- `.claude/skills/verify-orders/`
- The replay: `backend/app/src/features/orders/orders.replay.test.ts`
- `docs/user-flows.md`, and its row in `docs/README.md`
- `vendor/house-style/` (the sync writes it) and `check:conventions` in `package.json`
- `corpus/`

## Files you must NOT touch

- Product code, and the tests that are there already
- The migrations: a missing index is a finding, not a fix

## What to do

1. `npm run house-style:sync -- house-style-v1.11.0`, then `npm run check:conventions`. A new finding sits on a line
   with an apostrophe in its text and was always there: fix it in a commit of its own, the one change to product code
   this brief allows. If the tag doesn't exist, stop and tell the owner.
2. Read the files above, then write the skill by `create-formal-verification-skill`. Each step of the model has the
   name of its function. `<Model>.today.cfg` is the code as it is.
3. Write `model.json`: the files the model covers, and for each config `holds` or the rule it breaks. For a rule that
   holds today, add a config that breaks it. `node vendor/house-style/bin/check-models.mjs run` tells whether TLC
   agrees.
4. Replay each path on the real code, in the file named above.
5. For each bug: put the fix in the model, run it again, and file a brief in `corpus/briefs/todo/`.
6. `node vendor/house-style/bin/check-models.mjs sync <skill>`, then add
   `&& node vendor/house-style/bin/check-models.mjs` to the end of `check:conventions`.
7. Draw the flows by the `statechart` skill's `SKILL.md`.
8. In the wiki: a line in `status.md`, and in the page that describes this code what the model says about it.

## Acceptance

- `npm run check` passes.
- `node vendor/house-style/bin/check-models.mjs run` gives the recorded result for every config, and at least one
  config breaks a rule.
- Every suspicion above has an answer: a replay and a brief, or the reason it can't happen.
- With one line changed in a covered file, `check-models.mjs` fails. Undo the line.
- `git diff` shows no change to product code outside step 1.
- Every chart in `docs/user-flows.md` shows on GitHub.

## Owner steps

- Before: merge my-personal-skills' branch, push the tag `house-style-v1.11.0`, update the plugin to 0.98.0.
- Before: Java 11 or later on the machine that builds this (`java -version`). TLC downloads itself.
- After: read what broke, if anything did, and say which fix goes first.

## Outcome (2026-12-23)

- `.claude/skills/verify-orders/`: `Orders.tla` with 19 configs, read from `d06bb2b`, after briefs 58 to 73. The run
  takes about 15 seconds. `check:conventions` ends with `check-models.mjs`. house-style is 1.11.2, not 1.11.0; its
  corrected scanner found nothing new here, so no product code changed.
- `backend/app/src/features/orders/orders.replay.test.ts` walks seven expected failures and four tests that hold on the
  real routes.
- `docs/user-flows.md` has the four charts, 10 to 19 arrows each.

The suspicions:

1. **Two `POST /orders` at once: can't happen today.** Finding and inserting the order are separate statements, but no
   other request gets in between: better-sqlite3 answers at once, and Kysely's promises resolve in the same turn of the
   event loop. 450 tries over real connections and `inject()` made one order each. `today-fake-provider` holds. With
   something that waits between the statements the second order is there (`orders-in-steps`), and a test fails.
2. **A waiting order at the old price: repaired by brief 68.** `today-one-tab` holds, and `old-price`, without the
   repair, breaks.
3. **A failed checkout takes a paid order with it: true.** It needs a provider that can fail, which the fake one can't.
   Three rules break: `today`, `today-second-order`, `today-payout`.
   [Task 90](../todo/90-a-failed-checkout-leaves-the-order-waiting.md).
4. **A failed order can become paid: true, and right on its own.** The payment page of another tab was open all the
   time, so refusing it would leave a buyer who paid with nothing (`half-refuse-failed`). The harm is the second order
   that Buy makes beside the failed one. Task 90 closes that too.

The four rules: 1 breaks through suspicion 3, and also because a sold listing can lose its last file, paused or by two
deletes at once ([task 91](../todo/91-a-sold-listing-keeps-a-file.md)); that one can happen today. 2 breaks only after
a failed checkout. For 3, the fee and the share are counted from the amount on the order in every config of today's
code; that the payment page asks for this amount was checked with one tab only. 4 holds for two requests at once and
breaks only when a paid order becomes failed. The buyer keeps the files of a paused, an expired and a deleted listing
(`today-listing`).

The payouts don't claim orders, as the text above says: a payout takes the balance, which is the sum of the shares less
what was paid out, in one transaction.

Nothing to deploy.
