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
  r record;
begin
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
-- TEST 5 - the seller cannot act on their own listing: reserve / contact /
-- report / review must all RAISE a clear error (section 3 of the brief).
-- ---------------------------------------------------------------------------
do $$
declare
  v_seller         uuid := 'ff000000-0000-0000-0000-000000000001';
  v_l1             uuid := 'ff000000-0000-0000-0000-000000001001';  -- owned by the seller
  v_reserve_raised boolean := false;
  v_contact_raised boolean := false;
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
    perform public.get_contact(v_l1);
  exception when others then
    v_contact_raised := position('your own listing' in sqlerrm) > 0;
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

  if v_reserve_raised and v_contact_raised and v_report_raised and v_review_raised then
    raise notice 'TEST 5 PASSED: seller blocked from reserve/contact/report/review (reserve msg = %)', v_msg;
  else
    raise exception 'TEST 5 FAILED: reserve=%, contact=%, report=%, review=%',
      v_reserve_raised, v_contact_raised, v_report_raised, v_review_raised;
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
  raise notice 'CLEANUP complete. If you saw TEST 1..5 PASSED above, the schema is verified.';
end $$;
