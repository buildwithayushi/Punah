-- SpotDeal D1 Initial Schema
-- Plain SQLite SQL for Cloudflare D1.
-- Conventions:
--   * IDs are TEXT (crypto.randomUUID() generated in the Worker)
--   * Timestamps are INTEGER (Unix epoch milliseconds)
--   * Booleans are INTEGER (0 or 1)
--   * Every lookup/filter/join path is backed by an index to stay inside D1 free-tier read budgets

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- 1) Reference tables
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS colleges (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  short_name   TEXT,
  email_domain TEXT NOT NULL UNIQUE,
  city         TEXT,
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS hostels (
  id            TEXT PRIMARY KEY,
  college_id    TEXT NOT NULL REFERENCES colleges (id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  type          TEXT NOT NULL CHECK (type IN ('girls', 'boys', 'other')),
  display_order INTEGER NOT NULL DEFAULT 0,
  needs_review  INTEGER NOT NULL DEFAULT 1 CHECK (needs_review IN (0, 1)),
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at    INTEGER NOT NULL,
  UNIQUE (college_id, name)
);

CREATE INDEX IF NOT EXISTS idx_hostels_college_order
  ON hostels (college_id, is_active, display_order);

CREATE TABLE IF NOT EXISTS dept_codes (
  code         TEXT PRIMARY KEY,
  full_name    TEXT NOT NULL,
  needs_review INTEGER NOT NULL DEFAULT 1 CHECK (needs_review IN (0, 1))
);

CREATE TABLE IF NOT EXISTS categories (
  id         TEXT PRIMARY KEY,
  college_id TEXT NOT NULL REFERENCES colleges (id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  slug       TEXT NOT NULL,
  position   INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  UNIQUE (college_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_categories_college_pos
  ON categories (college_id, position);

-- ---------------------------------------------------------------------------
-- 2) Identity & auth
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  college_id      TEXT NOT NULL REFERENCES colleges (id),
  email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name            TEXT NOT NULL,
  avatar_url      TEXT,
  department      TEXT REFERENCES dept_codes (code),
  batch_year      INTEGER,
  hostel_id       TEXT REFERENCES hostels (id) ON DELETE SET NULL,
  whatsapp_number TEXT,
  role            TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  is_test_user    INTEGER NOT NULL DEFAULT 0 CHECK (is_test_user IN (0, 1)),
  created_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_college_status
  ON users (college_id, status);

CREATE INDEX IF NOT EXISTS idx_users_hostel
  ON users (hostel_id);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user
  ON sessions (user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expires
  ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS email_allowlist (
  email      TEXT PRIMARY KEY COLLATE NOCASE,
  note       TEXT,
  created_at INTEGER NOT NULL
);

-- ---------------------------------------------------------------------------
-- 3) Listings & media
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS listings (
  id                TEXT PRIMARY KEY,
  college_id        TEXT NOT NULL REFERENCES colleges (id),
  seller_id         TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  category_id       TEXT REFERENCES categories (id) ON DELETE SET NULL,
  condition         TEXT NOT NULL CHECK (condition IN ('New', 'Like New', 'Good', 'Fair')),
  price             INTEGER NOT NULL CHECK (price >= 0),
  original_price    INTEGER CHECK (original_price IS NULL OR original_price >= 0),
  pickup_point      TEXT,
  status            TEXT NOT NULL DEFAULT 'available'
                      CHECK (status IN ('available', 'reserved', 'sold', 'paused')),
  reserved_by       TEXT REFERENCES users (id) ON DELETE SET NULL,
  reserved_until    INTEGER,
  sold_to           TEXT REFERENCES users (id) ON DELETE SET NULL,
  last_confirmed_at INTEGER,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_listings_feed
  ON listings (college_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_listings_category
  ON listings (college_id, category_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_listings_seller
  ON listings (seller_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_listings_reserved_until
  ON listings (status, reserved_until);

CREATE INDEX IF NOT EXISTS idx_listings_price
  ON listings (college_id, status, price);

-- FTS5 full-text search index synced via triggers
CREATE VIRTUAL TABLE IF NOT EXISTS listings_fts USING fts5 (
  title,
  description,
  content='listings',
  content_rowid='rowid',
  tokenize='porter unicode61'
);

CREATE TRIGGER IF NOT EXISTS listings_ai AFTER INSERT ON listings BEGIN
  INSERT INTO listings_fts (rowid, title, description)
  VALUES (new.rowid, new.title, new.description);
END;

CREATE TRIGGER IF NOT EXISTS listings_ad AFTER DELETE ON listings BEGIN
  INSERT INTO listings_fts (listings_fts, rowid, title, description)
  VALUES ('delete', old.rowid, old.title, old.description);
END;

CREATE TRIGGER IF NOT EXISTS listings_au AFTER UPDATE OF title, description ON listings BEGIN
  INSERT INTO listings_fts (listings_fts, rowid, title, description)
  VALUES ('delete', old.rowid, old.title, old.description);
  INSERT INTO listings_fts (rowid, title, description)
  VALUES (new.rowid, new.title, new.description);
END;

CREATE TABLE IF NOT EXISTS listing_images (
  id          TEXT PRIMARY KEY,
  listing_id  TEXT NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  object_key  TEXT NOT NULL,
  thumb_key   TEXT,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_listing_images_listing
  ON listing_images (listing_id, position);

CREATE TABLE IF NOT EXISTS saved_listings (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  listing_id TEXT NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_listings_listing
  ON saved_listings (listing_id);

-- ---------------------------------------------------------------------------
-- 4) Wanted requests
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS requests (
  id          TEXT PRIMARY KEY,
  college_id  TEXT NOT NULL REFERENCES colleges (id),
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category_id TEXT REFERENCES categories (id) ON DELETE SET NULL,
  max_budget  INTEGER CHECK (max_budget IS NULL OR max_budget >= 0),
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'closed')),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_requests_feed
  ON requests (college_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_requests_user
  ON requests (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 5) Reservations & messages
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS reservations (
  id           TEXT PRIMARY KEY,
  listing_id   TEXT NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  buyer_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  seller_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active', 'cancelled', 'expired', 'completed')),
  meetup_point TEXT,
  meetup_note  TEXT,
  expires_at   INTEGER NOT NULL,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL,
  CHECK (buyer_id != seller_id)
);

-- Supports MAX_RESERVATIONS_PER_BUYER_PER_SELLER = 3 lookup (any status counts)
CREATE INDEX IF NOT EXISTS idx_reservations_buyer_seller
  ON reservations (buyer_id, seller_id);

-- Supports max 2 active reservations per buyer lookup (lazy expiry aware)
CREATE INDEX IF NOT EXISTS idx_reservations_buyer_status_expires
  ON reservations (buyer_id, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_reservations_listing_created
  ON reservations (listing_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reservations_seller_status
  ON reservations (seller_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS reservation_messages (
  id             TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL REFERENCES reservations (id) ON DELETE CASCADE,
  sender_id      TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body           TEXT NOT NULL,
  created_at     INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reservation_messages_thread
  ON reservation_messages (reservation_id, created_at ASC);

-- ---------------------------------------------------------------------------
-- 6) Notifications, reports, reviews
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL DEFAULT '',
  link_path  TEXT,
  is_read    INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications (user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS reports (
  id                  TEXT PRIMARY KEY,
  college_id          TEXT NOT NULL REFERENCES colleges (id),
  reporter_id         TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  listing_id          TEXT REFERENCES listings (id) ON DELETE SET NULL,
  reported_user_id    TEXT REFERENCES users (id) ON DELETE SET NULL,
  reason              TEXT NOT NULL,
  details             TEXT,
  status              TEXT NOT NULL DEFAULT 'open'
                        CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at          INTEGER NOT NULL,
  updated_at          INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_status_created
  ON reports (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_listing
  ON reports (listing_id);

CREATE TABLE IF NOT EXISTS reviews (
  id             TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL UNIQUE REFERENCES reservations (id) ON DELETE CASCADE,
  listing_id     TEXT NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  reviewer_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reviewee_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  rating         INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment        TEXT NOT NULL DEFAULT '',
  created_at     INTEGER NOT NULL,
  CHECK (reviewer_id != reviewee_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee
  ON reviews (reviewee_id, created_at DESC);
