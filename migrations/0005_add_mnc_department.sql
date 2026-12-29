-- Migration 0005: Add Mathematics and Computing (mnc) to dept_codes
-- Safe and idempotent: does not alter or delete any existing rows or user data.

INSERT INTO dept_codes (code, full_name, needs_review) VALUES
  ('mnc', 'Mathematics and Computing', 0)
ON CONFLICT (code) DO NOTHING;
