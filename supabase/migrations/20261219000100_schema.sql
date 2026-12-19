-- =============================================================================
-- SpotDeal - Phase 1 - 0001 schema
-- Core tables for the campus marketplace.
--
-- Design notes:
--  * Every table carries college_id so we can add more colleges later without a
--    rewrite. Today only IIT (BHU) Varanasi is seeded.
--  * Primary keys are UUIDs generated with gen_random_uuid() so ids are safe to
--    expose to the client (no sequential guessing).
--  * "condition" / "status" / "role" values are constrained with CHECK so the
--    database itself refuses invalid state, not just the UI.
-- =============================================================================

-- Extensions ----------------------------------------------------------------
-- pg_trgm  -> fuzzy/typo tolerant text search ("kettel" matches "kettle").
-- pgcrypto -> gen_random_uuid() and crypt()/gen_salt() used for password hashing.
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- Colleges ------------------------------------------------------------------
-- One row per campus. email_domain is what the signup trigger checks against.
create table if not exists public.colleges (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  short_name   text,
  email_domain text not null unique,
  city         text,
  created_at   timestamptz not null default now()
);

-- Department codes ----------------------------------------------------------
-- Lookup list used to turn the "deptYY" part of a college email into a real
-- department. needs_review flags entries that still need a human check.
create table if not exists public.dept_codes (
  code         text primary key,
  full_name    text not null,
  needs_review boolean not null default true
);

-- Profiles ------------------------------------------------------------------
-- id is the same id as auth.users.id (1:1). The row is created automatically
-- by a trigger when someone signs up, so the client never inserts it directly.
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

-- Categories ----------------------------------------------------------------
-- Per-college categories (Books, Cycles, ...). Kept as rows (not a fixed enum)
-- so each college can rename or reorder them.
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  name       text not null,
  slug       text not null,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  unique (college_id, slug)
);

-- Listings ------------------------------------------------------------------
-- A live reservation is stored directly on the row (reserved_by / reserved_until)
-- so availability checks are a single row read. Full reservation history lives
-- in public.reservations below.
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

-- Listing images ------------------------------------------------------------
-- Only paths inside the listing-images Storage bucket are stored here.
create table if not exists public.listing_images (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  listing_id uuid not null references public.listings (id) on delete cascade,
  thumb_path text not null,
  full_path  text not null,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- Saved listings ------------------------------------------------------------
create table if not exists public.saved_listings (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

-- Buyer requests ------------------------------------------------------------
-- "I want to buy X" posts. expires_at drives the open -> expired transition.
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

-- Notifications -------------------------------------------------------------
-- In-app inbox rows. Written by the server-side RPC functions, never by hand.
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       text not null,
  payload    jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

-- Reports -------------------------------------------------------------------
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

-- Reservations (history) ----------------------------------------------------
-- Append-only log of every hold. Exactly one row per listing may be 'active'
-- at a time (enforced by a partial unique index in the indexes migration).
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

-- Keep listings.updated_at honest on every write ----------------------------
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
