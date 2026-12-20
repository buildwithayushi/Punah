-- =============================================================================
-- SpotDeal - make get_contact symmetric (both parties of an active reservation)
-- =============================================================================
-- The first version of get_contact only let the BUYER see the seller's number
-- (it raised "your own listing" when the seller called it). The brief asks for
-- "the other person's number only for an active reservation between the two of
-- them", i.e. both directions.
--
-- Privacy is unchanged: a number is only ever returned to a participant of an
-- ACTIVE reservation, and it is always the OTHER person's number - never your
-- own. The profiles.whatsapp_number column still has no SELECT grant, so this
-- RPC remains the only reveal path.
--
-- Idempotent: safe to run more than once.
-- =============================================================================

create or replace function public.get_contact(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid        uuid := auth.uid();
  v_listing    public.listings;
  v_res        public.reservations;
  v_other      uuid;
  v_number     text;
  v_name       text;
  v_party      text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_authenticated');
  end if;

  if not public.is_active_user() then
    return jsonb_build_object('ok', false, 'code', 'account_inactive');
  end if;

  select * into v_listing from public.listings where id = p_listing_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'listing_not_found');
  end if;

  -- There must be an ACTIVE reservation for this listing that the caller is
  -- part of. This single condition is what keeps the number private.
  select * into v_res
  from public.reservations
  where listing_id = p_listing_id
    and status = 'active'
    and expires_at > now()
    and (buyer_id = v_uid or seller_id = v_uid)
  order by created_at desc
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_active_reservation',
                              'message', 'No active reservation for this listing.');
  end if;

  -- Always the OTHER person, never the caller.
  if v_uid = v_res.buyer_id then
    v_other := v_res.seller_id;
    v_party := 'seller';
  else
    v_other := v_res.buyer_id;
    v_party := 'buyer';
  end if;

  if v_other is null then
    return jsonb_build_object('ok', false, 'code', 'no_counterpart');
  end if;

  select whatsapp_number, name into v_number, v_name
  from public.profiles where id = v_other;

  return jsonb_build_object('ok', true, 'party', v_party, 'name', v_name,
                            'whatsapp_number', v_number, 'reservation_id', v_res.id);
end;
$$;

grant execute on function public.get_contact(uuid) to authenticated;

notify pgrst, 'reload schema';
