-- =============================================================================
-- SpotDeal - initial database schema (single source of truth)
-- =============================================================================
-- This is the ONLY migration you need. It creates the whole database in one go:
-- tables, indexes, Row Level Security, the listings_public view, the RPC
-- functions, the auth.users triggers, a profiles backfill, the Storage bucket
-- and the seed data.
--
-- It is safe to run more than once: every statement is idempotent
-- (create table if not exists, create or replace function, drop policy if
-- exists, on conflict do nothing). The previous multi-file migrations and the
-- old setup.sql / seed.sql were removed so there is exactly one schema path.
--
-- HOW TO APPLY
--   * Remote:   supabase db push          (after `supabase login` + `supabase link`)
--   * Manual:   paste this file into the Supabase dashboard SQL Editor and Run
--   Either way the result is identical.
--
-- SECTIONS
--   a) Extensions
--   b) Tables
--   c) Indexes
--   d) Row Level Security (+ the tiny helper functions the policies need)
--   e) Views
--   f) Functions (RPCs the client calls)
--   g) Auth triggers (college-domain check + profile creation)
--   h) Backfill (a profile for every existing auth user)
--   i) Storage (listing-images bucket)
--   j) Seed data
-- =============================================================================


-- ---------------------------------------------------------------------------
-- a) EXTENSIONS
-- ---------------------------------------------------------------------------
-- pg_trgm  -> typo tolerant search ("kettel" should still find "kettle").
-- pgcrypto -> crypt()/gen_salt() used by the seed to hash demo passwords.
-- Both go into the dedicated `extensions` schema (the Supabase convention) so
-- `public` stays clean. We deliberately do NOT use pg_cron.
create schema if not exists extensions;
create extension if not exists pg_trgm  with schema extensions;
create extension if not exists pgcrypto with schema extensions;


-- ---------------------------------------------------------------------------
-- b) TABLES
-- ---------------------------------------------------------------------------
-- Design notes:
--   * Every table carries college_id so more campuses can be added later
--     without a rewrite. Today only IIT (BHU) Varanasi is seeded.
--   * Primary keys are UUIDs (gen_random_uuid) so ids are safe to expose.
--   * "status" / "role" / "condition" values are constrained with CHECK so the
--     database itself refuses invalid state, not just the UI.

-- Colleges: email_domain is what the signup trigger checks against. ----------
create table if not exists public.colleges (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  short_name   text,
  email_domain text not null unique,
  city         text,
  created_at   timestamptz not null default now()
);

-- Department codes: turns the "deptYY" part of a college email into a real dept.
create table if not exists public.dept_codes (
  code         text primary key,
  full_name    text not null,
  needs_review boolean not null default true
);

-- Profiles: id is the same as auth.users.id (1:1), created by a trigger. ------
create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  college_id      uuid not null references public.colleges (id),
  name            text not null,
  avatar_url      text,
  department      text,          -- department code parsed from the email, e.g. "met"
  batch_year      integer,       -- parsed from the YY part of the email, e.g. 24 -> 2024
  hostel          text,
  whatsapp_number text,          -- private: readable only through the get_contact() RPC
  role            text not null default 'user'   check (role in ('user', 'admin')),
  status          text not null default 'active' check (status in ('active', 'suspended')),
  created_at      timestamptz not null default now()
);

-- Per-college categories (Books, Cycles, ...), kept as rows so they are editable.
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  name       text not null,
  slug       text not null,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  unique (college_id, slug)
);

-- Listings: a live reservation lives on the row (reserved_by / reserved_until)
-- so availability checks are a single row read. Full history is in reservations.
create table if not exists public.listings (
  id                uuid primary key default gen_random_uuid(),
  college_id        uuid not null references public.colleges (id),
  seller_id         uuid not null references public.profiles (id) on delete cascade,
  title             text not null,
  description       text not null default '',
  category_id       uuid references public.categories (id),
  condition         text not null check (condition in ('New', 'Like New', 'Good', 'Fair')),
  price             numeric(10, 2) not null check (price >= 0),
  original_price    numeric(10, 2) check (original_price >= 0),
  pickup_point      text,
  status            text not null default 'available'
                      check (status in ('available', 'reserved', 'sold', 'paused')),
  reserved_by       uuid references public.profiles (id) on delete set null,
  reserved_until    timestamptz,
  sold_to           uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  last_confirmed_at timestamptz
);

-- Listing images: only paths inside the listing-images Storage bucket. ---------
create table if not exists public.listing_images (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  listing_id uuid not null references public.listings (id) on delete cascade,
  thumb_path text not null,
  full_path  text not null,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_listings (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

-- Buyer requests ("I want to buy X"): expires_at drives open -> expired. -------
create table if not exists public.requests (
  id           uuid primary key default gen_random_uuid(),
  college_id   uuid not null references public.colleges (id),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  title        text not null,
  description  text not null default '',
  category_id  uuid references public.categories (id),
  budget       numeric(10, 2) check (budget >= 0),
  expires_at   timestamptz not null,
  status       text not null default 'open'
                 check (status in ('open', 'matched', 'expired', 'closed')),
  created_at   timestamptz not null default now()
);

-- Notifications: in-app inbox rows, written by the SECURITY DEFINER functions.
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       text not null,
  payload    jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  college_id  uuid not null references public.colleges (id),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  listing_id  uuid references public.listings (id) on delete cascade,
  reason      text not null,
  details     text,
  status      text not null default 'open'
                check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at  timestamptz not null default now()
);

-- Reservations: append-only log of every hold. At most one 'active' row per
-- listing, enforced by a partial unique index in section (c).
create table if not exists public.reservations (
  id               uuid primary key default gen_random_uuid(),
  college_id       uuid not null references public.colleges (id),
  listing_id       uuid not null references public.listings (id) on delete cascade,
  buyer_id         uuid not null references public.profiles (id) on delete cascade,
  seller_id        uuid references public.profiles (id) on delete set null,
  status           text not null default 'active'
                     check (status in ('active', 'released', 'expired', 'completed', 'cancelled')),
  meetup_point     text,
  meetup_time_note text,
  expires_at       timestamptz not null,
  created_at       timestamptz not null default now()
);

-- Keep listings.updated_at honest on every write.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists listings_touch_updated_at on public.listings;
create trigger listings_touch_updated_at
  before update on public.listings
  for each row execute function public.touch_updated_at();

-- Reference data: the one college this app serves. --------------------------
-- Inserted HERE (not in the seed section) on purpose: the auth triggers in
-- section (g) validate the email domain against this table and the profiles
-- backfill in section (h) needs a matching college row - both run before the
-- rest of the seed data exists.
insert into public.colleges (id, name, short_name, email_domain, city)
values ('00000000-0000-0000-0000-000000000001', 'IIT (BHU), Varanasi', 'IIT (BHU)', 'itbhu.ac.in', 'Varanasi')
on conflict (id) do nothing;


-- ---------------------------------------------------------------------------
-- c) INDEXES
-- ---------------------------------------------------------------------------
-- Filter / sort indexes (status, category, created_at, seller).
create index if not exists listings_college_status_idx on public.listings (college_id, status);
create index if not exists listings_status_idx         on public.listings (status);
create index if not exists listings_category_idx       on public.listings (category_id);
create index if not exists listings_created_idx        on public.listings (created_at desc);
create index if not exists listings_seller_idx         on public.listings (seller_id);

