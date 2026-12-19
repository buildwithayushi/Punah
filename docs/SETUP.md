# SpotDeal - Supabase setup

This page explains how to provision the SpotDeal database. You only need to do
this **once** per Supabase project.

> **Source of truth:** [`supabase/setup.sql`](../supabase/setup.sql) is the single
> file that builds the whole database (tables, indexes, Row Level Security,
> views, functions, auth triggers, storage bucket and demo seed data). The files
> in [`supabase/migrations/`](../supabase/migrations) are the original Phase 1
> history kept for reference. **You do not need to run them, and running both is
> unnecessary.** If you ever recreate the project, run `setup.sql` only.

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

`supabase/setup.sql` does not need any of these values - it runs inside the
database.

## 2. Run the setup script

1. Open your project on <https://supabase.com/dashboard>.
2. Go to **SQL Editor -> New query**.
3. Open [`supabase/setup.sql`](../supabase/setup.sql), copy the **whole** file
   and paste it into the editor.
4. Press **Run** (or `Ctrl/Cmd + Enter`).
5. You should see "Success. No rows returned" at the bottom.

The script is **idempotent**: every statement is written so it is safe to run
again (`create table if not exists`, `create or replace function`,
`drop policy if exists`, `on conflict do nothing`). Re-running it will not
duplicate data or fail.

What it does, in order:

| Section | What it creates |
| --- | --- |
| a) Extensions | `pg_trgm` (typo tolerant search) and `pgcrypto`, in the `extensions` schema |
| b) Tables | `colleges`, `dept_codes`, `profiles`, `categories`, `listings`, `listing_images`, `saved_listings`, `requests`, `notifications`, `reports`, `reservations` |
| c) Indexes | status / category / created_at / seller indexes, trigram indexes on title + description, full-text index |
| d) Row Level Security | RLS on every table + policies (active-profile-only reads, own-row writes, `whatsapp_number` kept private) |
| e) Views | `listings_public` with `effective_status` (an expired reservation counts as `available`) |
| f) Functions | `ensure_profile`, `reserve_listing`, `release_reservation`, `extend_reservation`, `mark_sold`, `confirm_received`, `get_contact`, `search_listings` |
| g) Triggers | on `auth.users`: reject non-`@itbhu.ac.in` emails; create + pre-fill the profile row |
| h) Backfill | a profile row for every existing `auth.users` row that has none |
| i) Storage | public-read `listing-images` bucket (5 MB, images only), own-folder upload policies |
| j) Seed | IIT (BHU) Varanasi college, departments, categories, demo users and 12 mock listings |

## 3. Verify

Paste each query below into the SQL Editor and Run. Compare against the
**Expected** column.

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

Expected: `profiles >= 7` (the demo users, plus your own account after you log
in) and `listings = 12`.

### 3.6 Your own account got a profile

After you log in once through the app, this should return your row:

```sql
select id, name, department, batch_year, hostel, role, status
from public.profiles
order by created_at desc
limit 5;
```

If an existing account is missing a row, running `setup.sql` again (or calling
the app once) runs section (h) / `ensure_profile()` and fills it in.

---

## 4. Troubleshooting

**The app shows "Database not set up. Run supabase/setup.sql in the Supabase SQL
Editor."** - The tables or functions are missing. Run step 2 above.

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
