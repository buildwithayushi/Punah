-- =============================================================================
-- SpotDeal - SQL verification tests
--
-- Run AFTER the migrations, in the Supabase SQL editor (or via the CLI). The
-- script prints TEST n PASSED notices and raises an exception if any check
-- fails, so a red result means something is wrong.
--
-- How it fakes different users: Supabase's auth.uid() reads the
-- `request.jwt.claims` setting. We set that value to act as a given user, and
-- use `set role authenticated` where we want RLS to actually apply.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- SETUP: create throwaway users + listings used by the tests.
-- Deleting the auth users first also cleans up anything a previous run created.
-- ---------------------------------------------------------------------------
do $$
declare
  v_college  uuid;
  v_seller   uuid := 'ff000000-0000-0000-0000-000000000001';
  v_a        uuid := 'ff000000-0000-0000-0000-000000000002';
  v_b        uuid := 'ff000000-0000-0000-0000-000000000003';
  v_l1       uuid := 'ff000000-0000-0000-0000-000000001001';  -- for the race test
  v_l2       uuid := 'ff000000-0000-0000-0000-000000001002';  -- for the expiry test
  v_l3       uuid := 'ff000000-0000-0000-0000-000000001003';  -- owned by buyer B, for the privacy test
  v_l4       uuid := 'ff000000-0000-0000-0000-000000001004';  -- reservation + chat + contact (seller-owned)
  v_l6       uuid := 'ff000000-0000-0000-0000-000000001006';  -- mark-sold -> review (seller-owned)
  v_l8       uuid := 'ff000000-0000-0000-0000-000000001008';  -- confirm-received (seller-owned)
  r record;
begin
  -- Seed as "no JWT". The BEFORE INSERT trigger force_listing_seller() stamps
  -- seller_id := auth.uid() whenever a user is signed in, so we must be signed
  -- OUT here or every fixture would be re-owned by whoever ran last.
  perform set_config('request.jwt.claims', '', false);

  select id into v_college from public.colleges where email_domain = 'itbhu.ac.in';
  if v_college is null then
    raise exception 'Seed not found. Run supabase/seed.sql first.';
  end if;

  -- Clean slate for this script's own fixtures.
  delete from auth.users where id in (v_seller, v_a, v_b);

  for r in
    select * from (values
      (v_seller, 'Tester Seller', 'tester.seller.mech25@itbhu.ac.in'),
      (v_a,      'Buyer A',       'buyer.a.cse25@itbhu.ac.in'),
      (v_b,      'Buyer B',       'buyer.b.ece25@itbhu.ac.in')
    ) as t(id, name, email)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated', r.email,
      crypt('SpotDeal123!', gen_salt('bf')), now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', r.name), '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), r.id, r.id::text,
            jsonb_build_object('sub', r.id::text, 'email', r.email), 'email', now(), now(), now());
  end loop;

  insert into public.listings (id, college_id, seller_id, title, description, condition, price, status)
  values (v_l1, v_college, v_seller, 'Concurrency test item', 'used by the SQL test script', 'Good', 100, 'available');

  -- A listing that LOOKS reserved but whose hold expired long ago, plus the
  -- matching history row.
  insert into public.listings (id, college_id, seller_id, title, description, condition, price,
                               status, reserved_by, reserved_until)
  values (v_l2, v_college, v_seller, 'Expired reservation item', 'used by the SQL test script',
          'Good', 100, 'reserved', v_a, now() - interval '1 hour');

  insert into public.reservations (college_id, listing_id, buyer_id, seller_id, status, expires_at)
  values (v_college, v_l2, v_a, v_seller, 'expired', now() - interval '1 hour');

  -- A listing owned by buyer B, plus a notification for B, used by TEST 3 to
  -- prove that A cannot read or edit anything of B's.
  insert into public.listings (id, college_id, seller_id, title, description, condition, price, status)
  values (v_l3, v_college, v_b, 'Buyer B private item', 'used by the SQL test script', 'Good', 100, 'available');

  insert into public.notifications (id, college_id, user_id, type, payload)
  values ('ff000000-0000-0000-0000-000000002001', v_college, v_b, 'new_enquiry',
          jsonb_build_object('title', 'test notification', 'message', 'used by the SQL test script'));

  -- Extra seller-owned listings used by the reservation / message / contact /
  -- mark-sold / confirm-received tests (TESTs 6-11).
  insert into public.listings (id, college_id, seller_id, title, description, condition, price, status)
  values
    (v_l4, v_college, v_seller, 'Reservation flow item', 'used by the SQL test script', 'Good', 100, 'available'),
    (v_l6, v_college, v_seller, 'Mark sold item',       'used by the SQL test script', 'Good', 100, 'available'),
    (v_l8, v_college, v_seller, 'Confirm received item','used by the SQL test script', 'Good', 100, 'available');

  -- Known WhatsApp numbers so the get_contact test can assert exactly what leaks
  -- and what stays hidden. (Set by the script owner; the column has no client grant.)
  update public.profiles set whatsapp_number = '9876500001' where id = v_seller;
  update public.profiles set whatsapp_number = '9876500002' where id = v_a;

  raise notice 'SETUP complete.';
