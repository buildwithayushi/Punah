-- Migration 0004: Prevent duplicate open reports and index daily report limit
-- 1. Clean up any existing duplicate open reports (keeping one per pair)
DELETE FROM reports
WHERE status = 'open'
  AND listing_id IS NOT NULL
  AND id NOT IN (
    SELECT MIN(id)
    FROM reports
    WHERE status = 'open' AND listing_id IS NOT NULL
    GROUP BY reporter_id, listing_id
  );

DELETE FROM reports
WHERE status = 'open'
  AND reported_user_id IS NOT NULL
  AND listing_id IS NULL
  AND id NOT IN (
    SELECT MIN(id)
    FROM reports
    WHERE status = 'open' AND reported_user_id IS NOT NULL AND listing_id IS NULL
    GROUP BY reporter_id, reported_user_id
  );

-- 2. Partial UNIQUE indexes guaranteeing at most one open report per target
CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_unique_open_listing
  ON reports (reporter_id, listing_id)
  WHERE status = 'open' AND listing_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_unique_open_user
  ON reports (reporter_id, reported_user_id)
  WHERE status = 'open' AND reported_user_id IS NOT NULL AND listing_id IS NULL;

-- 3. Covering index for 5 reports/day (IST) cap
CREATE INDEX IF NOT EXISTS idx_reports_reporter_created
  ON reports (reporter_id, created_at);
