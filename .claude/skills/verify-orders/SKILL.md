---
name: verify-orders
description: Model-checks an order from Buy to the seller's payout, so that a paid order stays paid, a buyer pays once and keeps the files, and each order is paid out once. Use before and after a change to backend/app/src/features/orders/, features/payouts/routes.ts, the file deletion in features/assets/routes.ts, or how a listing is priced, paused, activated or deleted, before a real payment provider is connected, and when check-models.mjs says verify-orders failed.
---

# Verify orders and payouts

`POST /orders` keeps an order and sends the buyer to a payment page. `POST /orders/:id/mark-paid` makes it paid, and the
paid order is the buyer's right to the files and the seller's share. `Orders.tla` describes those steps, and TLC tries
them in every order: up to three tabs, a price that changes, a checkout that fails, two payout requests, and a seller
who pauses, deletes or empties the listing.

| Rule | In words | The harm when it breaks |
|---|---|---|
| `PaidStaysPaid` | A paid order stays paid | The buyer loses what they paid for, and the seller the sale |
| `BuyerCanDownload` | A buyer who paid is let in, and there is a file | The same |
| `PaysOnce` | A buyer pays at most once for one listing | They pay twice for the same files |
| `FeeFromTheAmount` | The fee and the seller's share are counted from the amount on the order | The seller gets too little or too much, and the ledger doesn't add up |
| `AskedIsTheAmount` | The payment page asks for the amount on the order | As above |
| `OnePayoutPerOrder` | A paid order is in one payout or waits for one, and a payout holds nothing else | The seller is paid twice, or the next sale fills a hole |

## What holds

Each path is a test in `backend/app/src/features/orders/orders.replay.test.ts`. A new finding is marked `it.fails` there
until its brief is built.

`mark-paid` takes a failed order, because the payment page of another tab can be open: refusing it leaves a buyer who
paid with nothing (`half-refuse-failed`). Failing only an order that still waits isn't enough either: Buy makes a second
order beside the open page, and both get paid (`half-waiting-fails`).

| Config | What it says | Without the part that keeps it |
|---|---|---|
| `today`, `today-second-order`, `today-payout` | A checkout that fails changes nothing: the order goes on waiting, the next press of Buy finds it, and a paid order stays paid, since [brief 90](../../../corpus/briefs/done/90-a-failed-checkout-leaves-the-order-waiting.md) | `old-failure` |
| `today-fake-provider` | With a provider that never fails, `PaidStaysPaid`, `BuyerCanDownload`, `PaysOnce`, `FeeFromTheAmount` and `OnePayoutPerOrder` hold in three tabs, with three prices and two payouts | `orders-in-steps`, `mark-paid-in-steps`, `payout-in-steps` |
| `today-one-tab` | The payment page asks for the amount on the order, since [brief 68](../../../corpus/briefs/done/68-a-listing-goes-live-with-its-price-and-its-30-days.md) | `old-price` |
| `today-listing` | The buyer keeps the files of a paused, an expired and a deleted listing, since [brief 39](../../../corpus/briefs/done/39-deleting-a-sold-listing-hides-it-and-activating-a-draft-checks-what-publishing-checks.md) | `old-delete` |
| `today-paused`, `today-two-files` | A sold listing keeps a file, paused or not, also when two files are deleted at once, since [brief 91](../../../corpus/briefs/done/91-a-sold-listing-keeps-a-file.md). Counting paid orders only isn't enough, because an order that waits can still be paid (`half-file`) | `old-file` |

**Two presses of Buy at once make one order, and that hangs on the database driver.** `POST /orders` looks for an order
and inserts one in separate statements, with no transaction and no unique index. No other request gets in between,
because better-sqlite3 answers at once and Kysely's promises resolve in the same turn of the event loop. The same holds
for `mark-paid`. It stops holding on the day something between the statements really waits: a call to another service, a
file, a database on the network, or a second process on the same database. Put the statements in one transaction then
(`orders-in-steps`, `mark-paid-in-steps`). Two requests without a body in one packet on one connection do share a turn.
A browser never sends that, but two `inject()` calls in a test do.

## Run it

```sh
node vendor/house-style/bin/check-models.mjs run verify-orders
cd backend && npx vitest run app/src/features/orders/orders.replay.test.ts
```

The first needs Java 11 or later and takes under a minute. It downloads TLC once. The second needs nothing.

## When you change the code

1. Change `Orders.tla` the same way. Each action's comment names its route. One action is what the server does until it
   waits for the provider, the disk or the next request. An `await` of a query is not such a wait.
2. Run both commands. Read a broken rule's path with `/statechart`, then find each of its steps in the code. If a step
   can't happen there, the model is wrong. If every step can, it is a bug: add its replay.
3. A finding that gets built turns its `today` configs to `holds` in `model.json`. Keep one config of the old code that
   still breaks the rule, under a name without `today`, take the `.fails` off the replays, and point the brief's link at
   `done/`.
4. `node vendor/house-style/bin/check-models.mjs sync verify-orders` records the files' contents, once every run gives
   its recorded result. Run it only after steps 1 and 2. Of `features/listings/routes.ts` only the price, pause,
   activate and delete routes are in the model, and of `db/listings-store.ts` only `deleteOrHide` and `wasOrdered`. For a change anywhere
   else in those two, this step is enough.

## What it covers, and what it doesn't

- One buyer and one listing. Up to three tabs, four presses of Buy, three prices, two files and two payout requests.
- `AskedIsTheAmount` was checked with one tab only.
- An order has one payment page, as with the fake provider (`fake_ref_<order id>`). A provider that opens a new page for
  each checkout needs a look at this model first.
- `mark-paid` stands for the payment. Who may call it, and what a real provider's confirmation looks like, are left out.
- A share is written as the amount it is counted from. The 2.5% and its rounding are in `payouts/routes.test.ts`.
- `Files` counts the rows. The seller may replace a file for every buyer (the decision of brief 49), and uploads are
  left out, because they only add.
- Bundles are left out: their orders, and who may download what is in one.
- `POST /orders` doesn't look at `expires_at`, so a page that was open when the 30 days passed still sells. The model
  has it so, and no rule here speaks of it.
- A server that stops between two steps is left out: an order that waits is found again by the next press.