-- Trigram indexes for typo tolerant search on title and description.
-- The operator class is schema-qualified (extensions.gin_trgm_ops) because
-- pg_trgm was installed into the `extensions` schema above.
create index if not exists listings_title_trgm_idx
  on public.listings using gin (title extensions.gin_trgm_ops);
create index if not exists listings_description_trgm_idx
  on public.listings using gin (description extensions.gin_trgm_ops);

-- Full-text index: a generated column keeps a searchable tsvector in sync.
alter table public.listings
  add column if not exists search_tsv tsvector
  generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) stored;

create index if not exists listings_search_tsv_idx
  on public.listings using gin (search_tsv);

-- Integrity / hot-path indexes.
create unique index if not exists reservations_one_active_per_listing_idx
  on public.reservations (listing_id) where (status = 'active');
create index if not exists reservations_buyer_active_idx
  on public.reservations (buyer_id) where (status = 'active');
create index if not exists notifications_user_unread_idx
  on public.notifications (user_id) where (read_at is null);
create index if not exists requests_status_expiry_idx
  on public.requests (status, expires_at);


-- ---------------------------------------------------------------------------
-- d) ROW LEVEL SECURITY
-- ---------------------------------------------------------------------------
-- Model:
--   * The browser uses the `anon` / `authenticated` role with the public anon
--     key. RLS decides row access; column GRANTs hide private columns.
--   * Read access requires a SIGNED-IN user with an ACTIVE profile, so a
--     suspended account sees nothing.
--   * Users write only their own rows; admins get wider policies.
--   * Listing status changes are NOT writable directly (see the column GRANT at
--     the bottom of this section) - they must go through the RPCs in (f).

-- Policy helper functions --------------------------------------------------
-- These MUST exist before the policies below reference them, so they are
-- created here. They are SECURITY DEFINER so they can read profiles without
-- triggering the very policies they are used inside of (that would recurse).
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'active'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
  );
$$;

-- Base table privileges.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Turn RLS on everywhere.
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
-- A user can always read + update THEIR OWN row. The marketplace also needs a
-- seller's display name / avatar / department / hostel, so peers may read those
-- public columns of any active profile - but never whatsapp_number, which is
-- removed from the column-level SELECT grant at the bottom of this section.
drop policy if exists "profiles readable by active users" on public.profiles;
create policy "profiles readable by active users" on public.profiles
  for select to authenticated using (public.is_active_user());

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles
  for update to authenticated
  using (id = auth.uid() and public.is_active_user())
  with check (id = auth.uid());

-- A user may insert their OWN profile row (needed by ensure_profile() and any
-- client that finds the trigger has not run yet).
drop policy if exists "users insert own profile" on public.profiles;
create policy "users insert own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());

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

-- Listing images: only the owner of the parent listing may write them. ---------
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

-- Notifications: users read / mark their own. Rows are only INSERTed by the
-- SECURITY DEFINER RPCs, so there is no client insert policy.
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

-- Reservations: only the two parties involved can read a reservation. All writes
-- happen through the RPCs, so there is no client insert / update policy.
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
-- Why we DROP the table grant instead of just the column: a table-level GRANT
-- SELECT implies EVERY column, and a column-level REVOKE cannot punch a hole in
-- that. To hide a column we revoke the table grant and hand back an explicit
-- column list that leaves the private column out.

-- 1) profiles: peers may read everything EXCEPT whatsapp_number. The reveal
--    path is get_contact(), which is SECURITY DEFINER so it is not limited here.
revoke select on public.profiles from anon, authenticated;
grant select (id, college_id, name, avatar_url, department, batch_year, hostel, role, status, created_at)
  on public.profiles to authenticated;

-- 2) profiles UPDATE: a user edits their own safe columns only. role / status
--    are in the grant because admins must change them, but the guard trigger in
--    (f) rejects any non-admin change, so a user cannot self-promote.
revoke update on public.profiles from anon, authenticated;
grant update (name, avatar_url, department, batch_year, hostel, whatsapp_number, role, status)
  on public.profiles to authenticated;

-- 3) listings UPDATE: sellers edit content columns only. status / reserved_by /
--    reserved_until / sold_to change ONLY through the RPCs, so availability can
--    never be forged straight from the browser.
revoke update on public.listings from anon, authenticated;
grant update (title, description, category_id, condition, price, original_price, pickup_point)
  on public.listings to authenticated;


-- ---------------------------------------------------------------------------
-- e) VIEWS
-- ---------------------------------------------------------------------------
-- security_invoker = true means the view runs with the CALLER's permissions and
-- therefore respects the RLS policies on the underlying tables. Without it the
-- view owner would silently bypass RLS and leak other people's rows.
create or replace view public.listings_public
with (security_invoker = true)
as
select
  l.id,
  l.college_id,
  l.seller_id,
  l.title,
  l.description,
  l.category_id,
  c.name  as category_name,
  l.condition,
  l.price,
  l.original_price,
  l.pickup_point,
  l.status,                                   -- raw status, for the owner's dashboard
  -- effective_status is what buyers should trust: a reservation that already
  -- expired counts as available again, even before anything cleans it up.
  case
    when l.status = 'reserved'
         and (l.reserved_until is null or l.reserved_until <= now())
      then 'available'
    else l.status
  end as effective_status,
  l.reserved_until,
  l.created_at,
  l.updated_at,
  p.name       as seller_name,
  p.avatar_url as seller_avatar_url,
  p.department as seller_department,
  p.hostel     as seller_hostel