end $$;

-- ---------------------------------------------------------------------------
-- TEST 1 - a non-itbhu email signup is rejected
-- ---------------------------------------------------------------------------
do $$
declare
  v_rejected boolean := false;
  v_msg      text;
begin
  begin
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
      'intruder@gmail.com', crypt('x', gen_salt('bf')), now(), now(), now(), '{}', '{}', '', '', '', ''
    );
  exception when others then
    v_msg := sqlerrm;
    v_rejected := position('itbhu.ac.in' in sqlerrm) > 0;
  end;

  if v_rejected then
    raise notice 'TEST 1 PASSED: non-college signup rejected -> %', v_msg;
  else
    raise exception 'TEST 1 FAILED: an @gmail.com signup was accepted or gave the wrong error';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 2 - two reserve calls on one listing give exactly one winner
-- ---------------------------------------------------------------------------
do $$
declare
  v_a       uuid := 'ff000000-0000-0000-0000-000000000002';
  v_b       uuid := 'ff000000-0000-0000-0000-000000000003';
  v_l1      uuid := 'ff000000-0000-0000-0000-000000001001';
  v_r1      jsonb;
  v_r2      jsonb;
  v_winners integer;
  v_active  integer;
begin
  -- Buyer A tries to reserve.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  v_r1 := public.reserve_listing(v_l1, 'Library Steps', 'Evening');

  -- Buyer B tries to reserve the SAME listing immediately after.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, false);
  v_r2 := public.reserve_listing(v_l1, 'Canteen', 'Morning');

  v_winners := (case when (v_r1 ->> 'ok')::boolean then 1 else 0 end)
             + (case when (v_r2 ->> 'ok')::boolean then 1 else 0 end);

  select count(*) into v_active
  from public.reservations
  where listing_id = v_l1 and status = 'active';

  if v_winners = 1 and v_active = 1 then
    raise notice 'TEST 2 PASSED: exactly one winner (loser code = %)', v_r2 ->> 'code';
  else
    raise exception 'TEST 2 FAILED: winners=%, active reservations=%', v_winners, v_active;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 3 - user A cannot read or edit user B's private data
-- ---------------------------------------------------------------------------
do $$
declare
  v_a             uuid := 'ff000000-0000-0000-0000-000000000002';  -- Buyer A
  v_b             uuid := 'ff000000-0000-0000-0000-000000000003';  -- Buyer B
  v_whatsapp_denied boolean := false;
  v_listing_edits integer := 0;
  v_profile_edits integer := 0;
  v_notif_reads   integer := 0;
