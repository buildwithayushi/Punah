-- =============================================================================
-- SpotDeal - reservation chat + private WhatsApp contact
-- =============================================================================
-- * public.reservation_messages lets the buyer and the seller of a reservation
--   talk to each other.
-- * RLS: only the two participants of that reservation can read or write.
-- * Triggers (never the client) enforce the 30-message cap, a simple rate limit,
--   and create the `new_message` notification for the other person.
-- * get_contact only ever returns the other person's WhatsApp number for an
--   ACTIVE reservation between the two users. The profiles.whatsapp_number
--   column is not granted to authenticated, so it can never leak via a normal
--   select / view / API response.
--
-- Idempotent: safe to run more than once.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1) reservation_messages table
-- ---------------------------------------------------------------------------
create table if not exists public.reservation_messages (
  id             uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  college_id     uuid not null references public.colleges(id),
  sender_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body           text not null,
  created_at     timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'reservation_messages_body_len') then
    alter table public.reservation_messages
      add constraint reservation_messages_body_len
      check (char_length(body) between 1 and 300);
  end if;
end $$;

create index if not exists reservation_messages_res_idx
  on public.reservation_messages (reservation_id, created_at);

alter table public.reservation_messages enable row level security;


-- ---------------------------------------------------------------------------
-- 2) RLS - participants only
-- ---------------------------------------------------------------------------
drop policy if exists "reservation messages readable by participants" on public.reservation_messages;
create policy "reservation messages readable by participants"
  on public.reservation_messages
  for select
  to authenticated
  using (
    public.is_active_user()
    and exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and (r.buyer_id = auth.uid() or r.seller_id = auth.uid())
    )
  );

drop policy if exists "reservation messages insert by participants" on public.reservation_messages;
create policy "reservation messages insert by participants"
  on public.reservation_messages
  for insert
  to authenticated
  with check (
    public.is_active_user()
    and sender_id = auth.uid()
    and exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and (r.buyer_id = auth.uid() or r.seller_id = auth.uid())
    )
  );

-- Column-level grants: read + insert only (no edits, no deletes).
grant select, insert on public.reservation_messages to authenticated;
revoke update, delete on public.reservation_messages from authenticated, anon;


-- ---------------------------------------------------------------------------
-- 3) Triggers: validation + cap + rate limit, and the notification
-- ---------------------------------------------------------------------------
-- BEFORE INSERT: normalise the body, fill college_id from the reservation
-- (so the client never sends it), enforce the 30-message cap and a basic
-- rate limit (max 8 messages / minute per sender for that conversation).
create or replace function public.reservation_messages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count  integer;
  v_recent integer;
begin
  new.body := btrim(coalesce(new.body, ''));
  if new.body = '' then
    raise exception 'Message cannot be empty' using errcode = '22023';
  end if;
  if char_length(new.body) > 300 then
    raise exception 'Message is too long (300 characters maximum)' using errcode = '22023';
  end if;

  select college_id into new.college_id
  from public.reservations where id = new.reservation_id;

  select count(*) into v_count
  from public.reservation_messages
  where reservation_id = new.reservation_id;
  if v_count >= 30 then
    raise exception 'This conversation has reached the 30-message limit' using errcode = '22023';
  end if;

  select count(*) into v_recent
  from public.reservation_messages
  where reservation_id = new.reservation_id
    and sender_id = new.sender_id
    and created_at > now() - interval '1 minute';
  if v_recent >= 8 then
    raise exception 'You are sending messages too quickly. Please wait a moment.' using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists reservation_messages_before_insert on public.reservation_messages;
create trigger reservation_messages_before_insert
  before insert on public.reservation_messages
  for each row execute function public.reservation_messages_before_insert();

-- AFTER INSERT: notify the other participant (buyer <-> seller).
create or replace function public.reservation_messages_notify()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_res   public.reservations;
  v_other uuid;
  v_title text;
begin
  select * into v_res from public.reservations where id = new.reservation_id;
  if not found then
    return new;
  end if;

  v_other := case when new.sender_id = v_res.buyer_id then v_res.seller_id else v_res.buyer_id end;
  if v_other is null then
    return new;
  end if;

  select title into v_title from public.listings where id = v_res.listing_id;

  perform public.notify_user(
    v_other, v_res.college_id, 'new_message',
    jsonb_build_object(
      'listing_id', v_res.listing_id,
      'reservation_id', v_res.id,
      'title', 'New message',
      'message', 'New message about "' || coalesce(v_title, 'your item') || '": ' || left(new.body, 60)
    )
  );

  return new;
end;
$$;

drop trigger if exists reservation_messages_notify on public.reservation_messages;
create trigger reservation_messages_notify
  after insert on public.reservation_messages
  for each row execute function public.reservation_messages_notify();


-- ---------------------------------------------------------------------------
-- 4) get_contact - the ONLY way to see another user's WhatsApp number
-- ---------------------------------------------------------------------------
-- Returns the other person's number only when there is an ACTIVE reservation
-- between the caller and them. Also returns the reservation id so the client
-- can deep-link / build the prefilled wa.me message.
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

  if not public.is_active_user() then
    return jsonb_build_object('ok', false, 'code', 'account_inactive');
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
                            'whatsapp_number', v_number, 'reservation_id', v_res.id);
end;
$$;


-- ---------------------------------------------------------------------------
-- 5) Execute privileges
-- ---------------------------------------------------------------------------
grant execute on function public.get_contact(uuid) to authenticated;


-- =============================================================================
-- Done.
-- =============================================================================

notify pgrst, 'reload schema';
