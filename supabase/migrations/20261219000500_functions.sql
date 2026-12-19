-- =============================================================================
-- SpotDeal - Phase 1 - 0005 server-side functions
--
-- Two kinds of functions live here:
--   1. Helpers used by RLS policies (is_active_user / is_admin). They are
--      SECURITY DEFINER so they can read profiles without triggering the very
--      policies they are used inside of (that would be infinite recursion).
--   2. RPC functions the client calls with supabase.rpc(...). They are the ONLY
--      way to change a listing's status, so every status transition is validated
--      here on the server instead of trusting the browser.
--
-- Every RPC always uses auth.uid() and never accepts a caller-supplied user id.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Is the caller a signed-in user whose profile is active (not suspended)?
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

-- Is the caller an active admin?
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

-- Guard: role and status are privileged columns. RLS decides WHICH ROWS a user
-- may update; this trigger decides WHICH COLUMNS may change. Only an admin (or a
-- server-side context where auth.uid() is null, e.g. the seed / service role)
-- may flip role or status, so a normal user can never promote themselves.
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
-- reserve_listing(listing_id, meetup_point, meetup_note)
-- ---------------------------------------------------------------------------
-- Creates a 24-hour hold on a listing. Returns jsonb:
--   { "ok": true,  "code": "reserved", "listing": {...} }
--   { "ok": false, "code": "<reason>", "message": "..." }
--
-- Why it is safe under concurrency:
--   * the listing row is locked with SELECT ... FOR UPDATE, so two buyers can
--     never both pass the same check; the second waits and then re-reads the
--     committed (reserved) row.
--   * the UPDATE also carries the availability predicate, so even without the
--     lock a second writer would update 0 rows.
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

  -- Lock the row so concurrent reservations are serialised.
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

  -- Retire any stale "active" rows for this listing so the partial unique index
  -- does not block the new reservation.
  update public.reservations
     set status = 'expired'
   where listing_id = p_listing_id
     and status = 'active'
     and expires_at <= now();

  v_expires := now() + interval '24 hours';

  -- Conditional update: only the effectively-available listing is touched.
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

-- ---------------------------------------------------------------------------
-- release_reservation(listing_id) - buyer or seller cancels the active hold.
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

-- ---------------------------------------------------------------------------
-- extend_reservation(listing_id) - seller adds another 24 hours.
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
    v_res.buyer_id, v_listing.college_id, 'reservation_update',
    jsonb_build_object('listing_id', p_listing_id, 'title', 'Reservation extended',
                       'message', 'The seller extended your reservation by 24 hours.')
  );

  return jsonb_build_object('ok', true, 'code', 'extended', 'listing', to_jsonb(v_listing));
end;
$$;

-- ---------------------------------------------------------------------------
-- mark_sold(listing_id, buyer_id) - seller closes the deal.
-- buyer_id NULL means "sold elsewhere" (off-platform).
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

  -- Close any active reservation: completed if we know the buyer, else cancelled.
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

-- ---------------------------------------------------------------------------
-- confirm_received(listing_id) - buyer confirms they got the item.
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
    v_listing.seller_id, v_listing.college_id, 'status_change',
    jsonb_build_object('listing_id', p_listing_id, 'title', 'Deal confirmed',
                       'message', 'The buyer confirmed they received the item.')
  );

  return jsonb_build_object('ok', true, 'code', 'confirmed', 'listing', to_jsonb(v_listing));
end;
$$;

-- ---------------------------------------------------------------------------
-- get_contact(listing_id) - reveal the OTHER party's WhatsApp number, but ONLY
-- when there is an active reservation and the caller is part of it.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- search_listings(query, limit) - typo tolerant marketplace search.
-- This one is SECURITY INVOKER on purpose: it should obey the same RLS rules as
-- a normal query so suspended users see nothing.
-- ---------------------------------------------------------------------------
create or replace function public.search_listings(p_query text, p_limit integer default 30)
returns setof public.listings_public
language sql
stable
security invoker
set search_path = public, pg_temp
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
