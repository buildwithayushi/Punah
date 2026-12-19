-- =============================================================================
-- SpotDeal - Phase 1 - seed
-- Realistic demo data for IIT (BHU) Varanasi.
--
-- Run AFTER the migrations, e.g. in the Supabase SQL editor.
-- Safe to re-run: every insert uses ON CONFLICT DO NOTHING.
--
-- Demo logins (dev only): every account below uses the password  SpotDeal123!
--   ananya.verma.mech24@itbhu.ac.in   (Limbdi Hostel  - girls)
--   neha.singh.ece23@itbhu.ac.in      (GSMC Hostel    - girls)
--   priya.sharma.cse22@itbhu.ac.in    (GSMC Hostel    - girls)
--   aman.gupta.civ23@itbhu.ac.in      (Rajputana Hostel - boys)
--   karan.mehta.eee24@itbhu.ac.in     (P.C. Ray Hostel  - boys)
--   rohan.sinha.met22@itbhu.ac.in     (P.C. Ray Hostel  - boys)
--   spotdeal.admin.adm24@itbhu.ac.in  (admin)
-- =============================================================================

-- College -------------------------------------------------------------------
insert into public.colleges (id, name, short_name, email_domain, city)
values ('00000000-0000-0000-0000-000000000001', 'IIT (BHU), Varanasi', 'IIT (BHU)', 'itbhu.ac.in', 'Varanasi')
on conflict (id) do nothing;

-- Department codes (needs_review = true: verify against the official list) ---
insert into public.dept_codes (code, full_name, needs_review) values
  ('met',     'Metallurgical Engineering',              true),
  ('cse',     'Computer Science and Engineering',       true),
  ('ece',     'Electronics Engineering',                true),
  ('eee',     'Electrical Engineering',                 true),
  ('mech',    'Mechanical Engineering',                 true),
  ('civ',     'Civil Engineering',                      true),
  ('chem',    'Chemical Engineering',                   true),
  ('ceramic', 'Ceramic Engineering',                    true),
  ('mining',  'Mining Engineering',                     true),
  ('pharma',  'Pharmaceutical Engineering & Technology', true),
  ('bce',     'Biochemical Engineering',                true),
  ('mst',     'Material Science and Technology',        true)
on conflict (code) do nothing;

-- Categories ----------------------------------------------------------------
insert into public.categories (college_id, name, slug, position) values
  ('00000000-0000-0000-0000-000000000001', 'Books',        'books',        1),
  ('00000000-0000-0000-0000-000000000001', 'Calculators',  'calculators',  2),
  ('00000000-0000-0000-0000-000000000001', 'Cycles',       'cycles',       3),
  ('00000000-0000-0000-0000-000000000001', 'Hostel Gear',  'hostel-gear',  4),
  ('00000000-0000-0000-0000-000000000001', 'Electronics',  'electronics',  5),
  ('00000000-0000-0000-0000-000000000001', 'Stationery',   'stationery',   6),
  ('00000000-0000-0000-0000-000000000001', 'Clothes',      'clothes',      7),
  ('00000000-0000-0000-0000-000000000001', 'Furniture',    'furniture',    8),
  ('00000000-0000-0000-0000-000000000001', 'Others',       'others',       9)
on conflict (college_id, slug) do nothing;

-- Demo users ----------------------------------------------------------------
-- Inserting into auth.users fires our two triggers: the domain check passes
-- (all @itbhu.ac.in) and handle_new_user() creates the matching profile row,
-- parsing department + batch_year straight from the email.
do $$
declare
  v_college uuid := '00000000-0000-0000-0000-000000000001';
  r record;
begin
  for r in
    select * from (values
      ('a0000000-0000-0000-0000-000000000001'::uuid, 'Ananya Verma',   'ananya.verma.mech24@itbhu.ac.in',  'Limbdi Hostel',   '9876500001', 'user'),
      ('a0000000-0000-0000-0000-000000000002'::uuid, 'Neha Singh',     'neha.singh.ece23@itbhu.ac.in',     'GSMC Hostel',     '9876500002', 'user'),
      ('a0000000-0000-0000-0000-000000000003'::uuid, 'Priya Sharma',   'priya.sharma.cse22@itbhu.ac.in',   'GSMC Hostel',     '9876500003', 'user'),
      ('a0000000-0000-0000-0000-000000000004'::uuid, 'Aman Gupta',     'aman.gupta.civ23@itbhu.ac.in',     'Rajputana Hostel','9876500004', 'user'),
      ('a0000000-0000-0000-0000-000000000005'::uuid, 'Karan Mehta',    'karan.mehta.eee24@itbhu.ac.in',    'P.C. Ray Hostel', '9876500005', 'user'),
      ('a0000000-0000-0000-0000-000000000006'::uuid, 'Rohan Sinha',    'rohan.sinha.met22@itbhu.ac.in',    'P.C. Ray Hostel', '9876500006', 'user'),
      ('a0000000-0000-0000-0000-000000000007'::uuid, 'SpotDeal Admin', 'spotdeal.admin.adm24@itbhu.ac.in', 'Limbdi Hostel',   '9876500007', 'admin')
    ) as t(id, name, email, hostel, whatsapp, role)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated', r.email,
      crypt('SpotDeal123!', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', r.name),
      '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), r.id, r.id::text,
      jsonb_build_object('sub', r.id::text, 'email', r.email),
      'email', now(), now(), now()
    )
    on conflict do nothing;

    -- Fill the columns the trigger does not know about (hostel / whatsapp / role).
    update public.profiles
       set hostel = r.hostel,
           whatsapp_number = r.whatsapp,
           role = r.role
     where id = r.id;
  end loop;