from public.listings l
left join public.categories c on c.id = l.category_id
left join public.profiles   p on p.id = l.seller_id;
-- Deliberately NOT exposed here: reserved_by, sold_to, last_confirmed_at and the
-- seller's whatsapp_number. Those are private / revealed only via RPC.


-- ---------------------------------------------------------------------------
-- f) FUNCTIONS (RPCs)
-- ---------------------------------------------------------------------------
-- Every RPC uses auth.uid() and NEVER accepts a caller-supplied user id, so the
-- client can never act as somebody else. They are the only way to change a
-- listing's status, so every transition is validated here on the server.

-- Guard: role and status are privileged columns. RLS decides WHICH ROWS a user
-- may update; this trigger decides WHICH COLUMNS may change. Only an admin (or a
-- server-side context where auth.uid() is null, e.g. the seed) may flip them.
create or replace function public.guard_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (new.role is distinct from old.role or new.status is distinct from old.status)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only an admin can change a profile role or status'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_privileged_columns on public.profiles;
create trigger profiles_guard_privileged_columns
  before update on public.profiles
  for each row execute function public.guard_profile_privileged_columns();

-- Small helper: write a notification for a user.
create or replace function public.notify_user(
  p_user_id    uuid,
  p_college_id uuid,
  p_type       text,
  p_payload    jsonb
)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.notifications (user_id, college_id, type, payload)
  values (p_user_id, p_college_id, p_type, p_payload);
$$;

-- ---------------------------------------------------------------------------
-- ensure_profile() - make sure the CALLER has a profile row and return it.
-- The signup trigger normally creates it; this is the safety net for users that
-- existed before the trigger (see the backfill in section h) or when the client
-- asked a split second too early. Returns jsonb: { ok, created, profile }.
-- ---------------------------------------------------------------------------
create or replace function public.ensure_profile()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_email   text;
  v_meta    jsonb;
  v_local   text;
  v_parts   text[];
  v_college uuid;
  v_name    text;
  v_avatar  text;
  v_dept    text;
  v_batch   integer;
  v_row     public.profiles;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated',
                              'message', 'You must be signed in.');
  end if;

  -- Already have a profile? Just return it (idempotent).
  select * into v_row from public.profiles where id = v_uid;
  if found then
    return jsonb_build_object('ok', true, 'created', false, 'profile', to_jsonb(v_row));
  end if;

  select u.email, u.raw_user_meta_data into v_email, v_meta
  from auth.users u where u.id = v_uid;

  v_local := split_part(lower(coalesce(v_email, '')), '@', 1);
  v_parts := string_to_array(v_local, '.');

  -- Which college does this domain belong to?
  select c.id into v_college
  from public.colleges c
  where lower(c.email_domain) = lower(split_part(coalesce(v_email, ''), '@', 2))
  limit 1;
  if v_college is null then
    select id into v_college from public.colleges order by created_at limit 1;
  end if;

  v_name := coalesce(
    nullif(v_meta ->> 'name', ''),
    nullif(v_meta ->> 'full_name', '')       -- Google OAuth puts the name here
  );
  if v_name is null and array_length(v_parts, 1) >= 2 then
    v_name := initcap(v_parts[1]) || ' ' || initcap(v_parts[2]);
  end if;
  if v_name is null then
    v_name := coalesce(nullif(v_local, ''), 'Student');
  end if;

  v_avatar := coalesce(
    nullif(v_meta ->> 'avatar_url', ''),
    nullif(v_meta ->> 'picture', '')         -- Google OAuth puts the avatar here
  );

  -- Parse the "deptYY" tail, e.g. rohan.sinha.met22 -> dept "met", batch 2022.
  if v_local ~ '^[a-z]+\.[a-z]+\.[a-z]+[0-9]{2}$' then
    v_dept := substring(v_local from '\.([a-z]+)[0-9]{2}$');
    if exists (select 1 from public.dept_codes d where d.code = v_dept) then
      v_batch := 2000 + substring(v_local from '([0-9]{2})$')::integer;
    else
      v_dept  := null;
      v_batch := null;
    end if;
  end if;

  insert into public.profiles (id, college_id, name, avatar_url, department, batch_year)
  values (v_uid, v_college, v_name, v_avatar, v_dept, v_batch)
  on conflict (id) do nothing;

  select * into v_row from public.profiles where id = v_uid;
  return jsonb_build_object('ok', true, 'created', true, 'profile', to_jsonb(v_row));
end;
$$;

