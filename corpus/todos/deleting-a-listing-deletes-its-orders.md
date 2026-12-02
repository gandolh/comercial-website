# Deleting a listing deletes its orders

**Status:** open

Captured 2026-12-02, during brief 34's Sell walk.

When a seller deletes a listing, every order for it goes too: `orders.listing_id` is `REFERENCES listings(id) ON DELETE
CASCADE` (`backend/migrations/20260620020000_orders.sql:8`), and so are its reviews
(`backend/migrations/20260621020000_reviews.sql:7`). A buyer who paid for the file loses the order from Comenzile mele
and the way to download it again, and the sale leaves the seller's earnings with it. The walk deleted only listings
nobody had bought, so nothing broke in it.

The usual fix keeps sold listings: refuse the delete once a listing has a paid order, or mark it deleted and hide it
while its orders and files stay. Either is a persisted-data change (a migration, or a rule the orders and earnings
pages follow), so it is its own brief with an owner call on which one.
