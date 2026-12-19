-- =============================================================================
-- SpotDeal - Phase 1 - 0003 indexes
-- Plain indexes for filtering, plus trigram + full-text indexes so buyers can
-- find items even with typos ("kettel" should still find "kettle").
-- =============================================================================

-- Filter / sort indexes ------------------------------------------------------
create index if not exists listings_college_status_idx on public.listings (college_id, status);
create index if not exists listings_status_idx         on public.listings (status);
create index if not exists listings_category_idx       on public.listings (category_id);
create index if not exists listings_created_idx        on public.listings (created_at desc);
create index if not exists listings_seller_idx         on public.listings (seller_id);

-- Trigram indexes (typo tolerant search) -------------------------------------
-- gin_trgm_ops lets `title % 'kettel'` and similarity() use the index instead of
-- scanning every row.
create index if not exists listings_title_trgm_idx
  on public.listings using gin (title gin_trgm_ops);
create index if not exists listings_description_trgm_idx
  on public.listings using gin (description gin_trgm_ops);

-- Full-text search index -----------------------------------------------------
-- A generated column keeps a searchable tsvector in sync automatically, and a
-- GIN index makes websearch_to_tsquery() lookups fast.
alter table public.listings
  add column if not exists search_tsv tsvector
  generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) stored;

create index if not exists listings_search_tsv_idx
  on public.listings using gin (search_tsv);

-- Integrity / hot-path indexes ----------------------------------------------
-- At most ONE active reservation per listing, enforced by the database itself.
create unique index if not exists reservations_one_active_per_listing_idx
  on public.reservations (listing_id) where (status = 'active');

create index if not exists reservations_buyer_active_idx
  on public.reservations (buyer_id) where (status = 'active');

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id) where (read_at is null);

create index if not exists requests_status_expiry_idx
  on public.requests (status, expires_at);
