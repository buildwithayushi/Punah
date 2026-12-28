-- Migration 0003: Marketplace security & abuse-prevention hardening
-- Covers:
--   1. Soft deletes for listings (keeps reservations, reports, reviews)
--   2. Buyer confirmation timestamp before reviews unlock
--   3. Per-review 30-day pair rating counting flag
--   4. User reservation-block window after 3 upheld no-show reports
--   5. No-show reports + buyer disputes table
--   6. Covering index for 5 new listings/day (IST) cap

ALTER TABLE listings ADD COLUMN deleted_at INTEGER;
ALTER TABLE listings ADD COLUMN buyer_confirmed_at INTEGER;
ALTER TABLE users ADD COLUMN reserve_blocked_until INTEGER;
ALTER TABLE reviews ADD COLUMN counts_for_rating INTEGER NOT NULL DEFAULT 1 CHECK (counts_for_rating IN (0, 1));

CREATE INDEX IF NOT EXISTS idx_listings_deleted_at
  ON listings (deleted_at, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_listings_seller_created
  ON listings (seller_id, created_at);

CREATE INDEX IF NOT EXISTS idx_reviews_pair_created
  ON reviews (reviewer_id, reviewee_id, created_at DESC);

CREATE TABLE IF NOT EXISTS no_show_reports (
  id             TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL UNIQUE REFERENCES reservations (id) ON DELETE CASCADE,
  listing_id     TEXT NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  reporter_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  buyer_id       TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reason         TEXT NOT NULL DEFAULT 'Buyer did not show up',
  status         TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'disputed', 'upheld', 'dismissed')),
  dispute_note   TEXT,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_no_show_buyer_status
  ON no_show_reports (buyer_id, status);

CREATE INDEX IF NOT EXISTS idx_no_show_status_created
  ON no_show_reports (status, created_at DESC);
