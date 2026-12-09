-- When a listing was first published, for the weekly limit (drafts never count). Rows published before this
-- column existed take their created time; a listing deactivated earlier has no recorded time and stays null.
ALTER TABLE listings ADD COLUMN published_at TEXT;
UPDATE listings SET published_at = created_at WHERE active = 1;
CREATE INDEX listings_published_at_idx ON listings (user_id, published_at);