-- ---------------------------------------------------------------------------
-- reserve_listing(listing_id, meetup_point, meetup_note)
-- Creates a 24-hour hold. Returns { ok, code, listing? } or { ok:false, code, message }.
-- Safe under concurrency: the listing row is locked with SELECT ... FOR UPDATE
-- AND the UPDATE carries the availability predicate, so two buyers can never
-- both succeed.
-- ---------------------------------------------------------------------------
create or replace function public.reserve_listing(
  p_listing_id uuid,
  p_meetup_point text default null,
  p_meetup_note  text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid          uuid := auth.uid();
  v_listing      public.listings;
  v_active_count integer;
  v_expires      timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated',
                              'message', 'You must be signed in.');
  end if;

  if not public.is_active_user() then
    return jsonb_build_object('ok', false, 'code', 'account_inactive',
                              'message', 'Your account is suspended or has no profile.');
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found',
                              'message', 'This listing does not exist.');
  end if;

  if v_listing.seller_id = v_uid then
    return jsonb_build_object('ok', false, 'code', 'own_listing',
                              'message', 'You cannot reserve your own listing.');
  end if;

  if v_listing.status = 'sold' then
    return jsonb_build_object('ok', false, 'code', 'already_sold',
                              'message', 'This item has already been sold.');
  end if;

  if v_listing.status = 'paused' then
    return jsonb_build_object('ok', false, 'code', 'paused',
                              'message', 'This listing is paused by the seller.');
  end if;

  -- Effective availability: a reservation whose expiry has passed is ignored.
  if v_listing.status = 'reserved'
     and v_listing.reserved_until is not null
     and v_listing.reserved_until > now() then
    return jsonb_build_object('ok', false, 'code', 'unavailable',
                              'message', 'This item is already reserved by someone else.');
  end if;

  -- Business rule: at most 2 active reservations per buyer at a time.
  select count(*) into v_active_count
  from public.reservations r
  where r.buyer_id = v_uid and r.status = 'active' and r.expires_at > now();
  if v_active_count >= 2 then
    return jsonb_build_object('ok', false, 'code', 'too_many_reservations',
                              'message', 'You already have 2 active reservations.');
  end if;

  -- Retire stale "active" rows so the partial unique index does not block us.
  update public.reservations
     set status = 'expired'
   where listing_id = p_listing_id
     and status = 'active'
     and expires_at <= now();

  v_expires := now() + interval '24 hours';

  update public.listings
     set status         = 'reserved',
         reserved_by    = v_uid,
         reserved_until = v_expires,
         updated_at     = now()
   where id = p_listing_id
     and status in ('available', 'reserved')
     and (reserved_until is null or reserved_until <= now())
   returning * into v_listing;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'unavailable',
                              'message', 'This item was just reserved by someone else.');
  end if;

  insert into public.reservations
    (college_id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_time_note, expires_at)
  values
    (v_listing.college_id, p_listing_id, v_uid, v_listing.seller_id, 'active',
     nullif(p_meetup_point, ''), nullif(p_meetup_note, ''), v_expires);

  perform public.notify_user(
    v_listing.seller_id, v_listing.college_id, 'reservation_update',
    jsonb_build_object(
      'listing_id', p_listing_id,
      'title', 'New reservation',
      'message', 'Someone reserved your item for 24 hours.'
    )
  );

  return jsonb_build_object('ok', true, 'code', 'reserved', 'listing', to_jsonb(v_listing));
end;
$$;

-- release_reservation(listing_id) - buyer or seller cancels the active hold. ---
create or replace function public.release_reservation(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_listing public.listings;
  v_res     public.reservations;
  v_other   uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found');
  end if;

  select * into v_res
  from public.reservations
  where listing_id = p_listing_id and status = 'active'
  order by created_at desc limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_active_reservation',
                              'message', 'There is no active reservation to release.');
  end if;

  if v_uid <> v_res.buyer_id and v_uid <> v_res.seller_id then
    return jsonb_build_object('ok', false, 'code', 'not_participant',
                              'message', 'Only the buyer or the seller can release this reservation.');
  end if;

  update public.reservations set status = 'released' where id = v_res.id;

  update public.listings
     set status = 'available', reserved_by = null, reserved_until = null, updated_at = now()
   where id = p_listing_id
   returning * into v_listing;

  v_other := case when v_uid = v_res.buyer_id then v_res.seller_id else v_res.buyer_id end;
  perform public.notify_user(
    v_other, v_listing.college_id, 'reservation_update',
    jsonb_build_object('listing_id', p_listing_id, 'title', 'Reservation released',
                       'message', 'A reservation you are part of was released.')
  );

  return jsonb_build_object('ok', true, 'code', 'released', 'listing', to_jsonb(v_listing));
end;
$$;

-- extend_reservation(listing_id) - seller adds another 24 hours. ---------------
create or replace function public.extend_reservation(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_listing public.listings;
  v_res     public.reservations;
  v_expires timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found');
  end if;

  if v_listing.seller_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_seller',
                              'message', 'Only the seller can extend a reservation.');
  end if;

  select * into v_res
  from public.reservations
  where listing_id = p_listing_id and status = 'active'
  order by created_at desc limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_active_reservation',
                              'message', 'There is no active reservation to extend.');
  end if;

  if v_res.expires_at <= now() then
    return jsonb_build_object('ok', false, 'code', 'reservation_expired',
                              'message', 'This reservation has already expired.');
  end if;

  v_expires := greatest(v_res.expires_at, now()) + interval '24 hours';

  update public.reservations set expires_at = v_expires where id = v_res.id;

  update public.listings
     set status = 'reserved', reserved_by = v_res.buyer_id, reserved_until = v_expires, updated_at = now()
   where id = p_listing_id
   returning * into v_listing;

  perform public.notify_user(
    v_res.buyer_id, v_listing.college_id, 'reservation_update',
    jsonb_build_object('listing_id', p_listing_id, 'title', 'Reservation extended',
                       'message', 'The seller extended your reservation by 24 hours.')
  );

  return jsonb_build_object('ok', true, 'code', 'extended', 'listing', to_jsonb(v_listing));
end;
$$;

-- mark_sold(listing_id, buyer_id) - seller closes the deal. buyer_id NULL = sold
-- elsewhere (off-platform).
create or replace function public.mark_sold(p_listing_id uuid, p_buyer_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_listing public.listings;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found');
  end if;

  if v_listing.seller_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_seller',
                              'message', 'Only the seller can mark a listing as sold.');
  end if;

  if v_listing.status = 'sold' then
    return jsonb_build_object('ok', false, 'code', 'already_sold',
                              'message', 'This listing is already marked sold.');
  end if;

  if p_buyer_id is not null
     and not exists (select 1 from public.profiles where id = p_buyer_id) then
    return jsonb_build_object('ok', false, 'code', 'buyer_not_found',
                              'message', 'The buyer profile does not exist.');
  end if;

  update public.reservations
     set status = case when p_buyer_id is null then 'cancelled' else 'completed' end
   where listing_id = p_listing_id and status = 'active';

  update public.listings
     set status = 'sold', sold_to = p_buyer_id, reserved_by = null,
         reserved_until = null, updated_at = now()
   where id = p_listing_id
   returning * into v_listing;

  if p_buyer_id is not null then
    perform public.notify_user(
      p_buyer_id, v_listing.college_id, 'status_change',
      jsonb_build_object('listing_id', p_listing_id, 'title', 'Item marked sold',
                         'message', 'The seller marked your item as sold.')
    );
  end if;

  return jsonb_build_object('ok', true, 'code', 'sold', 'listing', to_jsonb(v_listing));
end;
$$;

