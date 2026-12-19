-- =============================================================================
-- SpotDeal - Phase 1 - 0006 row level security
--
-- Model:
--   * The browser uses the `anon` / `authenticated` role with the public anon
--     key. RLS decides row access; column GRANTs hide private columns.
--   * Read access requires a SIGNED-IN user with an ACTIVE profile, so a
--     suspended account sees nothing.
--   * Users may write only their own rows; admins get wider policies.
--   * Listing status changes are NOT writable directly - see the column-level
--     GRANT at the bottom - they must go through the SECURITY DEFINER RPCs.
-- =============================================================================

-- Base privileges -----------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- RPCs + policy helpers are executed by the signed-in role.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;

-- Turn RLS on everywhere ----------------------------------------------------
alter table public.colleges       enable row level security;
alter table public.dept_codes     enable row level security;
alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.listings       enable row level security;
alter table public.listing_images enable row level security;
alter table public.saved_listings enable row level security;
alter table public.requests       enable row level security;
alter table public.notifications  enable row level security;
alter table public.reports        enable row level security;
alter table public.reservations   enable row level security;

-- Reference data: colleges & departments ------------------------------------
drop policy if exists "colleges readable by active users" on public.colleges;
create policy "colleges readable by active users" on public.colleges
  for select to authenticated using (public.is_active_user());

drop policy if exists "colleges managed by admins" on public.colleges;
create policy "colleges managed by admins" on public.colleges
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "dept codes readable by active users" on public.dept_codes;
create policy "dept codes readable by active users" on public.dept_codes
  for select to authenticated using (public.is_active_user());

drop policy if exists "dept codes managed by admins" on public.dept_codes;
create policy "dept codes managed by admins" on public.dept_codes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profiles ------------------------------------------------------------------
-- Row access is public-within-campus, but the whatsapp_number COLUMN is left out
-- of the column-level SELECT grant at the bottom, so peers can never read it
-- through a normal select.
drop policy if exists "profiles readable by active users" on public.profiles;
create policy "profiles readable by active users" on public.profiles
  for select to authenticated using (public.is_active_user());

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles
  for update to authenticated
  using (id = auth.uid() and public.is_active_user())
  with check (id = auth.uid());

drop policy if exists "admins manage profiles" on public.profiles;
create policy "admins manage profiles" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Categories ----------------------------------------------------------------
drop policy if exists "categories readable by active users" on public.categories;
create policy "categories readable by active users" on public.categories
  for select to authenticated using (public.is_active_user());

drop policy if exists "categories managed by admins" on public.categories;
create policy "categories managed by admins" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Listings ------------------------------------------------------------------
drop policy if exists "listings readable by active users" on public.listings;
create policy "listings readable by active users" on public.listings
  for select to authenticated using (public.is_active_user());

drop policy if exists "sellers insert own listings" on public.listings;
create policy "sellers insert own listings" on public.listings
  for insert to authenticated
  with check (seller_id = auth.uid() and public.is_active_user());

drop policy if exists "sellers update own listings" on public.listings;
create policy "sellers update own listings" on public.listings
  for update to authenticated
  using (seller_id = auth.uid() and public.is_active_user())
  with check (seller_id = auth.uid());

drop policy if exists "sellers delete own listings" on public.listings;
create policy "sellers delete own listings" on public.listings
  for delete to authenticated using (seller_id = auth.uid() and public.is_active_user());

drop policy if exists "admins manage listings" on public.listings;
create policy "admins manage listings" on public.listings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Listing images ------------------------------------------------------------
-- Only the owner of the parent listing may add / change / remove its images.
drop policy if exists "images readable by active users" on public.listing_images;
create policy "images readable by active users" on public.listing_images
  for select to authenticated using (public.is_active_user());

drop policy if exists "owners write own listing images" on public.listing_images;
create policy "owners write own listing images" on public.listing_images
  for all to authenticated
  using (
    public.is_active_user()
    and exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid())
  )
  with check (
    exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid())
  );

-- Saved listings ------------------------------------------------------------
drop policy if exists "saved readable by owner" on public.saved_listings;
create policy "saved readable by owner" on public.saved_listings
  for select to authenticated using (user_id = auth.uid() and public.is_active_user());

