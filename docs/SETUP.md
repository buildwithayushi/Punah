# SpotDeal - Supabase setup

This page explains how to provision the SpotDeal database and how to re-apply
the schema in future. You only need to provision it **once** per Supabase
project.

> **Source of truth:** the files in [`supabase/migrations/`](../supabase/migrations)
> build the whole database (tables, indexes, Row Level Security, views,
> functions, auth triggers and the storage bucket). They are applied in
> timestamp order:
>
> | # | Migration | What it does |
> | --- | --- | --- |
> | 1 | `20261219000000_initial_schema.sql` | Full schema + original demo seed |
> | 2 | `20261219010000_real_data.sql` | `hostels` table + seed, `is_demo` flags, **removes the demo seed**, `get_public_stats()` / `get_listing_stats()`, `reviews`, seller guards on `reserve_listing` / `get_contact` / `report_listing` / `create_review`, `seller_id default auth.uid()` |
> | 3 | `20261219020000_listing_writes.sql` | Column-level `UPDATE` grants so a seller can edit their own listing |
> | 4 | `20261220000000_requests_and_images_view.sql` | `thumb_images` / `full_images` on `listings_public` + `requests_public` view |
>
> The old `supabase/setup.sql`, `supabase/seed.sql` and the original multi-file
> Phase 1 migrations were **removed** so there is exactly one schema path. Every
> migration is idempotent, so running them twice is safe.
>
> **The app is real-data only.** The only rows left in the database after the
> migrations are reference data (colleges, departments, categories, hostels) and
> whatever real students create. The demo users / listings / requests /
> notifications from migration 1 are deleted by migration 2.

---

## 0. What was already applied

The schema has already been applied to the live project.

| Item | Value |
| --- | --- |
| Project ref | `elvuczbxsekulvlfvoqm` |
| Project URL | `https://elvuczbxsekulvlfvoqm.supabase.co` |
| Applied on | 2026-12-19 / 2026-12-20 |
| How | Supabase MCP connection (DDL applied to the database directly) |
| Recorded in `supabase_migrations.schema_migrations` as | `initial_schema`, `initial_schema_logic_and_seed`, `real_data`, `listing_writes`, `requests_and_images_view` |

Result after applying (real-data state):

- **12 tables** in `public`: `categories`, `colleges`, `dept_codes`, `hostels`,
  `listing_images`, `listings`, `notifications`, `profiles`, `reports`,
  `requests`, `reservations`, `reviews`, `saved_listings`.
- **2 views**: `listings_public` (with `effective_status` and `thumb_images` /
  `full_images`) and `requests_public`.
- **Functions** in `public` (RPCs + policy helpers), incl. `get_public_stats()`
  (anon-readable counts for the landing page), `get_listing_stats()`,
  `report_listing()`, `create_review()`.
- **Storage**: public-read `listing-images` bucket (5 MB, images only) + owner-
  folder upload/update/delete policies.
- **Seed (reference data only)**: 1 college, 12 department codes, 9 categories,
  **25 hostels** (9 flagged `needs_review = true`).
- **No demo rows**: migration 2 deleted the demo profiles / listings / requests /
  notifications and their `auth.users` rows. Confirmed live on 2026-12-20:
  `profiles = 1`, `listings = 0`, `requests = 0`, `notifications = 0`,
  `reservations = 0`, `reports = 0`, `hostels = 25` (9 needs review),
  `auth.users = 1`.
- **Backfill**: a profile row exists for your own Google account.

> Note: the schema was applied by MCP in several recorded steps, so the remote
> history table lists five entries. When you run `supabase db push` later, the
> CLI compares version numbers; every migration is idempotent so re-running is
> harmless.

---

## 1. Check the environment file