-- confirm_received(listing_id) - buyer confirms they got the item. -------------
create or replace function public.confirm_received(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_listing public.listings;
  v_res     public.reservations;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found');
  end if;

  select * into v_res
  from public.reservations
  where listing_id = p_listing_id and status = 'active'
  order by created_at desc limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_active_reservation',
                              'message', 'There is no active reservation to confirm.');
  end if;

  if v_res.buyer_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_buyer',
                              'message', 'Only the buyer can confirm this reservation.');
  end if;

  update public.reservations set status = 'completed' where id = v_res.id;

  update public.listings
     set status = 'sold', sold_to = v_uid, last_confirmed_at = now(),
         reserved_by = null, reserved_until = null, updated_at = now()
   where id = p_listing_id
   returning * into v_listing;

  perform public.notify_user(
    v_listing.seller_id, v_listing.college_id, 'status_change',
    jsonb_build_object('listing_id', p_listing_id, 'title', 'Deal confirmed',
                       'message', 'The buyer confirmed they received the item.')
  );

  return jsonb_build_object('ok', true, 'code', 'confirmed', 'listing', to_jsonb(v_listing));
end;
$$;

-- get_contact(listing_id) - reveal the OTHER party's WhatsApp number, but ONLY
-- when there is an active reservation and the caller is part of it.
create or replace function public.get_contact(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid    uuid := auth.uid();
  v_res    public.reservations;
  v_number text;
  v_name   text;
  v_party  text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  select * into v_res
  from public.reservations
  where listing_id = p_listing_id and status = 'active' and expires_at > now()
  order by created_at desc limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_active_reservation',
                              'message', 'No active reservation for this listing.');
  end if;

  if v_uid = v_res.buyer_id then
    select whatsapp_number, name into v_number, v_name from public.profiles where id = v_res.seller_id;
    v_party := 'seller';
  elsif v_uid = v_res.seller_id then
    select whatsapp_number, name into v_number, v_name from public.profiles where id = v_res.buyer_id;
    v_party := 'buyer';
  else
    return jsonb_build_object('ok', false, 'code', 'not_participant',
                              'message', 'You are not part of this reservation.');
  end if;

  return jsonb_build_object('ok', true, 'party', v_party, 'name', v_name,
                            'whatsapp_number', v_number);
end;
$$;

-- search_listings(query, limit) - typo tolerant marketplace search.
-- SECURITY INVOKER on purpose: it obeys the same RLS rules as a normal query.
-- `extensions` is on the search_path so the pg_trgm operators resolve.
create or replace function public.search_listings(p_query text, p_limit integer default 30)
returns setof public.listings_public
language sql
stable
security invoker
set search_path = public, extensions, pg_temp
as $$
  select v.*
  from public.listings_public v
  where v.effective_status <> 'sold'
    and (
      coalesce(p_query, '') = ''
      or v.title ilike '%' || p_query || '%'
      or v.description ilike '%' || p_query || '%'
      or v.title % p_query                              -- trigram match ("kettel" ~ "kettle")
      or word_similarity(p_query, v.title) > 0.4
    )
  order by
    greatest(
      similarity(coalesce(v.title, ''), coalesce(p_query, '')),
      word_similarity(coalesce(p_query, ''), coalesce(v.title, ''))
    ) desc,
    v.created_at desc
  limit greatest(p_limit, 1);
$$;

-- Execute privileges for all the functions above: only signed-in users (plus the
-- service role) may call them, never anonymous visitors.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;


-- ---------------------------------------------------------------------------
-- g) AUTH TRIGGERS
-- ---------------------------------------------------------------------------
-- Defence in depth: even if someone bypasses the UI and calls the Auth API
-- directly, the database refuses non-college emails and builds the profile row.

-- 1) Reject signups whose email domain is not a registered college domain. -----
-- Runs BEFORE the row is created, so the signup simply fails with a clear
-- message naming the allowed domains.
create or replace function public.enforce_college_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email   text := lower(coalesce(new.email, ''));
  v_allowed boolean;
  v_list    text;
begin
  select exists (
    select 1
    from public.colleges c
    where lower(c.email_domain) = lower(split_part(v_email, '@', 2))
  ) into v_allowed;

  if not v_allowed then
    select string_agg('@' || lower(c.email_domain), ', ') into v_list from public.colleges c;
    raise exception
      'Signup is restricted to registered college emails (%). You tried: %',
      coalesce(v_list, 'no domains configured'), new.email
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_validate_domain on auth.users;
create trigger on_auth_user_validate_domain
  before insert on auth.users
  for each row execute function public.enforce_college_email();

-- 2) Create the profile row and pre-fill name / avatar / department / batch. ---
-- The email format name.surname.deptYY@itbhu.ac.in is parsed best-effort:
--   * if it matches, department and batch_year are filled in
--   * if it does not match, they are left NULL (signup is NOT rejected here)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email   text := lower(coalesce(new.email, ''));
  v_local   text := split_part(v_email, '@', 1);
  v_parts   text[] := string_to_array(v_local, '.');
  v_college uuid;
  v_name    text;
  v_dept    text;
  v_batch   integer;
