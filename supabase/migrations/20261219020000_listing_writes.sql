-- 20261219020000_listing_writes.sql
-- Make the app use real user data end to end (part 2): allow sellers to edit
-- their own listings from the client while RLS still enforces ownership.
--
-- Background: the initial schema revoked table-level UPDATE on public.listings
-- for authenticated users, so the front end could not edit a listing or flip
-- its status (pause / reopen). We restore UPDATE only for the safe, editable
-- columns. seller_id / college_id / sold_to / reserved_by / is_demo stay
-- non-updatable, so a client can never re-assign a listing to someone else.
-- The existing RLS policy "sellers update own listings" still guarantees that
-- auth.uid() = seller_id on both the old and the new row.

grant update (
  title,
  description,
  category_id,
  condition,
  price,
  original_price,
  pickup_point,
  status
) on public.listings to authenticated;

-- Ask PostgREST to pick up the new privileges immediately.
notify pgrst, 'reload schema';
