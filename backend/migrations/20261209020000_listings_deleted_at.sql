-- When a listing that has an order was deleted. Such a listing is hidden, not removed, so its orders, reviews, files
-- and the seller's earnings stay; a listing nobody ordered is still deleted outright.
ALTER TABLE listings ADD COLUMN deleted_at TEXT;
