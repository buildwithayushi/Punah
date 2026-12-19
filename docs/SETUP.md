# SpotDeal - Supabase setup

This page explains how to provision the SpotDeal database and how to re-apply
the schema in future. You only need to provision it **once** per Supabase
project.

> **Source of truth:** [`supabase/migrations/20261219000000_initial_schema.sql`](../supabase/migrations/20261219000000_initial_schema.sql)
> is the **single** file that builds the whole database (tables, indexes, Row
> Level Security, views, functions, auth triggers, storage bucket and demo seed
> data). The old `supabase/setup.sql` and `supabase/seed.sql` and the original
> multi-file Phase 1 migrations were **removed** so there is exactly one schema
> path. That migration is idempotent, so running it twice is safe.

---

## 0. What was already applied

The schema has already been applied to the live project.

| Item | Value |
| --- | --- |
| Project ref | `elvuczbxsekulvlfvoqm` |
| Project URL | `https://elvuczbxsekulvlfvoqm.supabase.co` |
| Applied on | 2026-12-19 |
| How | Supabase MCP connection (DDL applied to the database directly) |
| Recorded in `supabase_migrations.schema_migrations` as | `initial_schema`, `initial_schema_logic_and_seed` |

Result after applying:

- **11 tables** in `public`: `categories`, `colleges`, `dept_codes`,
  `listing_images`, `listings`, `notifications`, `profiles`, `reports`,
  `requests`, `reservations`, `saved_listings`.
- **1 view**: `listings_public` (with `effective_status`).
- **15 functions** in `public` (the RPCs + policy helpers), all `SECURITY
  DEFINER` except `search_listings` (deliberately `SECURITY INVOKER`).
- **4 triggers**: two on `auth.users` (`on_auth_user_validate_domain`,
  `on_auth_user_created`), one on `public.profiles`
  (`profiles_guard_privileged_columns`), one on `public.listings`
  (`listings_touch_updated_at`).
- **Storage**: public-read `listing-images` bucket (5 MB, images only) + own-
  folder upload/update/delete policies.
- **Seed**: 1 college, 12 department codes, 9 categories, 7 demo users,
  12 listings, plus images / reservations / saved / requests / notifications /
  reports.
- **Backfill**: the migration created a profile row for the **1 pre-existing
  account** that had none (your own Google account), so you do not have to
  delete and recreate it.

> Note: the MCP applied the schema in two recorded steps, so the remote history
> table lists two entries. The local repo has a **single** migration file. When
> you run `supabase db push` later, the CLI will see that version
> `20261219000000` is not recorded and will re-run it - which is harmless
> because every statement is idempotent.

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
3. Open [`supabase/migrations/20261219000000_initial_schema.sql`](../supabase/migrations/20261219000000_initial_schema.sql),
   copy the **whole** file and paste it into the editor.
4. Press **Run** (or `Ctrl/Cmd + Enter`).
5. You should see "Success. No rows returned" at the bottom.

Either option produces the same result. The migration is **idempotent**: every
statement is written so it is safe to run again (`create table if not exists`,
`create or replace function`, `drop policy if exists`, `on conflict do
nothing`). Re-running it will not duplicate data or fail. It ends with
`notify pgrst, 'reload schema';` so the REST API sees the new objects
immediately.

What it does, in order:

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
| j) Seed | IIT (BHU) Varanasi college, departments, categories, demo users and 12 mock listings |

The college row (section b) is inserted **before** the auth triggers and the
backfill, because both need a matching `colleges` row to exist.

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

### 3.1 Public tables (expect 11)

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
listing_images
listings
notifications
profiles
reports
requests
reservations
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
get_contact
guard_profile_privileged_columns
handle_new_user
is_active_user
is_admin
mark_sold
notify_user
release_reservation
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

### 3.5 Row counts (expect profiles >= 7 and listings = 12)

```sql
select
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.listings) as listings;
```

Expected: `profiles >= 7` (the demo users, plus your own account) and
`listings = 12`.

### 3.6 Your own account got a profile

After you log in once through the app, this should return your row:

```sql
select id, name, department, batch_year, hostel, role, status
from public.profiles
order by created_at desc
limit 5;
```

If an existing account is missing a row, re-running the migration (or calling
the app once) runs section (h) / `ensure_profile()` and fills it in.

---

## 4. Troubleshooting

**The app shows "Database not set up. Apply
supabase/migrations/20261219000000_initial_schema.sql (or run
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