begin
  select c.id into v_college
  from public.colleges c
  where lower(c.email_domain) = lower(split_part(v_email, '@', 2))
  limit 1;

  -- Fallback (should not happen because the validation trigger runs first).
  if v_college is null then
    select id into v_college from public.colleges order by created_at limit 1;
  end if;

  v_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', '')   -- Google OAuth metadata
  );
  if v_name is null and array_length(v_parts, 1) >= 2 then
    v_name := initcap(v_parts[1]) || ' ' || initcap(v_parts[2]);
  end if;
  if v_name is null then
    v_name := v_local;
  end if;

  if v_local ~ '^[a-z]+\.[a-z]+\.[a-z]+[0-9]{2}$' then
    v_dept := substring(v_local from '\.([a-z]+)[0-9]{2}$');
    if exists (select 1 from public.dept_codes d where d.code = v_dept) then
      v_batch := 2000 + substring(v_local from '([0-9]{2})$')::integer;
    else
      v_dept  := null;
      v_batch := null;
    end if;
  end if;

  insert into public.profiles (id, college_id, name, avatar_url, department, batch_year)
  values (
    new.id,
    v_college,
    v_name,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
      nullif(new.raw_user_meta_data ->> 'picture', '')   -- Google OAuth avatar
    ),
    v_dept,
    v_batch
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------------
-- h) BACKFILL
-- ---------------------------------------------------------------------------
-- Give a profile to every existing auth user that does not have one yet, so you
-- do NOT have to delete and recreate existing accounts. Uses the same parsing
-- rules as handle_new_user(). Idempotent (on conflict do nothing).
insert into public.profiles (id, college_id, name, avatar_url, department, batch_year)
select
  u.id,
  c.id,
  coalesce(
    coalesce(
      nullif(u.raw_user_meta_data ->> 'name', ''),
      nullif(u.raw_user_meta_data ->> 'full_name', '')
    ),
    case
      when u.email is not null then
        initcap(split_part(lower(u.email), '.', 1)) || ' ' ||
        initcap(split_part(split_part(lower(u.email), '.', 2), '@', 1))
      else 'Student'
    end
  ),
  coalesce(
    nullif(u.raw_user_meta_data ->> 'avatar_url', ''),
    nullif(u.raw_user_meta_data ->> 'picture', '')
  ),
  case
    when lower(split_part(coalesce(u.email, ''), '@', 1)) ~ '^[a-z]+\.[a-z]+\.[a-z]+[0-9]{2}$'
     and exists (
       select 1 from public.dept_codes d
       where d.code = substring(lower(split_part(coalesce(u.email, ''), '@', 1)) from '\.([a-z]+)[0-9]{2}$')
     )
    then substring(lower(split_part(coalesce(u.email, ''), '@', 1)) from '\.([a-z]+)[0-9]{2}$')
  end,
  case
    when lower(split_part(coalesce(u.email, ''), '@', 1)) ~ '^[a-z]+\.[a-z]+\.[a-z]+[0-9]{2}$'
     and exists (
       select 1 from public.dept_codes d
       where d.code = substring(lower(split_part(coalesce(u.email, ''), '@', 1)) from '\.([a-z]+)[0-9]{2}$')
     )
    then 2000 + (substring(lower(split_part(coalesce(u.email, ''), '@', 1)) from '([0-9]{2})$'))::integer
  end
from auth.users u
join public.colleges c
  on lower(c.email_domain) = lower(split_part(coalesce(u.email, ''), '@', 2))
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;


-- ---------------------------------------------------------------------------
-- i) STORAGE
-- ---------------------------------------------------------------------------
-- One public-read bucket for listing photos. Uploads are restricted to the
-- uploader's own <auth.uid()>/ folder, with a size cap and image-only types.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,                                                        -- public read
  5242880,                                                     -- 5 MB per file
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']  -- images only
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Anyone (even signed-out) may view marketplace photos.
drop policy if exists "listing images are publicly readable" on storage.objects;
create policy "listing images are publicly readable" on storage.objects
  for select
  using (bucket_id = 'listing-images');

-- Signed-in users may upload only into their own <auth.uid()>/ folder.
drop policy if exists "users upload to their own folder" on storage.objects;
create policy "users upload to their own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users update their own images" on storage.objects;
create policy "users update their own images" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users delete their own images" on storage.objects;
create policy "users delete their own images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- ---------------------------------------------------------------------------
-- j) SEED DATA
-- ---------------------------------------------------------------------------
-- Realistic demo data for IIT (BHU) Varanasi. Safe to re-run (on conflict do
-- nothing everywhere).
--
-- Demo logins (dev only): every account below uses the password  SpotDeal123!
--   ananya.verma.mech24@itbhu.ac.in   (Limbdi Hostel   - girls)
--   neha.singh.ece23@itbhu.ac.in      (GSMC Hostel     - girls)
--   priya.sharma.cse22@itbhu.ac.in    (GSMC Hostel     - girls)
--   aman.gupta.civ23@itbhu.ac.in      (Rajputana Hostel - boys)
--   karan.mehta.eee24@itbhu.ac.in     (P.C. Ray Hostel  - boys)
--   rohan.sinha.met22@itbhu.ac.in     (P.C. Ray Hostel  - boys)
--   spotdeal.admin.adm24@itbhu.ac.in  (admin)
-- Note: the app signs in with Google only, so these accounts exist purely to
-- give the marketplace a populated, realistic look.

-- College -------------------------------------------------------------------
-- The college row is already inserted above, right after the tables (section b),
-- because the auth triggers and the profiles backfill need it to exist before
-- any user is created, and that runs before this seed section.
-- Departments, categories, demo users, listings and the rest follow here.

-- Department codes (needs_review = true: verify against the official list) ---
insert into public.dept_codes (code, full_name, needs_review) values
  ('met',     'Metallurgical Engineering',              true),
  ('cse',     'Computer Science and Engineering',       true),
  ('ece',     'Electronics Engineering',                true),
  ('eee',     'Electrical Engineering',                 true),
  ('mech',    'Mechanical Engineering',                 true),
  ('civ',     'Civil Engineering',                      true),
  ('chem',    'Chemical Engineering',                   true),
  ('ceramic', 'Ceramic Engineering',                    true),
  ('mining',  'Mining Engineering',                     true),
  ('pharma',  'Pharmaceutical Engineering & Technology', true),
  ('bce',     'Biochemical Engineering',                true),
  ('mst',     'Material Science and Technology',        true)
on conflict (code) do nothing;

-- Categories ----------------------------------------------------------------
insert into public.categories (college_id, name, slug, position) values
  ('00000000-0000-0000-0000-000000000001', 'Books',        'books',        1),
  ('00000000-0000-0000-0000-000000000001', 'Calculators',  'calculators',  2),
  ('00000000-0000-0000-0000-000000000001', 'Cycles',       'cycles',       3),
  ('00000000-0000-0000-0000-000000000001', 'Hostel Gear',  'hostel-gear',  4),
  ('00000000-0000-0000-0000-000000000001', 'Electronics',  'electronics',  5),
  ('00000000-0000-0000-0000-000000000001', 'Stationery',   'stationery',   6),
  ('00000000-0000-0000-0000-000000000001', 'Clothes',      'clothes',      7),
  ('00000000-0000-0000-0000-000000000001', 'Furniture',    'furniture',    8),
  ('00000000-0000-0000-0000-000000000001', 'Others',       'others',       9)
on conflict (college_id, slug) do nothing;

