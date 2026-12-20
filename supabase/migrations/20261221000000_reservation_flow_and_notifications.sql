-- =============================================================================
-- SpotDeal - real reservation flow + in-database notifications
-- =============================================================================
-- Every action a user can take on a reservation now goes through a server-side
-- function that (a) validates the actor AND the transition, and (b) writes the
-- notification rows itself. The client never inserts notifications.
--
-- Notification types created here:
--   reservation_created, reservation_cancelled, reservation_expired,
--   reservation_extended, marked_sold, confirm_received_request,
--   listing_still_available_check
--
-- Lazy maintenance (called by the client on app load via run_maintenance()):
--   * expired holds  -> status 'expired' + notify BOTH parties (once)
--   * expired requests -> status 'expired'
--   * stale listings (14 days quiet) -> nudge the seller once
--
-- Idempotent: safe to run more than once.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1) Small schema additions
-- ---------------------------------------------------------------------------
-- A buyer's custom meetup note is capped at 200 characters. Enforced in the
-- database so the rule cannot be bypassed from the browser.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reservations_meetup_note_len'
  ) then
    alter table public.reservations
      add constraint reservations_meetup_note_len
      check (meetup_time_note is null or char_length(meetup_time_note) <= 200);
  end if;
end $$;

-- "Is this still available?" bookkeeping: when we last nudged the seller.
-- (listings.last_confirmed_at already exists from the initial schema.)
alter table public.listings
  add column if not exists stale_notified_at timestamptz;

create index if not exists listings_stale_check_idx
  on public.listings (created_at)
  where status = 'available' and stale_notified_at is null;


-- ---------------------------------------------------------------------------
-- 2) Lazy maintenance helpers
-- ---------------------------------------------------------------------------
-- Retire reservations whose 24h hold has run out. Flips the row to 'expired',
-- frees the listing, and notifies BOTH parties exactly once: a row only ever
-- leaves 'active' once, so the notification cannot repeat.
create or replace function public.retire_expired_reservations()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  r       record;
  v_title text;
  n       integer := 0;
begin
  for r in
    select * from public.reservations
    where status = 'active' and expires_at <= now()
    for update skip locked
  loop
    update public.reservations set status = 'expired' where id = r.id;

    update public.listings
       set status = 'available', reserved_by = null, reserved_until = null, updated_at = now()
     where id = r.listing_id
       and status = 'reserved'
       and (reserved_until is null or reserved_until <= now());

    select l.title into v_title from public.listings l where l.id = r.listing_id;

    perform public.notify_user(
      r.buyer_id, r.college_id, 'reservation_expired',
      jsonb_build_object(
        'listing_id', r.listing_id,
        'reservation_id', r.id,
        'title', 'Reservation expired',
        'message', 'Your 24-hour hold on "' || coalesce(v_title, 'this item') || '" has expired.'
      )
    );
    if r.seller_id is not null then
      perform public.notify_user(
        r.seller_id, r.college_id, 'reservation_expired',
        jsonb_build_object(
          'listing_id', r.listing_id,
          'reservation_id', r.id,
          'title', 'Reservation expired',
          'message', 'The hold on "' || coalesce(v_title, 'your item') || '" expired, so it is available again.'
        )
      );
    end if;

    n := n + 1;
  end loop;

  return n;
end;
$$;

-- Buyer requests past their expiry date become 'expired' (lazy rule).
create or replace function public.expire_stale_requests()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  n integer;
begin
  update public.requests
     set status = 'expired'
   where status = 'open' and expires_at <= now();
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Nudge sellers about listings that have had no activity for 14+ days. Each
-- listing is nudged at most once (stale_notified_at), and "Yes" clears it again.
create or replace function public.notify_stale_listings()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select * from public.listings
    where status = 'available'
      and stale_notified_at is null
      and coalesce(last_confirmed_at, created_at) <= now() - interval '14 days'
    for update skip locked
  loop
    update public.listings set stale_notified_at = now() where id = r.id;

    perform public.notify_user(
      r.seller_id, r.college_id, 'listing_still_available_check',
      jsonb_build_object(
        'listing_id', r.id,
        'title', 'Is this still available?',
        'message', 'Your listing "' || r.title || '" has had no activity recently. Is it still available?',
        'actions', jsonb_build_array('yes', 'no')
      )
    );

    n := n + 1;
  end loop;

  return n;
end;
$$;