Create a `.env` file in the project root (it is already git-ignored - never
commit it) with your project's public values:

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your anon / publishable key>
```

- Use the **anon / publishable** key (`sb_publishable_...`). It is safe to ship
  to the browser because every table is protected by Row Level Security.
- **Never** put the `service_role` / secret key (`sb_secret_...`) in `.env` or
  anywhere in the front end. It bypasses RLS.

The migration does not need any of these values - it runs inside the database.

## 2. Apply / re-apply the schema

### Option A - Supabase CLI (recommended for future changes)

```bash
npx supabase login                              # opens the browser
npx supabase link --project-ref elvuczbxsekulvlfvoqm   # asks for the DB password
npx supabase db push                            # applies every migration in supabase/migrations
```

`supabase login` opens a browser page to get an access token; `supabase link`
asks for your **database password** (Supabase dashboard -> Project Settings ->
Database). These prompts are interactive, so run them in your own terminal.
Never paste the password or token into a chat or a file in this repo.

`supabase db push` applies any migration in `supabase/migrations/` that is not
already recorded in the project, and records it. Re-running is safe.

### Option B - dashboard SQL Editor (no CLI needed)

1. Open your project on <https://supabase.com/dashboard>.
2. Go to **SQL Editor -> New query**.
3. Open each file in [`supabase/migrations/`](../supabase/migrations), copy the
   **whole** file and paste it into the editor, **running them in timestamp
   order** (oldest first).
4. Press **Run** (or `Ctrl/Cmd + Enter`).
5. You should see "Success. No rows returned" at the bottom.

Either option produces the same result. Every migration is **idempotent**: each
statement is written so it is safe to run again (`create table if not exists`,
`create or replace function`, `drop policy if exists`, `on conflict do
nothing`). Re-running will not duplicate data or fail. Each ends with
`notify pgrst, 'reload schema';` so the REST API sees the new objects
immediately.

The first migration (`..._initial_schema.sql`) builds the schema in this order:

| Section | What it creates |
| --- | --- |
| a) Extensions | `pg_trgm` (typo tolerant search) and `pgcrypto`, in the `extensions` schema |
| b) Tables | `colleges`, `dept_codes`, `profiles`, `categories`, `listings`, `listing_images`, `saved_listings`, `requests`, `notifications`, `reports`, `reservations` |
| c) Indexes | status / category / created_at / seller indexes, trigram indexes on title + description, full-text index |
| d) Row Level Security | RLS on every table + policies (active-profile-only reads, own-row writes, `whatsapp_number` kept private) |
| e) Views | `listings_public` with `effective_status` (an expired reservation counts as `available`) |
| f) Functions | `ensure_profile`, `reserve_listing`, `release_reservation`, `extend_reservation`, `mark_sold`, `confirm_received`, `get_contact`, `search_listings` (+ helpers) |
| g) Triggers | on `auth.users`: reject non-`@itbhu.ac.in` emails; create + pre-fill the profile row |
| h) Backfill | a profile row for every existing `auth.users` row that has none |
| i) Storage | public-read `listing-images` bucket (5 MB, images only), own-folder upload policies |
| j) Seed | IIT (BHU) Varanasi college, departments, categories (and the original demo rows, which migration 2 then removes) |

The later migrations then add the `hostels` table + seed, `profiles.hostel_id`,
the `reviews` table, `get_public_stats()` / `get_listing_stats()`, the seller
guards, `seller_id default auth.uid()`, the extra listing write grants and the
`requests_public` / image-array views, and **delete every demo row**.

The college row is inserted **before** the auth triggers and the backfill,
because both need a matching `colleges` row to exist.

---

## 3. Verify

You can verify without logging in by calling the REST API with the **anon key**
from `.env`:

```bash
# Should list the tables (HTTP 200). A missing table would be 404 / PGRST205.
curl "https://<your-project-ref>.supabase.co/rest/v1/colleges?select=id" \
  -H "apikey: <anon key>" -H "Authorization: Bearer <anon key>"