begin
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';

  -- (a) A must not be able to select B's whatsapp_number at all.
  begin
    execute 'select whatsapp_number from public.profiles where id = $1' using v_b;
  exception when insufficient_privilege then
    v_whatsapp_denied := true;
  end;

  -- (b) A must not be able to edit B's listing.
  update public.listings set title = 'tampered' where seller_id = v_b;
  get diagnostics v_listing_edits = row_count;

  -- (c) A must not be able to edit B's profile.
  update public.profiles set name = 'tampered' where id = v_b;
  get diagnostics v_profile_edits = row_count;

  -- (d) A must not be able to read B's notifications.
  select count(*) into v_notif_reads from public.notifications where user_id = v_b;

  execute 'reset role';

  if v_whatsapp_denied and v_listing_edits = 0 and v_profile_edits = 0 and v_notif_reads = 0 then
    raise notice 'TEST 3 PASSED: whatsapp hidden, 0 listings edited, 0 profiles edited, 0 notifications read';
  else
    raise exception 'TEST 3 FAILED: whatsapp_denied=%, listing_edits=%, profile_edits=%, notif_reads=%',
      v_whatsapp_denied, v_listing_edits, v_profile_edits, v_notif_reads;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 4 - an expired reservation counts as available
-- ---------------------------------------------------------------------------
do $$
declare
  v_a        uuid := 'ff000000-0000-0000-0000-000000000002';
  v_b        uuid := 'ff000000-0000-0000-0000-000000000003';
  v_l2       uuid := 'ff000000-0000-0000-0000-000000001002';
  v_eff      text;
  v_res      jsonb;
begin
  -- Read the derived status through the view as an active user.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
  select effective_status into v_eff from public.listings_public where id = v_l2;
  execute 'reset role';

  -- And prove it is really bookable by a different buyer.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, false);
  delete from public.reservations where buyer_id = v_b;   -- keep under the 2-active limit on re-runs
  v_res := public.reserve_listing(v_l2);

  if v_eff = 'available' and (v_res ->> 'ok')::boolean then
    raise notice 'TEST 4 PASSED: expired reservation reads as available and is re-reservable';
  else
    raise exception 'TEST 4 FAILED: effective_status=%, reserve ok=%', v_eff, v_res ->> 'ok';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 5 - the seller cannot act on their own listing: reserve / report /
-- review must all RAISE a clear error (section 3 of the brief). get_contact is
-- covered by TEST 8 (it now allows BOTH parties of an active reservation, so it
-- is a legitimate action, not a self-action).
-- ---------------------------------------------------------------------------
do $$
declare
  v_seller         uuid := 'ff000000-0000-0000-0000-000000000001';
  v_l1             uuid := 'ff000000-0000-0000-0000-000000001001';  -- owned by the seller
  v_reserve_raised boolean := false;
  v_report_raised  boolean := false;
  v_review_raised  boolean := false;
  v_msg            text;
begin
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_seller, 'role', 'authenticated')::text, false);

  begin
    perform public.reserve_listing(v_l1);
  exception when others then
    v_reserve_raised := position('own listing' in sqlerrm) > 0;
    v_msg := sqlerrm;
  end;

  begin
    perform public.report_listing(v_l1, 'spam');
  exception when others then
    v_report_raised := position('your own listing' in sqlerrm) > 0;
  end;

  begin
    perform public.create_review(v_l1, 5, 'Great item');
  exception when others then
    v_review_raised := position('your own listing' in sqlerrm) > 0;
  end;

  if v_reserve_raised and v_report_raised and v_review_raised then
    raise notice 'TEST 5 PASSED: seller blocked from reserve/report/review (reserve msg = %)', v_msg;
  else
    raise exception 'TEST 5 FAILED: reserve=%, report=%, review=%',
      v_reserve_raised, v_report_raised, v_review_raised;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 6 - reserving notifies the seller (reservation_created) and the buyer
-- gets a 24h hold. (Brief section 2 + 3.)
-- ---------------------------------------------------------------------------
do $$
declare
  v_a      uuid := 'ff000000-0000-0000-0000-000000000002';
  v_seller uuid := 'ff000000-0000-0000-0000-000000000001';
  v_l4     uuid := 'ff000000-0000-0000-0000-000000001004';
  v_res    jsonb;
  v_res_id uuid;
  v_notify integer;
