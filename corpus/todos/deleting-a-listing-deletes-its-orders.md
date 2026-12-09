# Deleting a listing deletes its orders

**Status:** promoted (brief 39, built and closed 2026-12-09)

> Promoted to [brief 39](../briefs/done/39-deleting-a-sold-listing-hides-it-and-activating-a-draft-checks-what-publishing-checks.md) on 2026-12-09: the owner chose to hide a listing once it has an order.

Captured 2026-12-02, during brief 34's Sell walk.

When a seller deletes a listing, every order for it goes too: `orders.listing_id` is `REFERENCES listings(id) ON DELETE
CASCADE` (`backend/migrations/20260620020000_orders.sql:8`), and so are its reviews
(`backend/migrations/20260621020000_reviews.sql:7`). A buyer who paid for the file loses the order from Comenzile mele
and the way to download it again, and the sale leaves the seller's earnings with it (the balance is summed from paid
orders, `backend/app/src/features/payouts/routes.ts:44`), so a seller who was paid out can be left with a balance below
zero. The walk deleted only listings nobody had bought. To confirm the cascade, a throwaway copy of the walk's database
deleted a bought listing's row through `better-sqlite3` (foreign keys on, as in the API): its 2 orders and 2 reviews
went with it. The delete route removes only the listing's row (`backend/app/src/db/listings-store.ts:121`).

The usual fix keeps sold listings: refuse the delete once a listing has a paid order, or mark it deleted and hide it
while its orders and files stay. Either is a persisted-data change (a migration, or a rule the orders and earnings
pages follow), so it is its own brief with an owner call on which one.