```

Anonymous requests must NOT return private data:

| Endpoint | Expected for an anonymous request |
| --- | --- |
| `/rest/v1/colleges` | `200` with `[]` (RLS blocks anon) |
| `/rest/v1/listings` | `200` with `[]` |
| `/rest/v1/profiles` | `401` (anon has no column grant) |
| `/rest/v1/reservations` | `200` with `[]` |
| `/rest/v1/notifications` | `200` with `[]` |
| `/rest/v1/reports` | `200` with `[]` |

(Confirmed for the live project on 2026-12-19.)

The SQL below can also be run in the SQL Editor. Compare against **Expected**.

### 3.1 Public tables (expect 12)

```sql
select tablename
from pg_tables
where schemaname = 'public'
order by tablename;
```

Expected:

```
categories
colleges
dept_codes
hostels
listing_images
listings
notifications
profiles
reports
requests
reservations
reviews
saved_listings
```

### 3.2 Functions (expect the RPCs + helpers)

```sql
select p.proname as function_name
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;
```

Expected (at least):

```
ensure_profile
extend_reservation
create_review
get_contact
get_listing_stats
get_public_stats
guard_profile_privileged_columns
handle_new_user
is_active_user
is_admin
mark_sold
notify_user
release_reservation
report_listing
reserve_listing
search_listings
confirm_received
enforce_college_email
touch_updated_at
```

### 3.3 Triggers on auth.users (expect 2)

```sql
select t.tgname as trigger_name
from pg_trigger t
join pg_class c  on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'auth'
  and c.relname = 'users'
  and not t.tgisinternal
order by t.tgname;
```

Expected:

```
on_auth_user_created          -- AFTER INSERT: creates the profile row
on_auth_user_validate_domain  -- BEFORE INSERT: rejects non-college emails
```

### 3.4 Storage bucket (expect 1 row)

```sql
select id, public, file_size_limit
from storage.buckets
where id = 'listing-images';
```

Expected: one row with `public = true` and `file_size_limit = 5242880`.

### 3.5 Row counts (no demo data)

```sql
select
  (select count(*) from public.profiles)      as profiles,
  (select count(*) from public.listings)      as listings,
  (select count(*) from public.requests)      as requests,
  (select count(*) from public.notifications) as notifications,
  (select count(*) from public.hostels)       as hostels,
  (select count(*) from public.hostels where needs_review) as hostels_needs_review;
