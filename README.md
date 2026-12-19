# SpotDeal

SpotDeal is a student-only campus marketplace where college students buy, sell, and request second-hand items—textbooks, calculators, cycles, kettles, drafters, and hostel essentials—within their own campus.

> **Note:** The UI currently runs on mock data in `/src/data` through Promise-returning functions in `/src/services`. The Supabase database layer (schema, security rules, and server-side functions) is now in place under `/supabase` — see [Database (Supabase)](#database-supabase). The services layer has not been wired to it yet.

## Routes

- `/` — Cinematic landing page (3D hero, Problem→Solution scroll story, Live Availability demo, Trust & Reputation, Stats, Final CTA, Footer)
- `/browse` — Searchable, filterable marketplace grid with category chips, URL-synced filters, sort, skeletons, empty states, and saved hearts
- `/listing/:id` — Product detail page with status-aware action box (`Available` / `Reserved` / `Sold`), seller card, safety tips, and similar items
- `/sell` — Multi-step listing creation flow (Photos, Details, Price & Pickup, Review) with validation and `uploadImages()` placeholder
- `/requests` — Buyer requests board with slide-over form, category/sort filters, `My requests` tab, and keyword matching (`src/utils/matching.js`)
- `/dashboard` — Student dashboard (Overview, My Listings, Saved, Profile)
- `/notifications` — Full notifications center + navbar bell dropdown
- `/login`, `/signup`, `/forgot-password` — Split-layout UI-only auth screens with domain validation and email verification state
- `/admin` — Admin moderation preview (hidden behind `AdminRoute`)
- `/about`, `/contact`, `/terms`, `/privacy`, `/safety` — Info & legal pages
- `*` — Designed 404 page

## Services Layer (`/src/services`)

Replace these functions with real API calls when connecting the backend:

- **authService.ts:** `logIn(email, password)`, `signUp(payload)`, `logOut()`, `sendPasswordReset(email)`, `resendVerification(email)`
- **listingsService.ts:** `getListings(filters)`, `getListingById(id)`, `createListing(data)`, `updateListingStatus(id, status)`, `deleteListing(id)`, `uploadImages(files)`
- **requestsService.ts:** `getRequests(filters)`, `createRequest(data)`, `markRequestMatched(id)`
- **notificationsService.ts:** `getNotifications()`, `markNotificationRead(id)`, `markAllNotificationsRead()`

## Database (Supabase)

The backend is 100% Supabase on the free plan: Postgres (data + logic), Auth (signup), and Storage (photos). There is no separate server. Everything the client can *do* is either a plain RLS-protected query or a `SECURITY DEFINER` SQL function called with `supabase.rpc(...)`.

### Migration files (`/supabase/migrations`)

Apply them in filename order (the timestamp prefix is the order).

| File | What it does |
| --- | --- |
| `20261219000100_schema.sql` | Creates every table, enables the `pg_trgm`/`pgcrypto` extensions, and adds the `touch_updated_at` trigger. |
| `20261219000200_auth_triggers.sql` | Rejects non-college emails on signup and auto-creates the `profiles` row, parsing department + batch year. |
| `20261219000300_indexes.sql` | Filter indexes, trigram + full-text search indexes, and the partial unique index that blocks double-booking. |
| `20261219000400_views.sql` | Creates the `listings_public` view (adds `effective_status`, hides private columns). |
| `20261219000500_functions.sql` | All RLS helper functions and the client-facing RPCs. |
| `20261219000600_rls.sql` | Turns on RLS, defines the policies, and applies column-level grants. |
| `20261219000700_storage.sql` | Creates the `listing-images` bucket and its access policies. |
| `seed.sql` | Realistic IIT (BHU) demo data (hostels, listings, reservations, notifications). |
| `tests/sql_tests.sql` | Self-checking script that proves the four key guarantees. |

Apply them by pasting each file into the Supabase **SQL editor** in order, then `seed.sql`, then `tests/sql_tests.sql`. With the Supabase CLI you can instead run `supabase db push` (migrations) followed by the seed.

Environment: copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Dashboard → Project Settings → API). Only the public `anon` key is ever used in the frontend; the `service_role` key must never be shipped.

### Tables

Every table carries a `college_id` so more campuses can be added later without a redesign. Only IIT (BHU) Varanasi is seeded today.

