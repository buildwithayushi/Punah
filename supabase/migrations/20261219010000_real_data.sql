-- =============================================================================
-- SpotDeal - real data migration
-- =============================================================================
-- Second migration. It turns the seeded demo database into a real one:
--
--   1) hostels        - the full IIT (BHU) hostel list as a table
--   2) profiles       - hostel_id replaces the free-text hostel column
--   3) listings_public- exposes the seller's hostel + batch year
--   4) is_demo        - flags seed rows, then DELETES them (real rows are kept)
--   5) rpcs           - get_public_stats, get_listing_stats, report_listing,
--                       create_review
--   6) guards         - reserve_listing / get_contact / report / review all
--                       RAISE a clear error when the actor is the seller
--   7) ownership      - listings.seller_id defaults to auth.uid() and a trigger
--                       forces it on insert (the client never sends it)
--
-- Safe to run more than once: every statement is idempotent.
--
-- NOTE on demo rows: migration 20261219000000 still contains the original demo
-- seed. On a brand-new project it inserts the demo data and this migration then
-- removes it, which keeps both the old project and fresh installs in the same
-- finished state.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1) HOSTELS
-- ---------------------------------------------------------------------------
-- type is constrained to girls / boys / other. needs_review marks entries whose
-- type we are not fully sure about (see docs/SETUP.md section 4).
create table if not exists public.hostels (
  id            uuid primary key default gen_random_uuid(),
  college_id    uuid not null references public.colleges (id) on delete cascade,
  name          text not null,
  type          text not null check (type in ('girls', 'boys', 'other')),
  display_order integer not null default 0,
  needs_review  boolean not null default false,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (college_id, name)
);

-- Hostels are public reference data (no personal information) and must be
-- readable while onboarding, before the user has a profile - so anon + any
-- signed-in user can read them.
alter table public.hostels enable row level security;

drop policy if exists "hostels are publicly readable" on public.hostels;
create policy "hostels are publicly readable" on public.hostels
  for select to anon, authenticated using (true);

grant select on public.hostels to anon, authenticated;

