-- When the seller last added or deleted one of the listing's files. A paid order shows it when it is later than the
-- payment; NULL on a listing whose files nobody touched since this column exists.
ALTER TABLE listings ADD COLUMN files_updated_at TEXT;
