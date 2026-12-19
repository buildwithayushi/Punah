# SpotDeal

SpotDeal is a student-only campus marketplace where college students can buy, sell, and request second-hand items—textbooks, calculators, cycles, kettles, drafters, and hostel essentials—within their own campus.

## The Problem

Right now, most campus buying and selling happens inside noisy WhatsApp groups:
- New listings get buried under hundreds of unrelated messages within minutes.
- Sellers reply "sold" later in the thread, leaving the original listing looking available.
- Buyers keep asking *"Is this still available?"* or scrolling endlessly for one calculator.

SpotDeal replaces that chaos with a single organized feed, live availability statuses (`Available`, `Reserved`, `Sold`), and a buyer request board that notifies you when someone lists what you need.

> **Note:** This repository currently contains the interactive frontend landing experience using mock data only. No backend, authentication, or real listings are connected yet.

## What's Built So Far

- **Cinematic 3D Hero** — React Three Fiber scene with floating low-poly campus objects (books, laptop, scientific calculator, cycle, backpack, cardboard box) orbiting a glowing central core with subtle bloom, mouse parallax, and GSAP ScrollTrigger scrub scatter. Modular model files are ready to swap with `.glb` models in `/public/models`.
- **Preloader & Custom Cursor** — Progress counter preloader with clip-path wipe reveal and a desktop-only trailing glowing cursor.
- **Problem-to-Solution Scroll Story** — Pinned scroll-scrubbed section transforming a chaotic campus WhatsApp mockup into a clean product grid using overlapping tweens, a calm blur transition, and FLIP-style card movement.
- **Live Availability & Buyer Requests Demo** — Interactive toggles (`Available`, `Reserved` with countdown timer, `Sold` stamp), a simulated real-time campus feed that pauses when off-screen, and a scripted buyer request-to-listing matching beam demo with toast notification and replay.
- **Trust & Reputation Section** — Interactive seller profile card with animated rating breakdown bars, scroll-drawn 4-step trust flow, opposite-direction verified review marquees, and a keyboard-accessible Report safety popover.
- **Back-to-Top Button** — Floating glass button with a live SVG scroll-progress ring wired through Lenis smooth scroll and `ScrollTrigger.refresh()`.
- **Accessibility & Performance** — Respects `prefers-reduced-motion` across all sections, disables tilt/bloom/heavy parallax on mobile, uses `transform` and `opacity` animations, and includes focus traps and `aria-live` announcements.

## Screenshots

_Screenshots coming soon._

## Tech Stack

- **Framework:** React 18, Vite, TypeScript
- **Styling:** Tailwind CSS, Space Grotesk & Inter fonts
- **3D Graphics:** Three.js, React Three Fiber, `@react-three/drei`, `@react-three/postprocessing`
- **Motion & Scroll:** GSAP + ScrollTrigger, Lenis, Framer Motion
- **Icons:** Lucide React

## Folder Structure

```text
SpotDeal/
├── public/
│   ├── favicon.svg
│   └── models/                # Drop-in .glb models for the hero 3D scene
├── src/
│   ├── assets/                # Atmospheric hero backdrop image
│   ├── components/
│   │   ├── brand/             # Wordmark & icon logo
│   │   ├── hero/              # 3D scene, modular models, preloader, cursor
│   │   ├── live-availability/ # Status toggle, live feed, match beam & toast
│   │   ├── motion/            # MagneticButton & TiltCard helpers
│   │   ├── problem-solution/  # WhatsApp mockup & pinned scroll story
│   │   ├── sections/          # HeroNavbar & CinematicHero
│   │   ├── trust/             # Seller profile, rating bars, steps, marquee, report popover
│   │   └── ui/                # Button & BackToTopButton
│   ├── config/
│   │   └── brand.ts           # Single source of truth for brand copy
│   ├── data/
│   │   ├── hostels.js         # Single source of truth for hostel metadata
│   │   ├── liveAvailabilityData.ts
│   │   ├── problemSolutionData.ts
│   │   └── trustData.ts
│   ├── hooks/                 # Media preferences, useInView, useInterval
│   ├── lib/                   # Tailwind class merge helper
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

## Run Locally

```bash
git clone https://github.com/buildwithayushi/SpotDeal.git
cd SpotDeal
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

To create a production build:

```bash
npm run build
npm run preview
```

## Roadmap

- [ ] Backend API with **Node.js & Express**
- [ ] Database with **MongoDB** (listings, deals, buyer requests, reports, reviews)
- [ ] Campus email verification & login via **Firebase Auth**
- [ ] Real-time status updates and instant match alerts via **Socket.IO**
- [ ] AI-powered semantic request matching and smart listing suggestions with **Gemini**
- [ ] Verified deal-unlock review system (ratings unlock only after a seller marks an item sold to a specific buyer)
- [ ] Admin moderation dashboard for flagged listings

## Disclaimer

SpotDeal connects students directly on campus. It does not guarantee product quality or transaction safety—always inspect items and meet in public campus spots.