begin
  -- Keep buyer A under the 2-active cap whatever the earlier tests left behind.
  update public.listings set status = 'available', reserved_by = null, reserved_until = null
   where id in (select listing_id from public.reservations
                 where buyer_id = v_a and status = 'active' and listing_id <> v_l4);
  delete from public.reservations
   where buyer_id = v_a and status = 'active' and listing_id <> v_l4;

  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  v_res := public.reserve_listing(v_l4, 'Main Gate', 'Tomorrow morning');

  select id into v_res_id from public.reservations
   where listing_id = v_l4 and status = 'active'
   order by created_at desc limit 1;

  select count(*) into v_notify from public.notifications
   where user_id = v_seller
     and type = 'reservation_created'
     and payload->>'listing_id' = v_l4::text
     and payload->>'reservation_id' = v_res_id::text;

  if coalesce((v_res->>'ok')::boolean, false) and v_res_id is not null and v_notify = 1 then
    raise notice 'TEST 6 PASSED: reserve ok and the seller got a reservation_created notification';
  else
    raise exception 'TEST 6 FAILED: ok=%, reservation=%, notifications=%',
      v_res->>'ok', v_res_id, v_notify;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 7 - buyer + seller can chat on a reservation; a third user cannot read
-- the thread, and each message notifies the other party (brief section 4).
-- ---------------------------------------------------------------------------
do $$
declare
  v_a             uuid := 'ff000000-0000-0000-0000-000000000002';
  v_b             uuid := 'ff000000-0000-0000-0000-000000000003';
  v_seller        uuid := 'ff000000-0000-0000-0000-000000000001';
  v_l4            uuid := 'ff000000-0000-0000-0000-000000001004';
  v_res_id        uuid;
  v_buyer_sees    integer;
  v_seller_sees   integer;
  v_third_sees    integer;
  v_notify_seller integer;
  v_notify_buyer  integer;
begin
  select id into v_res_id from public.reservations
   where listing_id = v_l4 and status = 'active'
   order by created_at desc limit 1;
  if v_res_id is null then
    raise exception 'TEST 7 needs the active reservation created in TEST 6';
  end if;

  delete from public.reservation_messages where reservation_id = v_res_id;
  delete from public.notifications where type = 'new_message'
     and payload->>'reservation_id' = v_res_id::text;

  -- Buyer A writes (RLS + the 30-msg / rate-limit trigger apply).
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
  insert into public.reservation_messages (reservation_id, body)
  values (v_res_id, 'Hi, when can we meet?');
  execute 'reset role';

  -- Seller replies.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_seller, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
  insert into public.reservation_messages (reservation_id, body)
  values (v_res_id, 'Tomorrow at the Main Gate.');
  execute 'reset role';

  -- Both participants can read the whole thread.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
  select count(*) into v_buyer_sees from public.reservation_messages where reservation_id = v_res_id;
  execute 'reset role';

  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_seller, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
  select count(*) into v_seller_sees from public.reservation_messages where reservation_id = v_res_id;
  execute 'reset role';

  -- A third user (B) must see nothing.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
  select count(*) into v_third_sees from public.reservation_messages where reservation_id = v_res_id;
  execute 'reset role';

  select count(*) into v_notify_seller from public.notifications
   where user_id = v_seller and type = 'new_message' and payload->>'reservation_id' = v_res_id::text;
  select count(*) into v_notify_buyer from public.notifications
   where user_id = v_a and type = 'new_message' and payload->>'reservation_id' = v_res_id::text;

  if v_buyer_sees = 2 and v_seller_sees = 2 and v_third_sees = 0
     and v_notify_seller = 1 and v_notify_buyer = 1 then
    raise notice 'TEST 7 PASSED: participants exchanged messages, third user blocked, both notified';
  else
    raise exception 'TEST 7 FAILED: buyer_sees=%, seller_sees=%, third_sees=%, notif_seller=%, notif_buyer=%',
      v_buyer_sees, v_seller_sees, v_third_sees, v_notify_seller, v_notify_buyer;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 8 - get_contact reveals the OTHER person's WhatsApp number only while a
-- reservation is active, and never to anyone else (brief section 4).
-- ---------------------------------------------------------------------------
do $$
declare
  v_seller    uuid := 'ff000000-0000-0000-0000-000000000001';
  v_a         uuid := 'ff000000-0000-0000-0000-000000000002';
  v_b         uuid := 'ff000000-0000-0000-0000-000000000003';
  v_l4        uuid := 'ff000000-0000-0000-0000-000000001004';
  v_l3        uuid := 'ff000000-0000-0000-0000-000000001003';
  v_as_seller jsonb;
  v_as_buyer  jsonb;
  v_third     jsonb;
  v_none      jsonb;
