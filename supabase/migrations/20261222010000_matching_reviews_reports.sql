-- =============================================================================
-- SpotDeal - request matching, reviews and reports
-- =============================================================================
-- * Request matching: one SQL function (`request_matches_listing`) decides if a
--   listing fits an open buyer request (normalised keyword overlap + category
--   bonus, with a pg_trgm similarity fallback, inside budget). `/src/utils/
--   matching.js` mirrors the same rules in pure JS. A trigger on new listings
--   notifies matching requesters (`request_matched`).
-- * `i_have_this` lets a seller offer one of their listings to a request and
--   notifies the requester (`i_have_this`).
-- * Reviews are only allowed for the buyer AFTER they confirm_received, one per
--   reservation; an aggregate view powers seller ratings.
-- * Reports: one open report per reporter per listing, and admin Remove /
--   Dismiss goes through `admin_resolve_report` (admin role checked in the DB)
--   which also notifies the reporter (`report_update`).
--
-- Idempotent: safe to run more than once.
-- =============================================================================


-- ===========================================================================
-- PART A - Request matching
-- ===========================================================================

-- Stop words shared with /src/utils/matching.js. Update both together.
create or replace function public.match_keywords(p_text text)
returns text[]
language sql
immutable
set search_path = public, pg_temp
as $$
  select coalesce(array_agg(distinct w order by w), '{}'::text[])
  from unnest(regexp_split_to_array(lower(coalesce(p_text, '')), '[^a-z0-9]+')) as w
  where length(w) >= 2
    and w <> all (array['the','and','for','with','need','want','looking',
                        'any','from','near','good','used','clean','urgent']::text[]);
$$;

-- Deterministic part of the match: shared normalised keywords + a category
-- bonus. Mirrors matchScore() in src/utils/matching.js.
create or replace function public.match_score(
  p_req_title text, p_req_desc text, p_req_category uuid,
  p_listing_title text, p_listing_desc text, p_listing_category uuid,
  p_listing_category_name text
)
returns numeric
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_req     text[];
  v_lst     text[];
  v_overlap integer;
begin
  v_req := public.match_keywords(coalesce(p_req_title, '') || ' ' || coalesce(p_req_desc, ''));
  v_lst := public.match_keywords(
    coalesce(p_listing_title, '') || ' ' ||
    coalesce(p_listing_category_name, '') || ' ' ||
    coalesce(p_listing_desc, '')
  );

  select count(*) into v_overlap
  from unnest(v_lst) as t(tok)
  where t.tok = any (v_req);

  return v_overlap
    + case
        when p_req_category is not null
         and p_listing_category is not null
         and p_req_category = p_listing_category
        then 1.5
        else 0
      end;
end;
$$;

-- Full rule: inside budget AND (keyword score >= 2 OR titles are fuzzy-similar).
create or replace function public.request_matches_listing(
  p_req_title text, p_req_desc text, p_req_category uuid, p_req_budget numeric,
  p_listing_title text, p_listing_desc text, p_listing_category uuid,
  p_listing_category_name text, p_listing_price numeric
)
returns boolean
language sql
immutable
set search_path = public, extensions, pg_temp
as $$
  select (p_req_budget is null or p_listing_price is null or p_listing_price <= p_req_budget)
    and (
      public.match_score(p_req_title, p_req_desc, p_req_category,
                         p_listing_title, p_listing_desc, p_listing_category,
                         p_listing_category_name) >= 2
      or coalesce(similarity(coalesce(p_req_title, ''), coalesce(p_listing_title, '')), 0) > 0.45
    );
$$;