```

Expected on a fresh/cleaned project (confirmed live on 2026-12-20):
`profiles = 1` (just your own account), `listings = 0`, `requests = 0`,
`notifications = 0`, `hostels = 25`, `hostels_needs_review = 9`. Any listings /
requests you see were created by **real** signed-in users - the demo seed is
gone.

### 3.6 Your own account has a profile

```sql
select p.id, p.name, p.department, p.batch_year, h.name as hostel, p.role, p.status
from public.profiles p
left join public.hostels h on h.id = p.hostel_id
order by p.created_at desc
limit 5;
```

If an existing account is missing a row, re-running the migrations (or calling
the app once) runs the backfill / `ensure_profile()` and fills it in.
`hostel` is now resolved through `profiles.hostel_id`, not a free-text column.

---

## 4. Troubleshooting

**The app shows "Database not set up. Apply the migrations (or run
\`supabase db push\`)."** - The tables or functions are missing. Run step 2
above.

**The console shows `404` / `PGRST205` (table not found) or `42P01`.** - Same
cause: the database was never provisioned (or the wrong project URL is in
`.env`). Check that `VITE_SUPABASE_URL` matches the project whose SQL Editor you
ran the script in.

**"Could not load your profile."** - A real network or permission error, not a
missing setup. Check your connection and the browser console; the real error is
logged there with its `code` and `message`.

**Wrong-domain or rejected sign-in.** - Only `@itbhu.ac.in` Google accounts can
sign up. The database trigger rejects any other domain before the row is
created, and the app shows a friendly student-only notice.

**`permission denied for extension ...` while running the script.** - Run the
script as the project owner (the default role in the SQL Editor). Extensions in
the `extensions` schema require elevated privileges.

---

## 5. Notes for developers

- The browser only ever uses the **anon** key. Security is enforced by Row Level
  Security and column-level GRANTs, never by the client.
- `whatsapp_number` is excluded from the column-level `SELECT` grant on
  `profiles`, so it can never be read through a normal query; the only reveal
  path is the `get_contact()` RPC, and only for the two parties on an active
  reservation.
- Listing status changes (`reserve`, `release`, `extend`, `mark sold`, `confirm`)
  go only through the `SECURITY DEFINER` RPCs, which validate every transition
  server-side and use `auth.uid()` - the client can never pass a user id.
- The app reads the profile with `maybeSingle()` (never `single()`), retries
  once, then calls the `ensure_profile()` RPC if the row is still missing. It
  only shows the "Database not set up" message when a **table or function is
  genuinely missing** (PostgREST codes `PGRST205` / `PGRST202` or Postgres
  `42P01` / `42883`).
- `listings.seller_id` **defaults to `auth.uid()`** and a trigger forces it on
  insert, so the client never sends it. RLS (`seller_id = auth.uid()`) plus the
  column-level `UPDATE` grant mean a seller can only ever touch their own rows.
- Seller-only guards live in the RPCs: `reserve_listing`, `get_contact`,
  `report_listing` and `create_review` all `raise exception` when the actor is
  the listing's seller. The UI hides those buttons on your own listing; the
  database is the backstop. These are covered by
  [`supabase/tests/sql_tests.sql`](../supabase/tests/sql_tests.sql).
- `profiles.hostel_id` references `public.hostels`; the front end reads hostels
  through `src/services/hostelsService.ts` (cached) and groups them by
  Girls / Boys / Other. `needs_review = true` marks hostels whose type is not
  fully confirmed.
- The landing page counts come from `get_public_stats()` (counts only, granted
  to `anon`), and the stats section stays hidden while fewer than 20 students
  exist instead of showing "0+".

---

## 6. Manual test checklist (two accounts)

Log in with two different `@itbhu.ac.in` Google accounts - **A = seller**,
**B = buyer**. Run these in two browser profiles so both sessions stay active.

| # | As | Step | Expected |
| --- | --- | --- | --- |
| 1 | A | Complete onboarding (name, department, batch, hostel, WhatsApp) | Saved to the DB; reload keeps your data |
| 2 | A | Post a listing with 2-3 images, then open it | Listing appears in **My Listings**; card/detail shows **A's real name, avatar (or initials), hostel, department, batch** - never a mock seller |
| 3 | A | Look at the listing buttons | **No** Reserve / Message seller / WhatsApp / Report / Rate. Instead **This is your listing** badge + Edit / Pause / Mark as sold / Delete |
| 4 | A | Edit title/price, Pause, then Resume | Changes persist after reload; status badge updates |
| 5 | B | Open A's listing in Browse | B sees **A as the seller** (real profile). Reserve + Message seller + Report are visible |
| 6 | B | Reserve, then click Message seller | Reservation goes through; WhatsApp link appears only via `get_contact()` |
| 7 | B | Open the listing in **A's** session again | Still no Reserve/Edit-seller actions; A sees the enquiry count increase |
| 8 | A | Mark the listing sold to B | Status becomes **sold**; B can now rate A |
| 9 | A | Try to report / reserve / review **your own** listing (via console or a stale tab) | Server rejects with a clear error ("You cannot ... your own listing") |
| 10 | Both | Open the dashboard Overview | Counts are real (active listings, saved, active reservations, unread notifications, open requests) |
| 11 | Both | Navbar | Shows your real name + avatar/initials from the DB |
| 12 | Both | Browse / Requests / Saved / Notifications | No dummy rows anywhere; only real data |
| 13 | Both | Landing page (signed out) | Stats section hidden while there are < 20 students; no console errors |
| 14 | Both | Browser console during the whole flow | No errors |
