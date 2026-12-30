-- Local D1 verification script (tables, indexes, FTS5 test, EXPLAIN QUERY PLAN)
-- Leaves no test rows behind when finished.

-- 1) Tables & virtual tables
SELECT name, type
FROM sqlite_master
WHERE type IN ('table')
  AND name NOT LIKE 'sqlite_%'
  AND name NOT LIKE '_cf_%'
ORDER BY name;

-- 2) Indexes
SELECT name, tbl_name
FROM sqlite_master
WHERE type = 'index'
  AND name NOT LIKE 'sqlite_%'
ORDER BY tbl_name, name;

-- 3) Reference row counts
SELECT 'colleges' AS tbl, COUNT(*) AS cnt FROM colleges
UNION ALL SELECT 'hostels', COUNT(*) FROM hostels
UNION ALL SELECT 'hostels_needs_review_0', COUNT(*) FROM hostels WHERE needs_review = 0
UNION ALL SELECT 'dept_codes', COUNT(*) FROM dept_codes
UNION ALL SELECT 'categories', COUNT(*) FROM categories;

-- 4) Verify FTS5 insert/match/delete triggers
INSERT INTO users (id, college_id, email, name, created_at)
VALUES ('check-user-1', '00000000-0000-0000-0000-000000000001', 'check@itbhu.ac.in', 'Check User', 1766361600000);

INSERT INTO listings (id, college_id, seller_id, title, description, condition, price, created_at, updated_at)
VALUES ('check-listing-1', '00000000-0000-0000-0000-000000000001', 'check-user-1', 'Casio fx-991EX Scientific Calculator', 'Almost new scientific calculator for exams', 'Like New', 650, 1766361600000, 1766361600000);

SELECT l.id, l.title
FROM listings_fts f
INNER JOIN listings l ON l.rowid = f.rowid
WHERE listings_fts MATCH 'calculator';

DELETE FROM listings WHERE id = 'check-listing-1';
DELETE FROM users WHERE id = 'check-user-1';

-- 5) Verify reservation-limit query uses idx_reservations_buyer_seller
EXPLAIN QUERY PLAN
SELECT COUNT(*) AS cnt
FROM reservations
WHERE buyer_id = 'buyer-1' AND seller_id = 'seller-1';

-- 6) Verify main listings & requests feed queries with removed_at IS NULL use partial indexes
EXPLAIN QUERY PLAN
SELECT id, title, price, status, created_at
FROM listings
WHERE college_id = '00000000-0000-0000-0000-000000000001'
  AND status = 'available'
  AND removed_at IS NULL
ORDER BY created_at DESC
LIMIT 24;

EXPLAIN QUERY PLAN
SELECT id, title, max_budget, status, created_at
FROM requests
WHERE college_id = '00000000-0000-0000-0000-000000000001'
  AND status = 'open'
  AND removed_at IS NULL
ORDER BY created_at DESC
LIMIT 24;