-- Demo users ----------------------------------------------------------------
-- Inserting into auth.users fires our two triggers: the domain check passes
-- (all @itbhu.ac.in) and handle_new_user() creates the matching profile row,
-- parsing department + batch_year straight from the email.
do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('a0000000-0000-0000-0000-000000000001'::uuid, 'Ananya Verma',   'ananya.verma.mech24@itbhu.ac.in',  'Limbdi Hostel',   '9876500001', 'user'),
      ('a0000000-0000-0000-0000-000000000002'::uuid, 'Neha Singh',     'neha.singh.ece23@itbhu.ac.in',     'GSMC Hostel',     '9876500002', 'user'),
      ('a0000000-0000-0000-0000-000000000003'::uuid, 'Priya Sharma',   'priya.sharma.cse22@itbhu.ac.in',   'GSMC Hostel',     '9876500003', 'user'),
      ('a0000000-0000-0000-0000-000000000004'::uuid, 'Aman Gupta',     'aman.gupta.civ23@itbhu.ac.in',     'Rajputana Hostel','9876500004', 'user'),
      ('a0000000-0000-0000-0000-000000000005'::uuid, 'Karan Mehta',    'karan.mehta.eee24@itbhu.ac.in',    'P.C. Ray Hostel', '9876500005', 'user'),
      ('a0000000-0000-0000-0000-000000000006'::uuid, 'Rohan Sinha',    'rohan.sinha.met22@itbhu.ac.in',    'P.C. Ray Hostel', '9876500006', 'user'),
      ('a0000000-0000-0000-0000-000000000007'::uuid, 'SpotDeal Admin', 'spotdeal.admin.adm24@itbhu.ac.in', 'Limbdi Hostel',   '9876500007', 'admin')
    ) as t(id, name, email, hostel, whatsapp, role)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated', r.email,
      extensions.crypt('SpotDeal123!', extensions.gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', r.name),
      '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), r.id, r.id::text,
      jsonb_build_object('sub', r.id::text, 'email', r.email),
      'email', now(), now(), now()
    )
    on conflict do nothing;

    -- Fill the columns the trigger does not know about (hostel / whatsapp / role).
    update public.profiles
       set hostel = r.hostel,
           whatsapp_number = r.whatsapp,
           role = r.role
     where id = r.id;
  end loop;
end $$;

-- Listings (12 realistic mock items). Seller hostels match: Limbdi and GSMC are
-- girls hostels; P.C. Ray and Rajputana are boys hostels.
insert into public.listings (
  id, college_id, seller_id, title, description, category_id, condition,
  price, original_price, pickup_point, status, reserved_by, reserved_until,
  sold_to, created_at, last_confirmed_at
)
select
  t.id,
  '00000000-0000-0000-0000-000000000001'::uuid,
  t.seller_id,
  t.title,
  t.description,
  (select c.id from public.categories c
    where c.college_id = '00000000-0000-0000-0000-000000000001' and c.slug = t.cat_slug),
  t.condition,
  t.price,
  t.original_price,
  t.pickup_point,
  t.status,
  t.reserved_by,
  t.reserved_until,
  t.sold_to,
  now() - t.age,
  t.last_confirmed_at
