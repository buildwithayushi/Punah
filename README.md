# SpotDeal

SpotDeal is a student-only campus marketplace where college students buy, sell, and request second-hand items—textbooks, calculators, cycles, kettles, drafters, and hostel essentials—within their own campus.

> **Note:** Authentication is **real** now — Supabase + Google sign-in (see [Authentication](#authentication-supabase--google)). Listings, requests and notifications still run on mock data in `/src/data` through Promise-returning functions in `/src/services` and will be wired to Supabase next. The Supabase database layer (schema, security rules, and server-side functions) is in place under `/supabase` — see [Database (Supabase)](#database-supabase).

## Routes

- `/` — Cinematic landing page (3D hero, Problem→Solution scroll story, Live Availability demo, Trust & Reputation, Stats, Final CTA, Footer)
- `/browse` — Searchable, filterable marketplace grid with category chips, URL-synced filters, sort, skeletons, empty states, and saved hearts
- `/listing/:id` — Product detail page with status-aware action box (`Available` / `Reserved` / `Sold`), seller card, safety tips, and similar items
- `/sell` — Multi-step listing creation flow (Photos, Details, Price & Pickup, Review) with validation and `uploadImages()` placeholder
- `/requests` — Buyer requests board with slide-over form, category/sort filters, `My requests` tab, and keyword matching (`src/utils/matching.js`)
- `/dashboard` — Student dashboard (Overview, My Listings, Saved, Profile)
- `/notifications` — Full notifications center + navbar bell dropdown
- `/login`, `/signup` — The same Google-only sign-in screen (no passwords); `/forgot-password` is kept as a redirect to `/login`
- `/auth/callback` — Where Google returns after consent; finishes sign-in and routes onward
- `/onboarding` — One-time first-login details (name, department, batch, hostel, optional WhatsApp)
- `/admin` — Admin moderation preview (hidden behind `AdminRoute`)
- `/about`, `/contact`, `/terms`, `/privacy`, `/safety` — Info & legal pages
- `*` — Designed 404 page

## Services Layer (`/src/services`)

Replace these functions with real API calls when connecting the backend:

- **authService.ts:** now backed by real Supabase Auth — `signInWithGoogle()`, `signOutUser()`, `getCurrentSession()`, `onAuthStateChange(cb)`, `fetchProfile(userId)`, `getDepartmentOptions()`, `saveOnboardingProfile(userId, patch)`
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

## Authentication (Supabase + Google)

Students sign in with one tap. There are **no passwords** and no email-verification screens: the university also uses Google, so we trust its `@itbhu.ac.in` accounts.

### Files

| File | Responsibility |
| --- | --- |
| `src/lib/supabase.js` | The one-and-only Supabase client, built from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Session is persisted, tokens auto-refresh, and the OAuth code in the URL is detected (`detectSessionInUrl`, PKCE). |
| `src/services/authService.ts` | Thin, typed wrappers around Supabase Auth plus the profile helpers (fetch, department list, save onboarding). |
| `src/context/AuthContext.tsx` | The `AuthProvider` and `useAuth()` hook. Holds the session + profile and exposes `user`, `role`, `needsOnboarding`, `accessDenied`, `signInWithGoogle`, `signOut`, `saveOnboarding`. |
| `src/components/auth/RouteGuards.tsx` | `ProtectedRoute` and `AdminRoute`, now driven by the real session and profile. |
| `src/pages/AuthPages.tsx` | The Google sign-in screen, the `/auth/callback` handler, the friendly access-denied notice, and the onboarding form. |

### How a sign-in flows

1. **Login / Signup / Get Started** all render the same screen with the single primary button *Continue with your IIT BHU Google account*.
2. That calls `supabase.auth.signInWithOAuth({ provider: "google" })` with `queryParams: { hd: "itbhu.ac.in" }`. `hd` is Google's hosted-domain *hint*: it pre-filters the account chooser to the college domain.
3. Google redirects back to `/auth/callback`. Supabase exchanges the code for a session automatically; the provider is notified through `onAuthStateChange`.
4. The provider loads the `profiles` row and decides: allowed → in; wrong domain or missing profile → the friendly student-only notice; suspended → a suspension notice.
5. First-time users (no `hostel` yet) are sent to `/onboarding` once; the screen is pre-filled from the email and can be skipped.

### Why it is safe without a server

A trick in the frontend can be bypassed, so the real protection lives in Postgres and the browser is only a hint:

- The **database trigger** `handle_new_user` rejects any signup whose email is not on the college domain — so even a forged request fails.
- The `hd` hint just improves UX; the trigger is the actual rule.
- RLS and the `SECURITY DEFINER` RPCs from [Database (Supabase)](#database-supabase) are what really gate data. `ProtectedRoute`/`AdminRoute` only decide what to *render*.

The `service_role` key is never used in the frontend; only the public `anon` key ships.

### One-time Supabase setup for Google

In the Supabase dashboard:

1. **Authentication → Providers → Google**: enable it and paste your Google OAuth client ID + secret (created in the Google Cloud console).
2. **Authentication → URL Configuration**: set the Site URL and add redirect URLs — your production site plus `http://localhost:5173/auth/callback` for local dev.
3. In Google Cloud, add the Supabase callback (`https://<project-ref>.supabase.co/auth/v1/callback`) as an authorised redirect URI.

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

Everything stays on the Supabase free plan — no separate server.

- Wire listings, requests and notifications to the Supabase services (replace the mock layer)
- Real-time availability updates and the notification bell through Supabase Realtime
- Listing photos uploaded to the `listing-images` Storage bucket
- Smarter matching for buyer requests using the existing full-text search
- More campuses using the `college_id` column that every table already carries

## Author

**Ayushi Tiwari** — B.Tech student at IIT (BHU), Varanasi

- GitHub: https://github.com/buildwithayushi
- LinkedIn: https://www.linkedin.com/in/ayushitiwari359
- Instagram: https://www.instagram.com/slayushii_359/
- License: MIT (see [LICENSE](LICENSE))
