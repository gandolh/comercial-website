-- Cards and lists take the picture at position 0 as the cover. Listings with pictures but none at 0 are renumbered
-- from 0 in their current order. In two passes, because (listing_id, position) is unique.
CREATE TEMP TABLE cover_repair AS
SELECT id, ROW_NUMBER() OVER (PARTITION BY listing_id ORDER BY position) - 1 AS position
FROM listing_images
WHERE listing_id IN (SELECT listing_id FROM listing_images GROUP BY listing_id HAVING SUM(position = 0) = 0);

UPDATE listing_images SET position = -position - 1 WHERE id IN (SELECT id FROM cover_repair);

UPDATE listing_images
SET position = (SELECT position FROM cover_repair WHERE cover_repair.id = listing_images.id)
WHERE id IN (SELECT id FROM cover_repair);

DROP TABLE cover_repair;