end $$;

-- Listings ------------------------------------------------------------------
insert into public.listings (
  id, college_id, seller_id, title, description, category_id, condition,
  price, original_price, pickup_point, status, reserved_by, reserved_until,
  sold_to, created_at, last_confirmed_at
)
select
  t.id,
  '00000000-0000-0000-0000-000000000001'::uuid,
  t.seller_id,
  t.title,
  t.description,
  (select c.id from public.categories c
    where c.college_id = '00000000-0000-0000-0000-000000000001' and c.slug = t.cat_slug),
  t.condition,
  t.price,
  t.original_price,
  t.pickup_point,
  t.status,
  t.reserved_by,
  t.reserved_until,
  t.sold_to,
  now() - t.age,
  t.last_confirmed_at
from (values
  ('b0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid,
   'BS Grewal Higher Engineering Mathematics',
   '44th edition in clean condition with minimal pencil markings on chapters 2 and 3. Great for 1st and 2nd semester exams.',
   'books', 'Good', 250::numeric, 895::numeric, 'Limbdi Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '2 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000002'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid,
   'Casio fx-991EX ClassWiz Scientific Calculator',
   'Original Casio fx-991EX bought last semester. All buttons crisp, solar + battery working perfectly. Slide cover included.',
   'calculators', 'Like New', 600::numeric, 1450::numeric, 'Library Steps', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '5 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000003'::uuid, 'a0000000-0000-0000-0000-000000000004'::uuid,
   'Hero Sprint 26T Cycle with Lock',
   'Single-speed campus cycle with freshly replaced rear tyre and working number lock. Smooth ride from hostel to lecture halls.',
   'cycles', 'Good', 2400::numeric, 7800::numeric, 'Rajputana Hostel Cycle Stand', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '9 hours', null::timestamptz),

  -- Reserved, still valid: Priya holds it for 18 more hours.
  ('b0000000-0000-0000-0000-000000000004'::uuid, 'a0000000-0000-0000-0000-000000000005'::uuid,
   'Prestige 1.5L Electric Kettle',
   'Stainless steel body, boils water in under 3 minutes. Used lightly for one semester, cleaned and packed in original box.',
   'hostel-gear', 'Like New', 420::numeric, 1199::numeric, 'P.C. Ray Hostel Common Area', 'reserved',
   'a0000000-0000-0000-0000-000000000003'::uuid, now() + interval '18 hours', null::uuid, interval '14 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000005'::uuid, 'a0000000-0000-0000-0000-000000000003'::uuid,
   'Omega Mini Drafter with Sheet Tube',
   'Complete ED kit essentials: sturdy clamp mini drafter, plastic sheet holder tube, and two set squares.',
   'stationery', 'Good', 350::numeric, 950::numeric, 'Canteen', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '20 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000006'::uuid, 'a0000000-0000-0000-0000-000000000006'::uuid,
   'LED Rechargeable Study Lamp',
   '3 brightness modes (warm, neutral, cool). USB-C charging cable included, holds charge for 5+ hours of late-night studying.',
   'electronics', 'New', 290::numeric, 899::numeric, 'P.C. Ray Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '26 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000007'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid,
   'White Cotton Lab Coat (Size M)',
   'Clean, freshly washed white cotton apron/lab coat suitable for Chemistry and Bio labs. No stains or torn buttons.',
   'clothes', 'Like New', 180::numeric, 450::numeric, 'Main Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '34 hours', null::timestamptz),

  ('b0000000-0000-0000-0000-000000000008'::uuid, 'a0000000-0000-0000-0000-000000000004'::uuid,
   'Foldable Wooden Study Table',
   'Bedside foldable laptop table with cup holder and tablet slot. Zero wobble, lightweight to carry.',
   'furniture', 'Good', 380::numeric, 999::numeric, 'Rajputana Hostel Gate', 'available',
   null::uuid, null::timestamptz, null::uuid, interval '48 hours', null::timestamptz),

  -- Sold: completed deal with Neha.
  ('b0000000-0000-0000-0000-000000000009'::uuid, 'a0000000-0000-0000-0000-000000000005'::uuid,
   'JBL Go 3 Portable Bluetooth Speaker',
   'Punchy bass, IP67 dust/waterproof. Barely used, selling because I upgraded to headphones.',
   'electronics', 'Fair', 1350::numeric, 2999::numeric, 'Canteen', 'sold',
   null::uuid, null::timestamptz, 'a0000000-0000-0000-0000-000000000002'::uuid, interval '72 hours', null::timestamptz),

  -- Reserved but ALREADY EXPIRED: shows up as "available" via effective_status.
  ('b0000000-0000-0000-0000-000000000010'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid,
   'Room Extension Board (4 Sockets + Surge Guard)',
   'Heavy-duty 3-meter cable extension board with individual switches and overload indicator.',
   'others', 'Good', 220::numeric, 549::numeric, 'GSMC Hostel Gate', 'reserved',
   'a0000000-0000-0000-0000-000000000006'::uuid, now() - interval '3 hours', null::uuid, interval '52 hours', null::timestamptz)
) as t(id, seller_id, title, description, cat_slug, condition, price, original_price,
       pickup_point, status, reserved_by, reserved_until, sold_to, age, last_confirmed_at)
on conflict (id) do nothing;

-- Listing images (paths only; no need for real files in the bucket) ----------
insert into public.listing_images (id, college_id, listing_id, thumb_path, full_path, position) values
  ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000001/t1.jpg',
   'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000001/f1.jpg', 0),
  ('c0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000002/b0000000-0000-0000-0000-000000000002/t1.jpg',
   'a0000000-0000-0000-0000-000000000002/b0000000-0000-0000-0000-000000000002/f1.jpg', 0),
  ('c0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000004/b0000000-0000-0000-0000-000000000003/t1.jpg',
   'a0000000-0000-0000-0000-000000000004/b0000000-0000-0000-0000-000000000003/f1.jpg', 0),
  ('c0000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000006',
   'a0000000-0000-0000-0000-000000000006/b0000000-0000-0000-0000-000000000006/t1.jpg',
   'a0000000-0000-0000-0000-000000000006/b0000000-0000-0000-0000-000000000006/f1.jpg', 0)