-- Notify every open request that a freshly listed item can satisfy.
create or replace function public.match_requests_for_listing(p_listing_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_listing  public.listings;
  v_cat_name text;
  r          record;
  n          integer := 0;
begin
  select * into v_listing from public.listings where id = p_listing_id;
  if not found then
    return 0;
  end if;
  if v_listing.status <> 'available' then
    return 0;
  end if;

  select name into v_cat_name from public.categories where id = v_listing.category_id;

  for r in
    select * from public.requests q
    where q.status = 'open'
      and q.expires_at > now()
      and q.college_id = v_listing.college_id
      and q.requester_id <> v_listing.seller_id
      and (q.budget is null or v_listing.price is null or v_listing.price <= q.budget)
      and public.request_matches_listing(
            q.title, q.description, q.category_id, q.budget,
            v_listing.title, v_listing.description, v_listing.category_id,
            v_cat_name, v_listing.price)
    order by q.created_at
  loop
    perform public.notify_user(
      r.requester_id, v_listing.college_id, 'request_matched',
      jsonb_build_object(
        'listing_id', v_listing.id,
        'request_id', r.id,
        'title', 'A listing matches your request',
        'message', '"' || v_listing.title || '" matches your request "' || r.title || '".'
      )
    );
    n := n + 1;
  end loop;

  return n;
end;
$$;

-- Trigger: every new available listing is matched against open requests.
create or replace function public.listings_match_requests()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'available' then
    perform public.match_requests_for_listing(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists listings_match_requests on public.listings;
create trigger listings_match_requests
  after insert on public.listings
  for each row execute function public.listings_match_requests();

create index if not exists requests_open_match_idx
  on public.requests (college_id, expires_at)
  where status = 'open';


-- "I have this" - a seller offers one of their available listings.
create or replace function public.i_have_this(p_request_id uuid, p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_req     public.requests;
  v_listing public.listings;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;
  if not public.is_active_user() then
    return jsonb_build_object('ok', false, 'code', 'account_inactive',
                              'message', 'Your account is suspended or has no profile.');
  end if;

  select * into v_req from public.requests where id = p_request_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'request_not_found',
                              'message', 'That request no longer exists.');
  end if;
  if v_req.status <> 'open' then
    return jsonb_build_object('ok', false, 'code', 'request_closed',
                              'message', 'This request is no longer open.');
  end if;
  if v_req.requester_id = v_uid then
    return jsonb_build_object('ok', false, 'code', 'own_request',
                              'message', 'You cannot respond to your own request.');
  end if;

  select * into v_listing from public.listings where id = p_listing_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found',
                              'message', 'Pick one of your listings.');
  end if;
  if v_listing.seller_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_owner',
                              'message', 'You can only offer your own listing.');
  end if;
  if v_listing.status <> 'available' then
    return jsonb_build_object('ok', false, 'code', 'unavailable',
                              'message', 'That listing is not available right now.');
  end if;

  perform public.notify_user(
    v_req.requester_id, v_req.college_id, 'i_have_this',
    jsonb_build_object(
      'listing_id', v_listing.id,
      'request_id', v_req.id,
      'title', 'Someone has your item',
      'message', 'A seller has "' || v_listing.title || '" for your request "' || v_req.title || '".'
    )
  );

  return jsonb_build_object('ok', true, 'code', 'notified', 'listing_id', v_listing.id);
end;
$$;


-- ===========================================================================
-- PART B - Reviews
-- ===========================================================================

-- Tie each review to the reservation it came from, so a review is unique per
-- completed deal and cannot be re-written arbitrarily.
alter table public.reviews
  add column if not exists reservation_id uuid references public.reservations(id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'reviews_reservation_id_key') then
    alter table public.reviews add constraint reviews_reservation_id_key unique (reservation_id);
  end if;
end $$;

-- Only the buyer, only after confirm_received, one review per reservation.
create or replace function public.create_review(p_listing_id uuid, p_rating integer, p_body text default '')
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
    return jsonb_build_object('ok', false, 'code', 'not_authenticated',
                              'message', 'You must be signed in to leave a review.');
  end if;
  if not public.is_active_user() then
    return jsonb_build_object('ok', false, 'code', 'account_inactive');
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    return jsonb_build_object('ok', false, 'code', 'bad_rating',
                              'message', 'Rating must be between 1 and 5.');
  end if;

  select * into v_listing from public.listings where id = p_listing_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found',
                              'message', 'That listing does not exist.');
  end if;

  if v_listing.seller_id = v_uid then
    raise exception 'You cannot review your own listing' using errcode = '42501';
  end if;

  -- The reviewer must be the buyer of a completed reservation for this listing.
  select * into v_res
  from public.reservations
  where listing_id = p_listing_id
    and buyer_id = v_uid
    and status = 'completed'
  order by created_at desc limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_confirmed',
      'message', 'You can review the seller only after you confirm you received the item.');
  end if;

  insert into public.reviews
    (college_id, listing_id, reviewer_id, seller_id, rating, body, reservation_id)
  values
    (v_listing.college_id, p_listing_id, v_uid, v_listing.seller_id,
     p_rating, coalesce(p_body, ''), v_res.id)
  on conflict (reservation_id) do update
    set rating = excluded.rating,
        body   = excluded.body;

  return jsonb_build_object('ok', true, 'code', 'reviewed');
end;
$$;

-- Seller rating aggregate (shown on seller cards via listings_public).
create or replace view public.seller_ratings
with (security_invoker = true)
as
select
  seller_id,
  round(avg(rating)::numeric, 2) as rating_avg,
  count(*)::integer            as rating_count
from public.reviews
group by seller_id;

grant select on public.seller_ratings to authenticated;


-- ===========================================================================
-- PART C - Reports
-- ===========================================================================

-- One open report per reporter per listing.
create unique index if not exists reports_one_open_per_reporter
  on public.reports (reporter_id, listing_id)
  where status in ('open', 'reviewing');

-- Friendly duplicate handling instead of a raw unique-violation.
create or replace function public.report_listing(p_listing_id uuid, p_reason text, p_details text default null)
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

  if exists (
    select 1 from public.reports
    where reporter_id = v_uid and listing_id = p_listing_id
      and status in ('open', 'reviewing')
  ) then
    return jsonb_build_object('ok', false, 'code', 'already_reported',
      'message', 'You already reported this listing. Our team is on it.');
  end if;

  insert into public.reports (college_id, reporter_id, listing_id, reason, details)
  values (v_listing.college_id, v_uid, p_listing_id, p_reason, nullif(p_details, ''));

  return jsonb_build_object('ok', true, 'code', 'reported');
