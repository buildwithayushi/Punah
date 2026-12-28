-- =============================================================================
-- SpotDeal - notification type for "received" confirmations
-- =============================================================================
-- The reservation flow already writes all of its notifications inside the
-- SECURITY DEFINER functions (reserve_listing -> reservation_created,
-- release_reservation -> reservation_cancelled, mark_sold -> marked_sold,
-- confirm_received -> ...). The last one was emitting the placeholder type
-- 'confirm_received_request'; this migration renames it to the real
-- 'received_confirmed' (to the seller). The function body is otherwise
-- unchanged.
--
-- Idempotent: safe to run more than once.
-- =============================================================================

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

  -- To the seller: their item was received.
  perform public.notify_user(
    v_listing.seller_id, v_listing.college_id, 'received_confirmed',
    jsonb_build_object(
      'listing_id', p_listing_id,
      'reservation_id', v_res.id,
      'title', 'Item received',
      'message', 'The buyer confirmed they received "' || v_listing.title || '". The deal is complete.'
    )
  );

  return jsonb_build_object('ok', true, 'code', 'confirmed', 'listing', to_jsonb(v_listing));
end;
$$;

grant execute on function public.confirm_received(uuid) to authenticated;

notify pgrst, 'reload schema';