begin
  -- Seller calling for their own listing (the symmetric case) sees the buyer.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_seller, 'role', 'authenticated')::text, false);
  v_as_seller := public.get_contact(v_l4);

  -- Buyer A sees the seller.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  v_as_buyer := public.get_contact(v_l4);

  -- Third user B is not a participant -> refused, no number.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, false);
  v_third := public.get_contact(v_l4);

  -- No active reservation of the caller's on that listing -> refused.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  v_none := public.get_contact(v_l3);

  if coalesce((v_as_seller->>'ok')::boolean, false)
     and v_as_seller->>'party' = 'buyer'
     and v_as_seller->>'whatsapp_number' = '9876500002'
     and coalesce((v_as_buyer->>'ok')::boolean, false)
     and v_as_buyer->>'party' = 'seller'
     and v_as_buyer->>'whatsapp_number' = '9876500001'
     and (v_third->>'ok')::boolean is not true
     and v_third->>'code' = 'no_active_reservation'
     and (v_none->>'ok')::boolean is not true
     and v_none->>'code' = 'no_active_reservation'
  then
    raise notice 'TEST 8 PASSED: WhatsApp number shown only to the two participants of an active reservation';
  else
    raise exception 'TEST 8 FAILED: seller=%, buyer=%, third=%, none=%',
      v_as_seller, v_as_buyer, v_third, v_none;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 9 - a new listing matching an open request notifies the requester, and
-- "I have this" notifies them too (brief section 5).
-- ---------------------------------------------------------------------------
do $$
declare
  v_college      uuid;
  v_a            uuid := 'ff000000-0000-0000-0000-000000000002';
  v_seller       uuid := 'ff000000-0000-0000-0000-000000000001';
  v_req          uuid := 'ff000000-0000-0000-0000-000000003001';
  v_l5           uuid := 'ff000000-0000-0000-0000-000000001005';
  v_match_notify integer;
  v_ihave_notify integer;
  v_ihave        jsonb;
begin
  select id into v_college from public.colleges where email_domain = 'itbhu.ac.in';

  delete from public.notifications where payload->>'request_id' = v_req::text;
  delete from public.listings where id = v_l5;
  delete from public.requests where id = v_req;

  -- Seed the request + listing as "no JWT" so force_listing_seller() does NOT
  -- stamp seller_id with a leftover claim (that would make the requester the
  -- seller and the match would be skipped).
  perform set_config('request.jwt.claims', '', false);

  insert into public.requests
    (id, college_id, requester_id, title, description, category_id, budget, expires_at, status)
  values
    (v_req, v_college, v_a, 'Wanted scientific calculator',
     'Looking for a Casio fx calculator for the exam', null, 500, now() + interval '7 days', 'open');

  -- The seller lists a matching item; the insert trigger should notify A.
  insert into public.listings (id, college_id, seller_id, title, description, condition, price, status)
  values
    (v_l5, v_college, v_seller, 'Casio fx-991 scientific calculator',
     'great for engineering exams', 'Good', 300, 'available');

  select count(*) into v_match_notify from public.notifications
   where user_id = v_a and type = 'request_matched'
     and payload->>'listing_id' = v_l5::text and payload->>'request_id' = v_req::text;

  -- "I have this": the seller offers their listing to A's request.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_seller, 'role', 'authenticated')::text, false);
  v_ihave := public.i_have_this(v_req, v_l5);

  select count(*) into v_ihave_notify from public.notifications
   where user_id = v_a and type = 'i_have_this' and payload->>'request_id' = v_req::text;

  if v_match_notify = 1 and coalesce((v_ihave->>'ok')::boolean, false) and v_ihave_notify = 1 then
    raise notice 'TEST 9 PASSED: listing matched the request and i_have_this notified the right user';
  else
    raise exception 'TEST 9 FAILED: match_notify=%, i_have_this_ok=%, i_have_notify=%',
      v_match_notify, v_ihave->>'ok', v_ihave_notify;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 10 - seller marks sold to a buyer, then that buyer reviews the seller.