- **colleges** — one row per campus; `email_domain` (e.g. `itbhu.ac.in`) is what the signup trigger checks.
- **dept_codes** — lookup of department codes → full names (`needs_review = true` marks entries to verify).
- **profiles** — 1:1 with `auth.users`; holds `name`, `avatar_url`, `department`, `batch_year`, `hostel`, private `whatsapp_number`, `role` (user/admin), `status` (active/suspended).
- **categories** — per-college listing categories (Books, Cycles, …), row-based so each college can reorder them.
- **listings** — the items for sale. The *live* reservation is stored right on the row (`reserved_by`, `reserved_until`) so an availability check is a single read; `status` is available / reserved / sold / paused.
- **listing_images** — image paths for a listing, pointing into the `listing-images` Storage bucket.
- **saved_listings** — a user's wishlist (unique per user + listing).
- **requests** — "wanted to buy" posts with `budget`, `expires_at`, and status (open / matched / expired / closed).
- **notifications** — in-app inbox rows; written only by the server-side RPCs.
- **reports** — user reports against a listing, for admin review.
- **reservations** — an append-only history of every hold with `meetup_point`, `meetup_time_note`, and `expires_at`. At most one row per listing may be `active` (enforced by the partial unique index).

### Security model (policies)

RLS is enabled on every table. Two `SECURITY DEFINER` helpers drive the policies: `is_active_user()` (signed in *and* not suspended) and `is_admin()`. They are `SECURITY DEFINER` so they can read `profiles` without recursing into the policies that call them.

- Reading marketplace data requires an **active** profile — a suspended account sees nothing.
- Users write only their own rows: listings where `seller_id = auth.uid()`, requests/responses where they own the row, etc.
- Listing **status columns** (`status`, `reserved_by`, `reserved_until`, `sold_to`) are deliberately left out of the client `UPDATE` grant, so availability can only change through the RPCs — never forged from the browser.
- **`whatsapp_number` is never selectable** by other users: the table-level `SELECT` grant is revoked and a column list that omits it is granted back. The only reveal path is the `get_contact()` RPC.
- **`role`/`status`** are guarded by the `guard_profile_privileged_columns()` trigger, so a normal user cannot promote or unsuspend themselves.
- Admins get their own wider `for all` policies on each table.

The `listings_public` view is `security_invoker = true`, so it runs as the caller and still obeys RLS. It exposes listing + seller display fields and computes `effective_status` (a `reserved` listing whose `reserved_until` has passed reads as `available` again) while hiding `reserved_by`, `sold_to`, `last_confirmed_at`, and the seller's WhatsApp number.

### Server-side functions (RPC)

All are `SECURITY DEFINER` with a locked `search_path`, always use `auth.uid()`, and never trust a user id sent from the client. They return a `jsonb` `{ ok, code, ... }` so the caller can show a clear reason.

- **reserve_listing(listing_id, meetup_point, meetup_note)** — atomic 24-hour hold. Locks the row, checks effective availability, blocks reserving your own listing, enforces a max of 2 active holds per buyer, writes the history row, and notifies the seller. Two buyers racing for one item → exactly one wins.
- **release_reservation(listing_id)** — buyer or seller cancels the active hold; listing goes back to `available`.
- **extend_reservation(listing_id)** — seller adds another 24 hours.
- **mark_sold(listing_id, buyer_id)** — seller closes the deal; `buyer_id` may be `NULL` for "sold elsewhere".
- **confirm_received(listing_id)** — buyer confirms pickup; flips the listing to `sold` and stamps `last_confirmed_at`.
- **get_contact(listing_id)** — returns the *other* party's name + WhatsApp number, but only to a participant of an active, unexpired reservation.
- **search_listings(query, limit)** — typo-tolerant search over `listings_public` using `pg_trgm` similarity (`kettel` finds `kettle`); `SECURITY INVOKER` so it obeys RLS.

### Storage

The public-read `listing-images` bucket allows uploads only into a user's own `<auth.uid()>/` folder, capped at 5 MB, and limited to JPEG/PNG/WebP/GIF.

## Run Locally

```bash
git clone https://github.com/buildwithayushi/SpotDeal.git
cd SpotDeal
npm install
npm run dev
```

To build for production:

```bash
npm run build
npm run preview
```

## Roadmap

- Node.js & Express backend API
- MongoDB database (users, listings, deals, buyer requests, reports, reviews)
- Firebase Auth college email verification
- Cloudinary image uploads
- Socket.IO real-time availability updates & notifications
- Gemini semantic matching for buyer requests

## Author

**Ayushi Tiwari** — B.Tech student at IIT (BHU), Varanasi

- GitHub: https://github.com/buildwithayushi
- LinkedIn: https://www.linkedin.com/in/ayushitiwari359
- Instagram: https://www.instagram.com/slayushii_359/
- License: MIT (see [LICENSE](LICENSE))