from (values
  ('b0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid,
   'BS Grewal Higher Engineering Mathematics',
   '44th edition in clean condition with minimal pencil markings on chapters 2 and 3. Great for 1st and 2nd semester exams.',
   'books', 'Good', 250::numeric, 895::numeric, 'Limbdi Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '2 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000002'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid,
   'Casio fx-991EX ClassWiz Scientific Calculator',
   'Original Casio fx-991EX bought last semester. All buttons crisp, solar + battery working perfectly. Slide cover included.',
   'calculators', 'Like New', 600::numeric, 1450::numeric, 'Library Steps', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '5 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000003'::uuid, 'a0000000-0000-0000-0000-000000000004'::uuid,
   'Hero Sprint 26T Cycle with Lock',
   'Single-speed campus cycle with freshly replaced rear tyre and working number lock. Smooth ride from hostel to lecture halls.',
   'cycles', 'Good', 2400::numeric, 7800::numeric, 'Rajputana Hostel Cycle Stand', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '9 hours', null::timestamptz),

  -- Reserved, still valid: Priya holds it for 18 more hours.
  ('b0000000-0000-0000-0000-000000000004'::uuid, 'a0000000-0000-0000-0000-000000000005'::uuid,
   'Prestige 1.5L Electric Kettle',
   'Stainless steel body, boils water in under 3 minutes. Used lightly for one semester, cleaned and packed in original box.',
   'hostel-gear', 'Like New', 420::numeric, 1199::numeric, 'P.C. Ray Hostel Common Area', 'reserved',
   'a0000000-0000-0000-0000-000000000003'::uuid, now() + interval '18 hours', null::uuid, interval '14 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000005'::uuid, 'a0000000-0000-0000-0000-000000000003'::uuid,
   'Omega Mini Drafter with Sheet Tube',
   'Complete ED kit essentials: sturdy clamp mini drafter, plastic sheet holder tube, and two set squares.',
   'stationery', 'Good', 350::numeric, 950::numeric, 'Canteen', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '20 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000006'::uuid, 'a0000000-0000-0000-0000-000000000006'::uuid,
   'LED Rechargeable Study Lamp',
   '3 brightness modes (warm, neutral, cool). USB-C charging cable included, holds charge for 5+ hours of late-night studying.',
   'electronics', 'New', 290::numeric, 899::numeric, 'P.C. Ray Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '26 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000007'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid,
   'White Cotton Lab Coat (Size M)',
   'Clean, freshly washed white cotton apron/lab coat suitable for Chemistry and Bio labs. No stains or torn buttons.',
   'clothes', 'Like New', 180::numeric, 450::numeric, 'Main Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '34 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000008'::uuid, 'a0000000-0000-0000-0000-000000000004'::uuid,
   'Foldable Wooden Study Table',
   'Bedside foldable laptop table with cup holder and tablet slot. Zero wobble, lightweight to carry.',
   'furniture', 'Good', 380::numeric, 999::numeric, 'Rajputana Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '48 hours', null::timestamptz),

  -- Sold: completed deal with Neha.
  ('b0000000-0000-0000-0000-000000000009'::uuid, 'a0000000-0000-0000-0000-000000000005'::uuid,
   'JBL Go 3 Portable Bluetooth Speaker',
   'Punchy bass, IP67 dust/waterproof. Barely used, selling because I upgraded to headphones.',
   'electronics', 'Fair', 1350::numeric, 2999::numeric, 'Canteen', 'sold',
   null::uuid, null::timestamptz, 'a0000000-0000-0000-0000-000000000002'::uuid, interval '72 hours', null::timestamptz),

  -- Reserved but ALREADY EXPIRED: shows up as "available" via effective_status.
  ('b0000000-0000-0000-0000-000000000010'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid,
   'Room Extension Board (4 Sockets + Surge Guard)',
   'Heavy-duty 3-meter cable extension board with individual switches and overload indicator.',
   'others', 'Good', 220::numeric, 549::numeric, 'GSMC Hostel Gate', 'reserved',
   'a0000000-0000-0000-0000-000000000006'::uuid, now() - interval '3 hours', null::uuid, interval '52 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000011'::uuid, 'a0000000-0000-0000-0000-000000000006'::uuid,
   'boAt Rockerz 255 Neckband Earphones',
   'Wireless neckband with 8-hour playback. Working perfectly, includes charging cable and extra ear tips.',
   'electronics', 'Like New', 900::numeric, 1499::numeric, 'P.C. Ray Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '60 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000012'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid,
   'Yonex GR 303 Badminton Racket',
   'Lightweight aluminium racket, restrung last month at 22 lbs. Fine for hostel court games. Grip in good shape.',
   'others', 'Good', 350::numeric, 950::numeric, 'GSMC Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '66 hours', null::timestamptz)
) as t(id, seller_id, title, description, cat_slug, condition, price, original_price,
       pickup_point, status, reserved_by, reserved_until, sold_to, age, last_confirmed_at)
on conflict (id) do nothing;

-- Listing images (paths only; no need for real files in the bucket). ----------
insert into public.listing_images (id, college_id, listing_id, thumb_path, full_path, position) values
  ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000001/t1.jpg',
   'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000001/f1.jpg', 0),
  ('c0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000002/b0000000-0000-0000-0000-000000000002/t1.jpg',
   'a0000000-0000-0000-0000-000000000002/b0000000-0000-0000-0000-000000000002/f1.jpg', 0),
  ('c0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000004/b0000000-0000-0000-0000-000000000003/t1.jpg',
   'a0000000-0000-0000-0000-000000000004/b0000000-0000-0000-0000-000000000003/f1.jpg', 0),
  ('c0000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000006',
   'a0000000-0000-0000-0000-000000000006/b0000000-0000-0000-0000-000000000006/t1.jpg',
   'a0000000-0000-0000-0000-000000000006/b0000000-0000-0000-0000-000000000006/f1.jpg', 0)
on conflict (id) do nothing;

-- Reservation history -------------------------------------------------------
insert into public.reservations (id, college_id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_time_note, expires_at, created_at) values
  ('d0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000005',
   'active', 'P.C. Ray Hostel Common Area', 'Evening, around 7 pm', now() + interval '18 hours', now() - interval '6 hours'),
  ('d0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000002',
   'expired', 'GSMC Hostel Gate', 'After lunch', now() - interval '3 hours', now() - interval '27 hours'),
  ('d0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000005',
   'completed', 'Canteen', 'Handed over', now() - interval '2 days', now() - interval '3 days')
on conflict (id) do nothing;

-- Saved listings ------------------------------------------------------------
insert into public.saved_listings (id, college_id, user_id, listing_id) values
  ('e0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001'),
  ('e0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002'),
  ('e0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000006')
on conflict (id) do nothing;

-- Buyer requests ------------------------------------------------------------
insert into public.requests (id, college_id, requester_id, title, description, category_id, budget, expires_at, status) values
  ('f0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003',
   'Scientific calculator Casio fx-991EX', 'Need before mid-sem exams next week. Must have working solar panel.',
   (select id from public.categories where college_id = '00000000-0000-0000-0000-000000000001' and slug = 'calculators'),
   700, now() + interval '10 days', 'matched'),
  ('f0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004',
   'Single speed campus cycle', 'Decent tyres and working brakes preferred. Pickup near Main Gate or Rajputana.',
   (select id from public.categories where college_id = '00000000-0000-0000-0000-000000000001' and slug = 'cycles'),
   2600, now() + interval '21 days', 'open'),
  ('f0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002',
   'Electric kettle 1.5L', 'For late-night maggi and chai. Should be clean inside.',
   (select id from public.categories where college_id = '00000000-0000-0000-0000-000000000001' and slug = 'hostel-gear'),
   500, now() + interval '4 days', 'open')
on conflict (id) do nothing;

-- Notifications -------------------------------------------------------------
insert into public.notifications (id, college_id, user_id, type, payload, read_at, created_at) values
  ('11000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000005',
   'reservation_update', jsonb_build_object('listing_id', 'b0000000-0000-0000-0000-000000000004', 'title', 'New reservation', 'message', 'Priya reserved your Prestige Electric Kettle for 24 hours.'),
   null, now() - interval '6 hours'),
  ('11000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002',
   'status_change', jsonb_build_object('listing_id', 'b0000000-0000-0000-0000-000000000009', 'title', 'Deal confirmed', 'message', 'Your JBL speaker deal was marked sold.'),
   now() - interval '1 day', now() - interval '3 days'),
  ('11000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006',
   'reservation_update', jsonb_build_object('listing_id', 'b0000000-0000-0000-0000-000000000010', 'title', 'Reservation expired', 'message', 'Your hold on the extension board expired.'),
   null, now() - interval '3 hours')
on conflict (id) do nothing;

-- Reports -------------------------------------------------------------------
insert into public.reports (id, college_id, reporter_id, listing_id, reason, details, status) values
  ('22000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003',
   'b0000000-0000-0000-0000-000000000006', 'Wrong category', 'This looks more like a study lamp than generic electronics.', 'open')
on conflict (id) do nothing;

-- =============================================================================
-- Done. /docs/SETUP.md has the verification queries and expected results.
-- =============================================================================

-- Tell PostgREST (the REST API layer) to reload its schema cache right away, so
-- the new tables / views / functions are visible immediately instead of waiting
-- for the next automatic reload.
notify pgrst, 'reload schema';