drop policy if exists "saved insert by owner" on public.saved_listings;
create policy "saved insert by owner" on public.saved_listings
  for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());

drop policy if exists "saved delete by owner" on public.saved_listings;
create policy "saved delete by owner" on public.saved_listings
  for delete to authenticated using (user_id = auth.uid());

-- Buyer requests ------------------------------------------------------------
drop policy if exists "requests readable by active users" on public.requests;
create policy "requests readable by active users" on public.requests
  for select to authenticated using (public.is_active_user());

drop policy if exists "users insert own requests" on public.requests;
create policy "users insert own requests" on public.requests
  for insert to authenticated with check (requester_id = auth.uid() and public.is_active_user());

drop policy if exists "users update own requests" on public.requests;
create policy "users update own requests" on public.requests
  for update to authenticated
  using (requester_id = auth.uid() and public.is_active_user())
  with check (requester_id = auth.uid());

drop policy if exists "users delete own requests" on public.requests;
create policy "users delete own requests" on public.requests
  for delete to authenticated using (requester_id = auth.uid() and public.is_active_user());

drop policy if exists "admins manage requests" on public.requests;
create policy "admins manage requests" on public.requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Notifications -------------------------------------------------------------
-- Users read and mark their own notifications read. Rows are only INSERTed by
-- the SECURITY DEFINER RPCs, so there is no client insert policy.
drop policy if exists "notifications readable by owner" on public.notifications;
create policy "notifications readable by owner" on public.notifications
  for select to authenticated using (user_id = auth.uid() and public.is_active_user());

drop policy if exists "notifications updated by owner" on public.notifications;
create policy "notifications updated by owner" on public.notifications
  for update to authenticated
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid());

drop policy if exists "admins manage notifications" on public.notifications;
create policy "admins manage notifications" on public.notifications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Reports -------------------------------------------------------------------
drop policy if exists "users insert own reports" on public.reports;
create policy "users insert own reports" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid() and public.is_active_user());

drop policy if exists "users read own reports" on public.reports;
create policy "users read own reports" on public.reports
  for select to authenticated using (reporter_id = auth.uid() and public.is_active_user());

drop policy if exists "admins manage reports" on public.reports;
create policy "admins manage reports" on public.reports
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Reservations (history) ----------------------------------------------------
-- Only the two parties involved can read a reservation. All writes happen
-- through the RPCs, so no client insert / update policy exists.
drop policy if exists "reservations readable by participants" on public.reservations;
create policy "reservations readable by participants" on public.reservations
  for select to authenticated
  using (
    public.is_active_user()
    and (buyer_id = auth.uid() or seller_id = auth.uid())
  );

drop policy if exists "admins manage reservations" on public.reservations;
create policy "admins manage reservations" on public.reservations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Column-level hardening ----------------------------------------------------
-- Why we DROP the table grant instead of just the column: a table-level
-- GRANT SELECT implies EVERY column, and a column-level REVOKE cannot punch a
-- hole in that. To actually hide a column we revoke the table grant and hand
-- back an explicit column list that leaves the private column out.

-- 1) profiles: peers may read everything EXCEPT whatsapp_number. The reveal path
--    is get_contact(), which is SECURITY DEFINER (runs as the owner) so it is not
--    limited by these grants.
revoke select on public.profiles from anon, authenticated;
grant select (id, college_id, name, avatar_url, department, batch_year, hostel, role, status, created_at)
  on public.profiles to authenticated;

-- 2) profiles UPDATE: a user edits their own safe columns only. role / status are
--    included in the grant because admins must be able to change them, but the
--    guard_profile_privileged_columns() trigger rejects any non-admin change, so a
--    normal user still cannot promote or unsuspend themselves. id / college_id /
--    created_at are never editable.
revoke update on public.profiles from anon, authenticated;
grant update (name, avatar_url, department, batch_year, hostel, whatsapp_number, role, status)
  on public.profiles to authenticated;

-- 3) Listings UPDATE: sellers edit content columns only. status / reserved_by /
--    reserved_until / sold_to can ONLY be changed by the SECURITY DEFINER RPCs,
--    so availability can never be forged straight from the browser.
revoke update on public.listings from anon, authenticated;
grant update (title, description, category_id, condition, price, original_price, pickup_point)
  on public.listings to authenticated;