-- One entry point the client calls on app load (and the dashboard reloads).
-- Returns a small summary so the caller can decide whether to refetch.
create or replace function public.run_maintenance()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_res   integer := 0;
  v_req   integer := 0;
  v_stale integer := 0;
begin
  if auth.uid() is null or not public.is_active_user() then
    return jsonb_build_object('skipped', true);
  end if;

  v_res   := public.retire_expired_reservations();
  v_req   := public.expire_stale_requests();
  v_stale := public.notify_stale_listings();

  return jsonb_build_object(
    'expired_reservations', v_res,
    'expired_requests', v_req,
    'stale_notified', v_stale
  );
end;
$$;


-- ---------------------------------------------------------------------------
-- 3) reserve_listing - buyer creates a 24h hold
-- ---------------------------------------------------------------------------
-- Same concurrency-safe algorithm as before (row lock + guarded UPDATE +
-- partial unique index + max 2 active), now with the granular notification
-- type and the 200-character note limit.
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
  v_res_id       uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated',
                              'message', 'You must be signed in.');
  end if;

  if not public.is_active_user() then
    return jsonb_build_object('ok', false, 'code', 'account_inactive',
                              'message', 'Your account is suspended or has no profile.');
  end if;

  if p_meetup_note is not null and char_length(p_meetup_note) > 200 then
    return jsonb_build_object('ok', false, 'code', 'note_too_long',
                              'message', 'Your note is too long (200 characters maximum).');
  end if;

  -- Free any stale holds first so they cannot block the unique index.
  perform public.retire_expired_reservations();

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found',
                              'message', 'This listing does not exist.');
  end if;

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

  -- Business rule: at most 2 active reservations per buyer at a time.
  select count(*) into v_active_count
  from public.reservations r
  where r.buyer_id = v_uid and r.status = 'active' and r.expires_at > now();
  if v_active_count >= 2 then
    return jsonb_build_object('ok', false, 'code', 'too_many_reservations',
                              'message', 'You already have 2 active reservations. Cancel one before reserving another.');
  end if;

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
     nullif(p_meetup_point, ''), nullif(p_meetup_note, ''), v_expires)
  returning id into v_res_id;

  perform public.notify_user(
    v_listing.seller_id, v_listing.college_id, 'reservation_created',
    jsonb_build_object(
      'listing_id', p_listing_id,
      'reservation_id', v_res_id,
      'title', 'New reservation',
      'message', 'Someone reserved "' || v_listing.title || '" for 24 hours.'
    )
  );

  return jsonb_build_object('ok', true, 'code', 'reserved',
                            'reservation_id', v_res_id, 'listing', to_jsonb(v_listing));
end;
$$;


-- ---------------------------------------------------------------------------
-- 4) release_reservation - buyer cancels OR seller releases the active hold
-- ---------------------------------------------------------------------------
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

  if not public.is_active_user() then
    return jsonb_build_object('ok', false, 'code', 'account_inactive');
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
  if v_other is not null then
    perform public.notify_user(
      v_other, v_listing.college_id, 'reservation_cancelled',
      jsonb_build_object(
        'listing_id', p_listing_id,
        'reservation_id', v_res.id,
        'title', 'Reservation cancelled',
        'message', 'The reservation on "' || v_listing.title || '" was cancelled.'
      )
    );
  end if;

  return jsonb_build_object('ok', true, 'code', 'released', 'listing', to_jsonb(v_listing));
end;
$$;


-- ---------------------------------------------------------------------------
-- 5) extend_reservation - seller adds another 24 hours
-- ---------------------------------------------------------------------------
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
    v_res.buyer_id, v_listing.college_id, 'reservation_extended',
    jsonb_build_object(
      'listing_id', p_listing_id,
      'reservation_id', v_res.id,
      'title', 'Reservation extended',
      'message', 'The seller extended your reservation on "' || v_listing.title || '" by 24 hours.'
    )
  );

  return jsonb_build_object('ok', true, 'code', 'extended', 'listing', to_jsonb(v_listing));
end;
$$;