-- Seeded with fixed ids so re-runs are stable (on conflict (id) do update).
-- display_order: boys 10-130, girls 200-280, other 900+.
insert into public.hostels (id, college_id, name, type, display_order, needs_review) values
  -- Boys
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Aryabhatta I',                'boys',  10, false),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Aryabhatta II',               'boys',  20, false),
  ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Dhanrajgiri I',               'boys',  30, false),
  ('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Dhanrajgiri II',              'boys',  40, false),
  ('20000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Morvi',                       'boys',  50, false),
  ('20000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'Rajputana',                   'boys',  60, false),
  ('20000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'Vishwakarma',                 'boys',  70, false),
  ('20000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'Satish Dhawan',               'boys',  80, false),
  ('20000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', 'Vivekananda',                 'boys',  90, true),
  ('20000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'Visvesvaraya',                'boys', 100, true),
  ('20000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'C.V. Raman',                  'boys', 110, true),
  ('20000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'P.C. Ray',                    'boys', 120, true),
  -- Girls
  ('20000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'Limbdi',                      'girls', 200, false),
  ('20000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'GSMC',                        'girls', 210, false),
  ('20000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'Nivedita Girls',              'girls', 220, false),
  ('20000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001', 'S.C. De Girls',               'girls', 230, false),
  ('20000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000001', 'S.S. Saluja Girls',           'girls', 240, true),
  ('20000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000001', 'IIT (BHU) Girls Hostel 1',    'girls', 250, true),
  ('20000000-0000-0000-0000-000000000019', '00000000-0000-0000-0000-000000000001', 'IIT (BHU) Girls Hostel 2',    'girls', 260, true),
  -- Type not confirmed yet - placed with the boys list but flagged needs_review
  ('20000000-0000-0000-0000-000000000024', '00000000-0000-0000-0000-000000000001', 'S.N. Bose',                   'boys', 130, true),
  ('20000000-0000-0000-0000-000000000025', '00000000-0000-0000-0000-000000000001', 'Dr. S. Ramanujan',            'boys', 140, true),
  -- Other
  ('20000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000001', 'Day scholar',                 'other', 900, false),
  ('20000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', 'Off-campus',                  'other', 910, false),
  ('20000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000001', 'Faculty or staff quarters',   'other', 920, false),
  ('20000000-0000-0000-0000-000000000023', '00000000-0000-0000-0000-000000000001', 'Other',                       'other', 990, false)
on conflict (id) do update set
  name          = excluded.name,
  type          = excluded.type,
  display_order = excluded.display_order,
  needs_review  = excluded.needs_review,
  is_active     = true;


-- ---------------------------------------------------------------------------
-- 2) PROFILES: free-text hostel -> hostel_id
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists hostel_id uuid references public.hostels (id) on delete set null;

-- Backfill from the old text value ("Limbdi Hostel" -> "Limbdi").
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'hostel'
  ) then
    update public.profiles p
       set hostel_id = h.id
      from public.hostels h
     where p.hostel_id is null
       and p.hostel is not null
       and h.college_id = p.college_id
       and lower(h.name) = replace(lower(trim(p.hostel)), ' hostel', '');
  end if;
end $$;

-- The client needs to read/write hostel_id (replacing the old hostel column).
grant select (hostel_id) on public.profiles to authenticated;
grant update (hostel_id) on public.profiles to authenticated;


-- ---------------------------------------------------------------------------
-- 3) listings_public: expose the seller's hostel + batch year
-- ---------------------------------------------------------------------------
-- The view is re-created BEFORE profiles.hostel is dropped, otherwise Postgres
-- would refuse to drop a column the view depends on.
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
  c.name as category_name,
  l.condition,
  l.price,
  l.original_price,
  l.pickup_point,
  l.status,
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
  h.name       as seller_hostel,
  -- appended columns (create or replace may only ADD columns at the end)
  h.id         as seller_hostel_id,
  h.type       as seller_hostel_type,
  p.batch_year as seller_batch_year
from public.listings l
left join public.categories c on c.id = l.category_id
left join public.profiles   p on p.id = l.seller_id
left join public.hostels    h on h.id = p.hostel_id;

-- Search still runs as the caller (security invoker) so RLS applies.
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
      or v.title % p_query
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


-- ---------------------------------------------------------------------------
-- 4) Drop the old free-text hostel column
-- ---------------------------------------------------------------------------
-- Refuses to drop it if any value failed to map to a hostel, so nothing is lost
-- silently.
do $$
declare
  v_unmatched integer;
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'hostel'
  ) then
    select count(*) into v_unmatched
    from public.profiles
    where hostel is not null and hostel_id is null;

    if v_unmatched > 0 then
      raise exception
        'Refusing to drop profiles.hostel: % value(s) did not map to a hostel', v_unmatched;
    end if;

    alter table public.profiles drop column hostel;
  end if;
end $$;


-- ---------------------------------------------------------------------------
-- 5) REMOVE THE DEMO SEED
-- ---------------------------------------------------------------------------
alter table public.listings      add column if not exists is_demo boolean not null default false;
alter table public.profiles      add column if not exists is_demo boolean not null default false;
alter table public.requests      add column if not exists is_demo boolean not null default false;
alter table public.notifications add column if not exists is_demo boolean not null default false;

-- Flag the rows created by the demo seed (identifiable by their fixed ids).
update public.listings      set is_demo = true where is_demo = false and id::text like 'b0000000%';
update public.profiles      set is_demo = true where is_demo = false and id::text like 'a0000000%';
update public.requests      set is_demo = true where is_demo = false and id::text like 'f0000000%';
update public.notifications set is_demo = true where is_demo = false and id::text like '11000000%';

-- Children first, then the parents. Every real (non-demo) row is left untouched.
delete from public.listing_images  where id::text like 'c0000000%';
delete from public.saved_listings  where id::text like 'e0000000%';
delete from public.reservations    where id::text like 'd0000000%';
delete from public.reports         where id::text like '22000000%';
delete from public.notifications   where is_demo;
delete from public.requests        where is_demo;
delete from public.listings        where is_demo;
delete from public.profiles        where is_demo;
-- And the demo auth accounts themselves (their identities cascade).
delete from auth.users             where id::text like 'a0000000%';


-- ---------------------------------------------------------------------------
-- 6) PUBLIC STATS (landing page) - counts only, callable without a login
-- ---------------------------------------------------------------------------
create or replace function public.get_public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'active_listings',  (select count(*) from public.listings where status = 'available'),
    'students',         (select count(*) from public.profiles where status = 'active'),
    'matched_requests', (select count(*) from public.requests where status = 'matched'),
    'items_sold',       (select count(*) from public.listings where status = 'sold')
  );
$$;

-- Small private counters for the "This is your listing" badge.
create or replace function public.get_listing_stats(p_listing_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'saved_count',     (select count(*) from public.saved_listings where listing_id = p_listing_id),
    'enquiries_count', (select count(*) from public.reservations   where listing_id = p_listing_id)
  );
$$;


-- ---------------------------------------------------------------------------
-- 7) REPORTS + REVIEWS
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  college_id  uuid not null references public.colleges (id) on delete cascade,
  listing_id  uuid references public.listings (id) on delete set null,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  seller_id   uuid not null references public.profiles (id) on delete cascade,
  rating      integer not null check (rating between 1 and 5),
  body        text not null default '',
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (reviewer_id, listing_id)
);

alter table public.reviews enable row level security;

drop policy if exists "reviews readable by active users" on public.reviews;
create policy "reviews readable by active users" on public.reviews
  for select to authenticated using (public.is_active_user());

-- Read-only for clients: every write goes through create_review() below.
grant select on public.reviews to authenticated;

