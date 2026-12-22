-- Migration 0002: Reservation abuse-prevention columns and indexes
-- Adds accepted_at / rejected_at timestamps so:
--   * pending holds (accepted_at IS NULL) expire after 24h
--   * accepted holds (accepted_at IS NOT NULL) expire after 48h
--   * rejected/cancelled/expired rows remain countable for 3/item & 3/day (IST) limits

ALTER TABLE reservations ADD COLUMN accepted_at INTEGER;
ALTER TABLE reservations ADD COLUMN rejected_at INTEGER;

CREATE INDEX IF NOT EXISTS idx_reservations_buyer_item
  ON reservations (buyer_id, listing_id);

CREATE INDEX IF NOT EXISTS idx_reservations_buyer_created
  ON reservations (buyer_id, created_at);
