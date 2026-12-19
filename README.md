# SpotDeal

SpotDeal is a student-only campus marketplace where college students buy, sell, and request second-hand items—textbooks, calculators, cycles, kettles, drafters, and hostel essentials—within their own campus.

> **Note:** All screens currently run on mock data in `/src/data` through Promise-returning functions in `/src/services`. No backend, database, or real authentication is connected yet.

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