on conflict (id) do nothing;

-- Reservation history -------------------------------------------------------
insert into public.reservations (id, college_id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_time_note, expires_at, created_at) values
  -- Active hold on the kettle.
  ('d0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000005',
   'active', 'P.C. Ray Hostel Common Area', 'Evening, around 7 pm', now() + interval '18 hours', now() - interval '6 hours'),
  -- Expired hold on the extension board.
  ('d0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000002',
   'expired', 'GSMC Hostel Gate', 'After lunch', now() - interval '3 hours', now() - interval '27 hours'),
  -- Completed deal on the speaker.
  ('d0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'b0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000005',
   'completed', 'Canteen', 'Handed over', now() - interval '2 days', now() - interval '3 days')
on conflict (id) do nothing;

-- Saved listings ------------------------------------------------------------
insert into public.saved_listings (id, college_id, user_id, listing_id) values
  ('e0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001'),
  ('e0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002'),
  ('e0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000006')
on conflict (id) do nothing;

-- Buyer requests ------------------------------------------------------------
insert into public.requests (id, college_id, requester_id, title, description, category_id, budget, expires_at, status) values
  ('f0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003',
   'Scientific calculator Casio fx-991EX', 'Need before mid-sem exams next week. Must have working solar panel.',
   (select id from public.categories where college_id = '00000000-0000-0000-0000-000000000001' and slug = 'calculators'),
   700, now() + interval '10 days', 'matched'),
  ('f0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004',
   'Single speed campus cycle', 'Decent tyres and working brakes preferred. Pickup near Main Gate or Rajputana.',
   (select id from public.categories where college_id = '00000000-0000-0000-0000-000000000001' and slug = 'cycles'),
   2600, now() + interval '21 days', 'open'),
  ('f0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002',
   'Electric kettle 1.5L', 'For late-night maggi and chai. Should be clean inside.',
   (select id from public.categories where college_id = '00000000-0000-0000-0000-000000000001' and slug = 'hostel-gear'),
   500, now() + interval '4 days', 'open')
on conflict (id) do nothing;

-- Notifications -------------------------------------------------------------
insert into public.notifications (id, college_id, user_id, type, payload, read_at, created_at) values
  ('11000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000005',
   'reservation_update', jsonb_build_object('listing_id', 'b0000000-0000-0000-0000-000000000004', 'title', 'New reservation', 'message', 'Priya reserved your Prestige Electric Kettle for 24 hours.'),
   null, now() - interval '6 hours'),
  ('11000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002',
   'status_change', jsonb_build_object('listing_id', 'b0000000-0000-0000-0000-000000000009', 'title', 'Deal confirmed', 'message', 'Your JBL speaker deal was marked sold.'),
   now() - interval '1 day', now() - interval '3 days'),
  ('11000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006',
   'reservation_update', jsonb_build_object('listing_id', 'b0000000-0000-0000-0000-000000000010', 'title', 'Reservation expired', 'message', 'Your hold on the extension board expired.'),
   null, now() - interval '3 hours')
on conflict (id) do nothing;

-- Reports -------------------------------------------------------------------
insert into public.reports (id, college_id, reporter_id, listing_id, reason, details, status) values
  ('22000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003',
   'b0000000-0000-0000-0000-000000000006', 'Wrong category', 'This looks more like a study lamp than generic electronics.', 'open')
on conflict (id) do nothing;