-- A review is refused before the deal is completed (brief sections 2 + 6).
-- ---------------------------------------------------------------------------
do $$
declare
  v_seller       uuid := 'ff000000-0000-0000-0000-000000000001';
  v_a            uuid := 'ff000000-0000-0000-0000-000000000002';
  v_b            uuid := 'ff000000-0000-0000-0000-000000000003';
  v_l6           uuid := 'ff000000-0000-0000-0000-000000001006';
  v_l4           uuid := 'ff000000-0000-0000-0000-000000001004';
  v_res          jsonb;
  v_mark         jsonb;
  v_review       jsonb;
  v_early        jsonb;
  v_status       text;
  v_sold_to      uuid;
  v_mark_notify  integer;
  v_review_row   integer;
  v_rating       numeric;
  v_rating_count integer;
begin
  -- Fresh state for this listing.
  delete from public.reservations where listing_id = v_l6;
  delete from public.reviews      where listing_id = v_l6;
  delete from public.notifications where payload->>'listing_id' = v_l6::text;
  update public.listings set status = 'available', reserved_by = null, reserved_until = null, sold_to = null
   where id = v_l6;

  -- Keep buyer B under the 2-active cap.
  update public.listings set status = 'available', reserved_by = null, reserved_until = null
   where id in (select listing_id from public.reservations
                 where buyer_id = v_b and status = 'active' and listing_id <> v_l6);
  delete from public.reservations
   where buyer_id = v_b and status = 'active' and listing_id <> v_l6;

  -- B reserves it.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, false);
  v_res := public.reserve_listing(v_l6);
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'TEST 10 setup: could not reserve (code=%)', v_res->>'code';
  end if;

  -- Seller marks it sold to B.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_seller, 'role', 'authenticated')::text, false);
  v_mark := public.mark_sold(v_l6, v_b);

  select status, sold_to into v_status, v_sold_to from public.listings where id = v_l6;

  select count(*) into v_mark_notify from public.notifications
   where user_id = v_b and type = 'marked_sold' and payload->>'listing_id' = v_l6::text;

  -- B reviews the seller.
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, false);
  v_review := public.create_review(v_l6, 5, 'Smooth handover, thanks!');

  select count(*) into v_review_row from public.reviews
   where listing_id = v_l6 and reviewer_id = v_b and rating = 5;

  select rating_avg, rating_count into v_rating, v_rating_count
   from public.seller_ratings where seller_id = v_seller;

  -- A cannot review l4 before the deal is completed (its reservation is active).
  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, false);
  v_early := public.create_review(v_l4, 5, 'too soon');

  if coalesce((v_mark->>'ok')::boolean, false)
     and v_status = 'sold' and v_sold_to = v_b
     and v_mark_notify = 1
     and coalesce((v_review->>'ok')::boolean, false) and v_review_row = 1
     and v_rating_count >= 1 and v_rating >= 1
     and (v_early->>'ok')::boolean is not true and v_early->>'code' = 'not_confirmed'
  then
    raise notice 'TEST 10 PASSED: mark_sold notified the buyer; review accepted after sale, refused before completion';
  else
    raise exception 'TEST 10 FAILED: mark=%, status=%, sold_to=%, notify=%, review=%, review_row=%, rating=%, early=%',
      v_mark->>'ok', v_status, v_sold_to, v_mark_notify, v_review->>'ok', v_review_row, v_rating, v_early;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 11 - the buyer can confirm receipt, which marks the listing sold and
-- notifies the seller (brief section 2).
-- ---------------------------------------------------------------------------
do $$
declare
  v_seller      uuid := 'ff000000-0000-0000-0000-000000000001';
  v_b           uuid := 'ff000000-0000-0000-0000-000000000003';
  v_l8          uuid := 'ff000000-0000-0000-0000-000000001008';
  v_res         jsonb;
  v_confirm     jsonb;
  v_status      text;
  v_sold_to     uuid;
  v_res_status  text;
  v_notify      integer;