-- report_listing(): raises a clear error if the actor is the seller.
create or replace function public.report_listing(
  p_listing_id uuid,
  p_reason     text,
  p_details    text default null
)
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
    raise exception 'You must be signed in to report a listing' using errcode = '42501';
  end if;
  if not public.is_active_user() then
    raise exception 'Your account is not active' using errcode = '42501';
  end if;

  select * into v_listing from public.listings where id = p_listing_id;
  if not found then
    raise exception 'That listing does not exist' using errcode = 'P0002';
  end if;

  if v_listing.seller_id = v_uid then
    raise exception 'You cannot report your own listing' using errcode = '42501';
  end if;

  insert into public.reports (college_id, reporter_id, listing_id, reason, details)
  values (v_listing.college_id, v_uid, p_listing_id, p_reason, nullif(p_details, ''));

  return jsonb_build_object('ok', true);
end;
$$;

-- create_review(): raises a clear error if the actor is the seller.
create or replace function public.create_review(
  p_listing_id uuid,
  p_rating     integer,
  p_body       text default ''
)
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
    raise exception 'You must be signed in to leave a review' using errcode = '42501';
  end if;
  if not public.is_active_user() then
    raise exception 'Your account is not active' using errcode = '42501';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5' using errcode = '22023';
  end if;

  select * into v_listing from public.listings where id = p_listing_id;
  if not found then
    raise exception 'That listing does not exist' using errcode = 'P0002';
  end if;

  if v_listing.seller_id = v_uid then
    raise exception 'You cannot review your own listing' using errcode = '42501';
  end if;

  insert into public.reviews (college_id, listing_id, reviewer_id, seller_id, rating, body)
  values (v_listing.college_id, p_listing_id, v_uid, v_listing.seller_id, p_rating, coalesce(p_body, ''))
  on conflict (reviewer_id, listing_id) do update
    set rating = excluded.rating,
        body   = excluded.body;

  return jsonb_build_object('ok', true);
end;
$$;


-- ---------------------------------------------------------------------------
-- 8) SELLER GUARDS on the existing RPCs
-- ---------------------------------------------------------------------------
-- reserve_listing(): identical to the original, except it now RAISES when the
-- caller owns the listing instead of returning an "own_listing" error object.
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

  -- Selling your own item? That is an error, not a soft "no".
  if v_listing.seller_id = v_uid then
    raise exception 'You cannot reserve your own listing' using errcode = '42501';
  end if;

  if v_listing.status = 'sold' then
    return jsonb_build_object('ok', false, 'code', 'already_sold',
                              'message', 'This item has already been sold.');
  end if;

  if v_listing.status = 'paused' then
    return jsonb_build_object('ok', false, 'code', 'paused',
                              'message', 'This listing is paused by the seller.');
  end if;

  if v_listing.status = 'reserved'
     and v_listing.reserved_until is not null
     and v_listing.reserved_until > now() then
    return jsonb_build_object('ok', false, 'code', 'unavailable',
                              'message', 'This item is already reserved by someone else.');
  end if;

  select count(*) into v_active_count
  from public.reservations r
  where r.buyer_id = v_uid and r.status = 'active' and r.expires_at > now();
  if v_active_count >= 2 then
    return jsonb_build_object('ok', false, 'code', 'too_many_reservations',
                              'message', 'You already have 2 active reservations.');
  end if;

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

-- get_contact(): raises when the caller is the seller (you cannot contact
-- yourself about your own listing).
create or replace function public.get_contact(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid    uuid := auth.uid();
  v_listing public.listings;
  v_res    public.reservations;
  v_number text;
  v_name   text;
  v_party  text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  select * into v_listing from public.listings where id = p_listing_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found');
  end if;

  if v_listing.seller_id = v_uid then
    raise exception 'You cannot contact yourself about your own listing' using errcode = '42501';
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


-- ---------------------------------------------------------------------------
-- 9) LISTING OWNERSHIP - the client never sends seller_id
-- ---------------------------------------------------------------------------
-- seller_id defaults to the caller, and a trigger forces it on insert so a
-- hand-crafted request cannot create a listing in somebody else's name.
alter table public.listings alter column seller_id set default auth.uid();

create or replace function public.force_listing_seller()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null then
    new.seller_id := auth.uid();
    if new.college_id is null then
      select p.college_id into new.college_id from public.profiles p where p.id = auth.uid();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists listings_force_seller on public.listings;
create trigger listings_force_seller
  before insert on public.listings
  for each row execute function public.force_listing_seller();


-- ---------------------------------------------------------------------------
-- 10) EXECUTE PRIVILEGES for the new functions
-- ---------------------------------------------------------------------------
-- Functions get EXECUTE to PUBLIC by default, so explicitly close them down.
revoke execute on function public.report_listing(uuid, text, text) from public, anon;
revoke execute on function public.create_review(uuid, integer, text) from public, anon;
revoke execute on function public.get_listing_stats(uuid) from public, anon;
revoke execute on function public.get_public_stats() from public;

grant execute on function public.report_listing(uuid, text, text) to authenticated;
grant execute on function public.create_review(uuid, integer, text) to authenticated;
grant execute on function public.get_listing_stats(uuid) to authenticated;
-- Public stats are read by the landing page before login.
grant execute on function public.get_public_stats() to anon, authenticated;


-- =============================================================================
-- Done.
-- =============================================================================

notify pgrst, 'reload schema';
