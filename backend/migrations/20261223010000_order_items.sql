-- The listings that an order of a bundle pays for, as the bundle held them when the buyer pressed Buy. An order of a
-- single listing has no rows. A listing in somebody's order is hidden when its seller deletes it, so it has no cascade.
-- Every order from before this table, whatever its status, takes the listings that its bundle holds now, those of the
-- bundle's own seller only.
CREATE TABLE order_items (
    order_id    TEXT     NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    listing_id  TEXT     NOT NULL REFERENCES listings(id),
    position    INTEGER  NOT NULL,
    PRIMARY KEY (order_id, listing_id)
);

CREATE INDEX order_items_listing_idx ON order_items (listing_id);

INSERT INTO order_items (order_id, listing_id, position)
SELECT orders.id, child.id, bundle_items.position
FROM orders
JOIN listings AS bundle ON bundle.id = orders.listing_id
JOIN bundle_items ON bundle_items.bundle_listing_id = bundle.id
JOIN listings AS child ON child.id = bundle_items.child_listing_id AND child.user_id = bundle.user_id;