end;
$$;

-- Admin decision: remove (pause the listing) or dismiss. Notifies the reporter.
create or replace function public.admin_resolve_report(p_report_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report  public.reports;
  v_listing public.listings;
  v_title   text;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;
  if not public.is_admin() then
    raise exception 'Only admins can resolve reports' using errcode = '42501';
  end if;
  if p_action not in ('remove', 'dismiss') then
    return jsonb_build_object('ok', false, 'code', 'bad_action',
                              'message', 'Action must be "remove" or "dismiss".');
  end if;

  select * into v_report from public.reports where id = p_report_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'report_not_found');
  end if;
  if v_report.status in ('resolved', 'dismissed') then
    return jsonb_build_object('ok', false, 'code', 'already_resolved',
                              'message', 'This report was already handled.');
  end if;

  if p_action = 'remove' then
    update public.reports set status = 'resolved' where id = p_report_id;
    if v_report.listing_id is not null then
      update public.listings
         set status = 'paused', updated_at = now()
       where id = v_report.listing_id
       returning * into v_listing;
      v_title := v_listing.title;
    end if;
  else
    update public.reports set status = 'dismissed' where id = p_report_id;
    if v_report.listing_id is not null then
      select title into v_title from public.listings where id = v_report.listing_id;
    end if;
  end if;

  perform public.notify_user(
    v_report.reporter_id, v_report.college_id, 'report_update',
    jsonb_build_object(
      'listing_id', v_report.listing_id,
      'report_id', v_report.id,
      'title', case when p_action = 'remove' then 'Report actioned' else 'Report reviewed' end,
      'message', case
        when p_action = 'remove'
          then 'Thanks for the report. We removed "' || coalesce(v_title, 'the listing') || '".'
        else 'Thanks for the report. We reviewed "' || coalesce(v_title, 'the listing') || '" and took no further action.'
      end
    )
  );

  return jsonb_build_object('ok', true, 'code', p_action, 'report_id', v_report.id);
end;
$$;


-- ===========================================================================
-- PART D - listings_public: add seller rating aggregate
-- ===========================================================================
-- Two extra trailing columns. Column order is unchanged for existing columns,
-- so this stays a valid create-or-replace.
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
    when l.status = 'available'
         and l.stale_notified_at is not null
         and coalesce(l.last_confirmed_at, l.created_at) <= now() - interval '21 days'
      then 'paused'
    else l.status
  end as effective_status,
  l.reserved_until,
  l.created_at,
  l.updated_at,
  p.name       as seller_name,
  p.avatar_url as seller_avatar_url,
  p.department as seller_department,
  h.name       as seller_hostel,
  h.id         as seller_hostel_id,
  h.type       as seller_hostel_type,
  p.batch_year as seller_batch_year,
  coalesce(
    (select array_agg(li.thumb_path order by li.position, li.created_at)
       from public.listing_images li where li.listing_id = l.id),
    '{}'::text[]
  ) as thumb_images,
  coalesce(
    (select array_agg(li.full_path order by li.position, li.created_at)
       from public.listing_images li where li.listing_id = l.id),
    '{}'::text[]
  ) as full_images,
  (select round(avg(r.rating)::numeric, 2)
     from public.reviews r where r.seller_id = l.seller_id) as seller_rating_avg,
  (select count(*)::integer
     from public.reviews r where r.seller_id = l.seller_id) as seller_rating_count
from public.listings l
left join public.categories c on c.id = l.category_id
left join public.profiles   p on p.id = l.seller_id
left join public.hostels    h on h.id = p.hostel_id;


-- ===========================================================================
-- PART E - Execute privileges
-- ===========================================================================
revoke execute on function public.match_requests_for_listing(uuid) from public, anon;
revoke execute on function public.i_have_this(uuid, uuid) from public, anon;
revoke execute on function public.admin_resolve_report(uuid, text) from public, anon;

grant execute on function public.match_keywords(text) to authenticated;
grant execute on function public.match_score(text, text, uuid, text, text, uuid, text) to authenticated;
grant execute on function public.request_matches_listing(text, text, uuid, numeric, text, text, uuid, text, numeric) to authenticated;
grant execute on function public.match_requests_for_listing(uuid) to authenticated;
grant execute on function public.i_have_this(uuid, uuid) to authenticated;
grant execute on function public.create_review(uuid, integer, text) to authenticated;
grant execute on function public.report_listing(uuid, text, text) to authenticated;
grant execute on function public.admin_resolve_report(uuid, text) to authenticated;


-- =============================================================================
-- Done.
-- =============================================================================

notify pgrst, 'reload schema';
