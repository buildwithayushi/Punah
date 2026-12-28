# Punah (पुनः)

**Used once. Useful again.**

Punah is a student-only second-hand marketplace built for IIT (BHU), Varanasi. Instead of letting hostel essentials get buried in WhatsApp groups, students can list items, browse everything in one clean feed, reserve what they need, and post open buyer requests.

*(Note: the public brand is **Punah**. The GitHub repo, package name, and some internal storage/backend identifiers still use `spotdeal`.)*

---

## What it looks like

The UI uses a warm Banaras-inspired editorial palette—deep maroon, Chunar sandstone cream, antique brass accents, and subtle river teal—paired with serif display typography (`Cormorant Garamond`), `Plus Jakarta Sans` for UI copy, `JetBrains Mono` for labels and prices, and `Noto Serif Devanagari` for accents.

Highlights on the frontend:
- **3D hero stage** built with React Three Fiber and drei, plus a brief SVG-draw preloader curtain (once per session, click to skip)
- **Full-width navbar** that sits dark/translucent over the hero and turns warm cream when scrolled or on inner pages, with a full-screen editorial menu overlay
- **Curated landing sections** below the hero: campus landmark marquee, horizontal scroll showcase, category bento grid, scroll-lit manifesto with a rotating 3D brass armillary orb, sticky day-in-campus story, collection strip, interactive IIT (BHU) pickup hub map, FAQ accordion, and golden-hour closing band
- **Browse page** with grid and list views, category chips, price/condition/hostel filters, URL-synced search, saved items, and a student requests strip
- **Dashboard & Campus Guide** with live hold countdowns, tilt cards, reservation controls, and public pickup spot guidelines

---

## Routes

- `/` — Landing page (hero, campus marquee, horizontal drops, categories, manifesto, how it works, pickup hub map, philosophy, FAQ, footer)
- `/browse` — Searchable marketplace with grid/list toggle and filters
- `/listing/:id` — Item details, gallery, reservation/status controls, seller info, and reporting
- `/sell` — Multi-step listing creation flow (sign-in required)
- `/requests` — Buyer requests board with keyword matching (`src/utils/matching.js`)
- `/dashboard` — Overview, My Listings, Saved, Requests, Reservations, and Profile (sign-in required)
- `/notifications` — In-app notification center (sign-in required)
- `/login`, `/signup` — Google sign-in restricted to `@itbhu.ac.in` accounts (`/forgot-password` redirects to `/login`)
- `/auth/callback` — OAuth callback handler
- `/onboarding` — One-time setup for name, department, batch year, and hostel
- `/safety` — Campus Guide & Safety (rules, pickup spots, checklist)
- `/about`, `/contact`, `/terms`, `/privacy` — Info and legal pages
- `/admin` — Admin panel (admin role only)

---

## Stack

**Frontend**
- React 18, TypeScript, Vite, React Router 6
- Tailwind CSS
- Framer Motion, GSAP, Lenis
- Three.js, `@react-three/fiber`, `@react-three/drei`
- Lucide icons

**Backend**
- Cloudflare Workers + Hono API (`worker/`)
- Cloudflare D1 (SQLite database, migrations under `migrations/`)
- Cloudflare R2 (listing image storage)
- Google OAuth restricted to `@itbhu.ac.in`

---

## Campus rules enforced by the backend

Defined in `worker/types.ts`:
- **Email domain:** `@itbhu.ac.in` only
- **Reservation hold:** 24 hours while pending; extends to 48 hours once accepted by the seller
- **Reservation limits:** max 3 active holds per buyer, 3 per item, 3 per seller, and 3 per day (IST)
- **Listing & report limits:** max 5 new listings/day and 5 reports/day (IST)
- **Payments:** ₹0 platform fee—students inspect in person at public campus spots and pay directly

---

## Running locally

```bash
git clone https://github.com/buildwithayushi/SpotDeal.git
cd SpotDeal
npm install
npm run dev
```

For local D1 database setup and checks:

```bash
npm run db:migrate:local
npm run db:seed:local
npm run check:db
```

Build and preview:

```bash
npm run build
npm run preview
```

Deploy to Cloudflare:

```bash
npm run deploy
```

Make sure your local environment variables (Google OAuth credentials, etc.) are configured before testing sign-in.

---

## Project layout

```text
src/
  components/
    brand/         # PunahMark, Wordmark
    hero/          # 3D hero scene
    landing/       # Marquee, gallery rail, manifesto, 3D orb, map, menu, preloader, footer
    layout/        # AppLayout for inner pages
    reservations/  # ReserveSheet, ReservationPanel
    sections/      # HeroNavbar, CinematicHero
    states/        # Loading, empty, and error states
    ui/            # Buttons, TiltCard, CountdownBadge, ToastContainer, CategoryIllustration
  pages/           # Route pages (Landing, Browse, ListingDetail, Sell, Requests, Dashboard, Auth, StaticInfo, Admin)
  services/        # API client wrappers
  context/         # AuthContext
  data/            # Categories, hostel/pickup helpers, types
  config/          # Brand and developer info
worker/            # Cloudflare Worker + Hono API + shared rules
migrations/        # D1 database migrations
public/images/     # Static heritage & product photography
```

*(Earlier Supabase migrations are also still in `/supabase` for reference.)*

---

## Note

Punah is an independent student-built initiative—not an official IIT (BHU) website or service.

## Author

**Ayushi Tiwari** — B.Tech student at IIT (BHU), Varanasi

- GitHub: https://github.com/buildwithayushi
- LinkedIn: https://www.linkedin.com/in/ayushitiwari359
- Instagram: https://www.instagram.com/slayushii_359/
- License: MIT (see [LICENSE](LICENSE))
