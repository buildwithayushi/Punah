-- Migration 0006: Moderation schema (soft delete, suspension, audit log, admin allowlist)
--
-- Server rules to implement later in the admin step:
--   1. Admin-only endpoints must check the session, status = 'active', and role = 'admin' on the server.
--   2. Soft delete only (never hard-delete moderated rows).
--   3. Every moderation action writes a moderation_actions row and sends a notification to the affected user.
--   4. Suspending a user hides their listings, cancels their active reservations (notifying the other party),
--      and deletes all of their sessions.
--   5. Admins can read reservation messages only for reservations that have an open report.

-- 1) Soft-removal columns on listings, requests, reviews, and reservation_messages
ALTER TABLE listings ADD COLUMN removed_at INTEGER;
ALTER TABLE listings ADD COLUMN removed_by TEXT;
ALTER TABLE listings ADD COLUMN removal_reason TEXT;

ALTER TABLE requests ADD COLUMN removed_at INTEGER;
ALTER TABLE requests ADD COLUMN removed_by TEXT;
ALTER TABLE requests ADD COLUMN removal_reason TEXT;

ALTER TABLE reviews ADD COLUMN removed_at INTEGER;
ALTER TABLE reservation_messages ADD COLUMN removed_at INTEGER;

-- 2) Suspension metadata on users (existing status column stays source of truth)
ALTER TABLE users ADD COLUMN suspended_at INTEGER;
ALTER TABLE users ADD COLUMN suspended_by TEXT;
ALTER TABLE users ADD COLUMN suspension_reason TEXT;

-- 3) Resolution metadata on reports
ALTER TABLE reports ADD COLUMN resolved_by TEXT;
ALTER TABLE reports ADD COLUMN resolved_at INTEGER;
ALTER TABLE reports ADD COLUMN resolution TEXT
  CHECK (resolution IS NULL OR resolution IN ('dismissed', 'removed', 'user_suspended'));
ALTER TABLE reports ADD COLUMN review_notes TEXT;

-- 4) Moderation audit log
CREATE TABLE IF NOT EXISTS moderation_actions (
  id          TEXT PRIMARY KEY,
  admin_id    TEXT NOT NULL REFERENCES users (id),
  action      TEXT NOT NULL CHECK (action IN (
                'remove_listing',
                'restore_listing',
                'remove_request',
                'restore_request',
                'suspend_user',
                'unsuspend_user',
                'remove_review',
                'remove_message',
                'dismiss_report'
              )),
  target_type TEXT NOT NULL,
  target_id   TEXT NOT NULL,
  reason      TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_target
  ON moderation_actions (target_type, target_id);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_created
  ON moderation_actions (created_at DESC);

-- 5) Admin email allowlist
-- users.role is set to 'admin' at login ONLY if the user's email exists in this table.
-- No API endpoint may ever change a user's role.
CREATE TABLE IF NOT EXISTS admin_emails (
  email      TEXT PRIMARY KEY COLLATE NOCASE CHECK (email = lower(email)),
  created_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO admin_emails (email, created_at)
VALUES ('ayushi.tiwari.met25@itbhu.ac.in', CAST(strftime('%s', 'now') AS INTEGER) * 1000);

-- 6) Partial feed & search indexes keeping "removed_at IS NULL" queries index-friendly
DROP INDEX IF EXISTS idx_listings_feed;
CREATE INDEX idx_listings_feed
  ON listings (college_id, status, created_at DESC)
  WHERE removed_at IS NULL;

DROP INDEX IF EXISTS idx_listings_category;
CREATE INDEX idx_listings_category
  ON listings (college_id, category_id, status, created_at DESC)
  WHERE removed_at IS NULL;

DROP INDEX IF EXISTS idx_listings_price;
CREATE INDEX idx_listings_price
  ON listings (college_id, status, price)
  WHERE removed_at IS NULL;

DROP INDEX IF EXISTS idx_requests_feed;
CREATE INDEX idx_requests_feed
  ON requests (college_id, status, created_at DESC)
  WHERE removed_at IS NULL;