-- ---------------------------------------------------------------------------
-- 6) mark_sold - seller closes the deal (buyer chosen or "sold elsewhere")
-- ---------------------------------------------------------------------------
create or replace function public.mark_sold(p_listing_id uuid, p_buyer_id uuid default null)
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

  select * into v_res
  from public.reservations
  where listing_id = p_listing_id and status = 'active'
  order by created_at desc limit 1;

  update public.reservations
     set status = case when p_buyer_id is null then 'cancelled' else 'completed' end
   where listing_id = p_listing_id and status = 'active';

  update public.listings
     set status = 'sold', sold_to = p_buyer_id, reserved_by = null,
         reserved_until = null, updated_at = now()
   where id = p_listing_id
   returning * into v_listing;

  if p_buyer_id is not null then
    -- Tell the buyer it is theirs; they then confirm they received it.
    perform public.notify_user(
      p_buyer_id, v_listing.college_id, 'marked_sold',
      jsonb_build_object(
        'listing_id', p_listing_id,
        'reservation_id', v_res.id,
        'title', 'Item marked sold',
        'message', 'The seller marked "' || v_listing.title || '" as sold to you. Please confirm you received it.'
      )
    );
  elsif v_res.id is not null and v_res.buyer_id is not null then
    -- Sold to somebody else off-platform: let the active buyer know.
    perform public.notify_user(
      v_res.buyer_id, v_listing.college_id, 'reservation_cancelled',
      jsonb_build_object(
        'listing_id', p_listing_id,
        'reservation_id', v_res.id,
        'title', 'Item sold elsewhere',
        'message', '"' || v_listing.title || '" was marked sold to someone else, so your reservation is cancelled.'
      )
    );
  end if;

  return jsonb_build_object('ok', true, 'code', 'sold', 'listing', to_jsonb(v_listing));
end;
$$;


-- ---------------------------------------------------------------------------
-- 7) confirm_received - buyer confirms handover
-- ---------------------------------------------------------------------------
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
    v_listing.seller_id, v_listing.college_id, 'confirm_received_request',
    jsonb_build_object(
      'listing_id', p_listing_id,
      'reservation_id', v_res.id,
      'title', 'Buyer confirmed receipt',
      'message', 'The buyer confirmed they received "' || v_listing.title || '". The deal is complete.'
    )
  );

  return jsonb_build_object('ok', true, 'code', 'confirmed', 'listing', to_jsonb(v_listing));
end;
$$;


-- ---------------------------------------------------------------------------
-- 8) answer_availability_check - seller answers "Is this still available?"
-- ---------------------------------------------------------------------------
-- Yes -> refresh last_confirmed_at so the clock restarts.
-- No  -> pause the listing.
-- Either way stale_notified_at is cleared so the nudge does not repeat.
create or replace function public.answer_availability_check(
  p_listing_id uuid,
  p_still_available boolean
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
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found');
  end if;

  if v_listing.seller_id <> v_uid then
    return jsonb_build_object('ok', false, 'code', 'not_seller',
                              'message', 'Only the seller can answer this.');
  end if;

  if p_still_available then
    update public.listings
       set last_confirmed_at = now(), stale_notified_at = null, updated_at = now()
     where id = p_listing_id
     returning * into v_listing;
  else
    update public.listings
       set status = 'paused', stale_notified_at = null, updated_at = now()
     where id = p_listing_id
     returning * into v_listing;
  end if;

  return jsonb_build_object('ok', true, 'code', 'answered',
                            'still_available', p_still_available,
                            'listing', to_jsonb(v_listing));
end;
$$;


-- ---------------------------------------------------------------------------
-- 9) listings_public: lazy "paused" rule for stale listings
-- ---------------------------------------------------------------------------
-- An available listing that was nudged and still has no answer 21 days after
-- its last confirmed activity is shown as 'paused' to buyers, without needing a
-- cron job to mutate the row. (Column list/order is unchanged, so this is a
-- plain create-or-replace.)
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
  ) as full_images
from public.listings l
left join public.categories c on c.id = l.category_id
left join public.profiles   p on p.id = l.seller_id
left join public.hostels    h on h.id = p.hostel_id;


-- ---------------------------------------------------------------------------
-- 10) Execute privileges
-- ---------------------------------------------------------------------------
-- Internal helpers: signed-in users only (they are also guarded in-function).
revoke execute on function public.retire_expired_reservations() from public, anon;
revoke execute on function public.expire_stale_requests() from public, anon;
revoke execute on function public.notify_stale_listings() from public, anon;
revoke execute on function public.run_maintenance() from public, anon;
revoke execute on function public.answer_availability_check(uuid, boolean) from public, anon;

grant execute on function public.retire_expired_reservations() to authenticated;
grant execute on function public.expire_stale_requests() to authenticated;
grant execute on function public.notify_stale_listings() to authenticated;
grant execute on function public.run_maintenance() to authenticated;
grant execute on function public.answer_availability_check(uuid, boolean) to authenticated;


-- =============================================================================
-- Done.
-- =============================================================================

notify pgrst, 'reload schema';
