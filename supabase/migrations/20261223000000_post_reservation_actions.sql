-- =============================================================================
-- SpotDeal - seller + buyer actions AFTER a reservation
-- =============================================================================
-- Two small fixes so the post-reservation flow is complete:
--
--   1) confirm_received() now also works after the SELLER marked the item sold
--      to the buyer. mark_sold(to buyer) sets the reservation to 'completed',
--      so the old body (which only looked for an 'active' hold) always failed
--      with 'no_active_reservation' exactly when the buyer needed it. The body
--      keeps the active-hold path and adds a sold-to-me path.
--
--   2) listings_public exposes "buyer_confirm_pending" - true when THIS viewer
--      is the buyer the item was sold to and they have not confirmed yet. It is
--      a per-viewer boolean, so no buyer identity leaks.
--
-- Idempotent: safe to run more than once.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1) confirm_received - buyer confirms the handover
-- ---------------------------------------------------------------------------
-- Works in two situations:
--   * there is an 'active' hold on the listing and the caller is its buyer
--     (the buyer confirms right after reserving), or
--   * the listing is 'sold' to the caller and they have not confirmed yet
--     (the seller marked it sold to them and asked them to confirm).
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

  if found then
    -- Active hold: only its buyer may confirm.
    if v_res.buyer_id <> v_uid then
      return jsonb_build_object('ok', false, 'code', 'not_buyer',
                                'message', 'Only the buyer can confirm this reservation.');
    end if;
    update public.reservations set status = 'completed' where id = v_res.id;
  elsif v_listing.status = 'sold' and v_listing.sold_to = v_uid then
    -- Seller already marked it sold to the caller; they confirm receipt now.
    if v_listing.last_confirmed_at is not null then
      return jsonb_build_object('ok', false, 'code', 'already_confirmed',
                                'message', 'You have already confirmed receiving this item.');
    end if;
  elsif v_listing.status = 'sold' then
    return jsonb_build_object('ok', false, 'code', 'not_buyer',
                              'message', 'This item was sold to someone else.');
  else
    return jsonb_build_object('ok', false, 'code', 'no_active_reservation',
                              'message', 'There is no active reservation to confirm.');
  end if;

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

grant execute on function public.confirm_received(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- 2) listings_public - add the per-viewer "buyer_confirm_pending" flag
-- ---------------------------------------------------------------------------
-- Same columns as before, plus one boolean scoped to the caller: it tells a
-- buyer "the seller marked this sold to you - please confirm you received it".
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
     from public.reviews r where r.seller_id = l.seller_id) as seller_rating_count,
  (l.status = 'sold' and l.sold_to = auth.uid() and l.last_confirmed_at is null)
    as buyer_confirm_pending
from public.listings l
left join public.categories c on c.id = l.category_id
left join public.profiles   p on p.id = l.seller_id
left join public.hostels    h on h.id = p.hostel_id;


notify pgrst, 'reload schema';