begin
  delete from public.reservations where listing_id = v_l8;
  delete from public.notifications where payload->>'listing_id' = v_l8::text;
  update public.listings set status = 'available', reserved_by = null, reserved_until = null, sold_to = null
   where id = v_l8;

  update public.listings set status = 'available', reserved_by = null, reserved_until = null
   where id in (select listing_id from public.reservations
                 where buyer_id = v_b and status = 'active' and listing_id <> v_l8);
  delete from public.reservations
   where buyer_id = v_b and status = 'active' and listing_id <> v_l8;

  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, false);
  v_res := public.reserve_listing(v_l8);
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'TEST 11 setup: could not reserve (code=%)', v_res->>'code';
  end if;

  v_confirm := public.confirm_received(v_l8);

  select status, sold_to into v_status, v_sold_to from public.listings where id = v_l8;
  select status into v_res_status from public.reservations
   where listing_id = v_l8 order by created_at desc limit 1;

  select count(*) into v_notify from public.notifications
   where user_id = v_seller and type = 'confirm_received_request' and payload->>'listing_id' = v_l8::text;

  if coalesce((v_confirm->>'ok')::boolean, false)
     and v_status = 'sold' and v_sold_to = v_b
     and v_res_status = 'completed' and v_notify = 1 then
    raise notice 'TEST 11 PASSED: buyer confirmed receipt, listing marked sold, seller notified';
  else
    raise exception 'TEST 11 FAILED: ok=%, status=%, sold_to=%, res_status=%, notify=%',
      v_confirm->>'ok', v_status, v_sold_to, v_res_status, v_notify;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 12 - a quiet listing is nudged once ("Is this still available?"), and
-- answering "yes" refreshes last_confirmed_at (brief section 7).
-- ---------------------------------------------------------------------------
do $$
declare
  v_college uuid;
  v_seller  uuid := 'ff000000-0000-0000-0000-000000000001';
  v_l7      uuid := 'ff000000-0000-0000-0000-000000001007';
  v_nudge   integer;
  v_answer  jsonb;
  v_conf    timestamptz;
  v_stale   timestamptz;
begin
  select id into v_college from public.colleges where email_domain = 'itbhu.ac.in';

  delete from public.notifications where payload->>'listing_id' = v_l7::text;
  delete from public.listings where id = v_l7;

  -- Seed as "no JWT" so force_listing_seller() keeps seller_id = the seller.
  perform set_config('request.jwt.claims', '', false);

  -- A listing that has been available with no activity for 15 days.
  insert into public.listings
    (id, college_id, seller_id, title, description, condition, price, status, created_at, updated_at)
  values
    (v_l7, v_college, v_seller, 'Vintage desk lamp', 'still for sale, barely used', 'Good', 200, 'available',
     now() - interval '15 days', now() - interval '15 days');

  perform set_config('request.jwt.claims',
                     jsonb_build_object('sub', v_seller, 'role', 'authenticated')::text, false);
  perform public.run_maintenance();

  select count(*) into v_nudge from public.notifications
   where user_id = v_seller and type = 'listing_still_available_check' and payload->>'listing_id' = v_l7::text;

  v_answer := public.answer_availability_check(v_l7, true);

  select last_confirmed_at, stale_notified_at into v_conf, v_stale from public.listings where id = v_l7;

  if v_nudge = 1 and coalesce((v_answer->>'ok')::boolean, false)
     and v_conf is not null and v_stale is null then
    raise notice 'TEST 12 PASSED: stale listing nudged once; "yes" refreshed last_confirmed_at';
  else
    raise exception 'TEST 12 FAILED: nudge=%, ok=%, last_confirmed=%, stale_notified=%',
      v_nudge, v_answer->>'ok', v_conf, v_stale;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- CLEANUP: remove this script's fixtures (cascades to their listings/rows).
-- ---------------------------------------------------------------------------
do $$
begin
  delete from auth.users
  where id in ('ff000000-0000-0000-0000-000000000001',
               'ff000000-0000-0000-0000-000000000002',
               'ff000000-0000-0000-0000-000000000003');
  raise notice 'CLEANUP complete. If you saw TEST 1..12 PASSED above, the schema is verified.';
end $$;
