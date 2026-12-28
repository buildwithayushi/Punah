# Punah Design System — Exact Tokens

Extracted directly from the reference repository **`https://github.com/MSAbhishek22/punah.git`** (`tailwind.config.js`, `index.html`, `src/index.css`, `src/components/*`, `src/views/*`).
Every value below is verbatim from the reference source — no approximations.

---

## 1. Color Palette (`tailwind.config.js`)

### Brand & Surface Tokens
| Token | Hex | Usage |
| --- | --- | --- |
| `maroon` (`DEFAULT`) | `#551B2B` | Primary CTA fill (light bg), active tabs, badge fills, scrollbar hover |
| `maroon.deep` | `#35131F` | Headings on cream/ivory, dark stages, cards on maroon, pill pins |
| `maroon.darker` | `#250D16` | Deepest burgundy backdrop, telemetry pill, modal scrim base |
| `maroon.soft` | `#6E283B` | Italic secondary accent heading on cream/ivory |
| `hero.base` | `#1D0A11` | Full-bleed hero section & horizontal gallery rail canvas |
| `footer.base` | `#1B090F` | Deepest footer background & closing banner scrim |
| `brass` (`DEFAULT`) | `#B28A4A` | Primary CTA fill (dark hero/stages), active borders, range thumb border |
| `brass.light` | `#CFA869` | Hover state for brass CTAs, SVG arch stroke, scroll progress bar, pin ring |
| `brass.pale` | `#E4CD9E` | Italic hero/dark headlines, mono eyebrow labels on dark, Devanagari hints |
| `brass.dark` | `#8C6932` | Mono eyebrow labels on cream/ivory, discount/negotiable micro-labels |
| `ivory` (`DEFAULT`) | `#F3EBDD` | Global page background, default body canvas, text on dark surfaces |
| `ivory.pure` | `#FAF5EC` | Elevated cards, scrolled navbar fill, modal surface, inputs |
| `ivory.warm` | `#EDE2CF` | Scrollbar track, hover rows, subtle pill/chip fills |
| `sandstone` (`DEFAULT`) | `#C8AD87` | Primary borders, dividers, jali accents |
| `sandstone.light` | `#D8C7AE` | Hairline card borders, table/list dividers, range track |
| `sandstone.deep` | `#A58861` | "Fair" condition indicator dot |
| `sandstone.stone` | `#DDD0BE` | Secondary warm divider/neutral |
| `river` (`DEFAULT`) | `#466B68` | "Available" status badge, primary positive/verified action |
| `river.light` | `#5A8480` | Gradient stop in scroll rail, verified shield icon on dark |
| `river.deep` | `#314D4B` | Positive hover state, verified badge text on light |
| `river.tint` | `#E6ECEB` | OTP/info success banner background |
| `charcoal` (`DEFAULT`) | `#201C1A` | Primary body text on cream/ivory |
| `charcoal.soft` | `#3A332F` | Secondary body text, inactive nav links on light |
| `charcoal.muted` | `#665B53` | Captions, metadata, helper copy |
| `charcoal.light` | `#8E8278` | Strikethrough MRP, slider bounds, placeholders |

### Special & Utility RGBA / Accent Values
- **Scrolled Navbar:** `rgba(250, 245, 236, 0.96)` (`backdrop-blur-xl`), border `border-sandstone/80` (`rgba(200, 173, 135, 0.8)`)
- **Dark Hero Navbar:** `bg-maroon-deep/55` (`rgba(53, 19, 31, 0.55)`), `backdrop-blur-md`, border `border-brass/20` (`rgba(178, 138, 74, 0.2)`)
- **Film/Paper Grain Overlay (`body::after`):** `opacity: 0.035`, SVG `feTurbulence` (`baseFrequency='0.88'`, `numOctaves='3'`, `stitchTiles='stitch'`), `background-size: 220px 220px`, `z-index: 60`, `pointer-events: none`
- **Custom Scrollbar:** width `8px`, track `#ede2cf`, thumb `#b28a4a88` (`rounded-full`), thumb hover `#551b2b`
- **Available dot:** `bg-emerald-200` (on `bg-river/95`) | live clock pickup dot: `bg-emerald-400 animate-pulse` | off-hours clock dot: `bg-amber-300`
- **Modal backdrops:** `bg-maroon-darker/70` to `bg-maroon-darker/80` with `backdrop-blur-sm`

---

## 2. Gradients & Surface Textures (`src/index.css`)

| Class / Location | Exact CSS |
| --- | --- |
| `.sandstone-surface` | `background-color: #f0e6d5;` layered with 3 radial washes (`rgba(178,138,74,0.22)` @ 88% 12%, `rgba(110,40,59,0.08)` @ 12% 38%, `rgba(200,173,135,0.34)` @ 62% 88%), linear wash `135deg` (`rgba(250,245,236,0.52)` → `rgba(232,217,194,0.38)` → `rgba(240,230,213,0.65)`), plus `72px × 72px` SVG diamond jali lattice (`stroke #B28A4A @ 0.14`, `#551B2B @ 0.08`) |
| `.burgundy-stage` | `background-color: #35131f;` + `radial-gradient(ellipse 68% 62% at 72% 48%, rgba(178,138,74,0.22) 0%, rgba(85,27,43,0.58) 42%, rgba(53,19,31,0.98) 88%)` + `radial-gradient(circle at 15% 20%, rgba(200,173,135,0.08) 0%, transparent 45%)` |
| Hero stage wash | `radial-gradient(ellipse 68% 66% at 68% 48%, rgba(178,138,74,0.22) 0%, rgba(85,27,43,0.52) 45%, #1D0A11 100%)` |
| Hero left readability scrim | `linear-gradient(90deg, rgba(29,10,17,0.92) 0%, rgba(29,10,17,0.72) 52%, rgba(29,10,17,0) 100%)` (`w-full lg:w-[54%]`) |
| Photo card overlay (bento / rail) | `linear-gradient(180deg, rgba(22,8,13,0.45) 0%, rgba(22,8,13,0.08) 42%, rgba(22,8,13,0.92) 100%)` |
| Listing card bottom vignette | `bg-gradient-to-t from-charcoal/40 via-transparent to-transparent` (`h-20`) |
| Closing banner scrim | `bg-gradient-to-r from-[#1B090F]/95 via-maroon-deep/80 to-[#1B090F]/55` |
| `.heritage-grid` | `linear-gradient` 1px lines `rgba(178,138,74,0.08)` at `64px × 64px` |
| `.brass-divider` | `height: 1px; linear-gradient(90deg, transparent 0%, rgba(178,138,74,0.55) 20%, rgba(207,168,105,0.9) 50%, rgba(178,138,74,0.55) 80%, transparent 100%)` |
| `.brass-divider-left` | `height: 1px; linear-gradient(90deg, rgba(178,138,74,0.75) 0%, rgba(178,138,74,0.25) 60%, transparent 100%)` |
| Scroll progress bar | `h-[2.5px] bg-gradient-to-r from-brass-dark via-brass-light to-brass-pale` |
| Telemetry track fill | `bg-gradient-to-b from-brass-pale via-brass to-river-light` |
| Monumental footer wordmark | `text-transparent bg-clip-text bg-gradient-to-b from-ivory/95 via-brass-pale/75 to-brass-dark/20` |
| Halftone transition (`HalftoneBand`) | Gradient `fromColor → transparent` (`opacity: 0.9`) + `radial-gradient(dotColor 1.35px, transparent 1.35px)` at `14px × 14px` masked vertically `180deg` (`0.62 → 0`) |

---

## 3. Typography (`index.html`, `tailwind.config.js`, `src/index.css`)

### Font Families (Google Fonts)
- **Display / Editorial Serif (`.font-editorial`, `font-serif`):** `"Cormorant Garamond", "Playfair Display", Georgia, serif` — weights `400, 500, 600, 700` + italics `400, 600`; base `letter-spacing: -0.015em`
- **Body / UI Sans (`font-sans`):** `"Plus Jakarta Sans", "Inter", system-ui, sans-serif` — weights `400, 500, 600, 700`
- **Devanagari (`font-devanagari`):** `"Noto Serif Devanagari", serif` — weights `400, 500, 600`
- **Technical / Labels / Prices (`font-mono`):** `"JetBrains Mono", ui-monospace, monospace` — weights `400, 500, 600`

### Exact Type Scale
| Element | Font | Size | Weight | Line Height | Tracking |
| --- | --- | --- | --- | --- | --- |
| Hero `h1` | Editorial | `46px` / `sm:text-7xl` (72px) / `xl:text-[86px]` | `500` | `0.95` | `-0.03em` |
| Section `h2` (editorial) | Editorial | `text-5xl` (48px) / `sm:text-6xl` (60px) | `500` | `1.02–1.05` | `-0.02em` |
| Closing banner `h2` | Editorial | `text-5xl` / `sm:text-7xl` | `500` | `1.02` | `-0.025em` |
| Page masthead `h1` | Editorial | `text-4xl` / `sm:text-5xl` (Marketplace), `text-5xl sm:text-7xl` (Guide) | `600` / `500` | `1.0` | `-0.02em` |
| Manifesto quote | Editorial | `text-4xl` / `sm:text-6xl` / `lg:text-[66px]` | `500` | `1.12` | `-0.015em` |
| Bento / collection `h3` | Editorial | `text-3xl` / `sm:text-4xl` | `500` | `1.05` | `-0.015em` |
| Listing card title `h3` | Editorial | `text-[21px]` | `600` | `1.2` | `-0.015em` |
| Monumental hero watermark | Editorial | `26vw` | `500` | `0.82` | `-0.05em` (`opacity 0.038`) |
| Monumental footer wordmark | Editorial | `21vw` / `sm:17vw` | `500` | `0.82` | `-0.04em` |
| Eyebrow / micro-label | Mono | `10px–10.5px` (`uppercase`) | `400–600` | normal | `0.22em–0.26em` |
| Badge / pill micro-label | Mono | `9.5px–11px` (`uppercase`) | `500–600` | normal | `0.14em–0.2em` |
| Body copy | Sans | `14px–15px` (`sm:text-[15px]`) | `400` | `leading-relaxed` (`1.625`) | normal |
| Card metadata / captions | Sans | `11.5px–12px` | `400–500` | normal | normal |
| Prices | Mono | `text-lg` (18px) card, `text-xl` list | `600` | normal | `tabular-nums` |

---

## 4. Spacing, Radii & Elevation (`tailwind.config.js`)

### Containers & Section Padding
- Primary wide container: `max-w-[1440px] mx-auto px-5 sm:px-10`
- Standard app container (Navbar, Marketplace, Dashboard, Guide): `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- Narrow reading/FAQ container: `max-w-4xl` / `max-w-5xl`
- Major section vertical rhythm: `py-20 sm:py-28` (editorial), `py-24 sm:py-32` (manifesto/philosophy), `py-28 sm:py-36` (closing CTA)
- Navbar height: `h-16 sm:h-[72px]`

### Border Radii
- Buttons, badges, search input, tabs, telemetry rail, clock: `rounded-full`
- Modals, major cards, drawers, inspector panels: `rounded-2xl` (16px)
- Listing cards, stat cards, inner boxes: `rounded-xl` (12px)
- Dropdowns, filter buttons, thumbnails: `rounded-lg` (8px)
- Architectural arch frames: `rounded-t-[200px] rounded-b-2xl` (ScrollShowcase) or `rounded-t-[280px]` (Philosophy)
- Hairline bento grid: sharp `0px` corners with `gap-px bg-sandstone-light border border-sandstone-light`

### Shadows (`tailwind.config.js`)
- `shadow-heritage`: `0 20px 50px -18px rgba(53, 19, 31, 0.22)`
- `shadow-card`: `0 12px 32px -12px rgba(32, 28, 26, 0.14), 0 2px 8px -2px rgba(32, 28, 26, 0.06)`
- `shadow-card-hover`: `0 24px 52px -16px rgba(53, 19, 31, 0.24), 0 6px 16px -4px rgba(178, 138, 74, 0.14)`
- `shadow-brass`: `0 10px 26px -8px rgba(178, 138, 74, 0.38)`
- `shadow-innerline`: `inset 0 0 0 1px rgba(178, 138, 74, 0.28)`

---

## 5. Button, Pill & Interactive States

| Variant | Base Style | Hover / Active / Focus |
| --- | --- | --- |
| Primary CTA (on dark) | `rounded-full bg-brass px-7 py-3.5 text-sm font-semibold text-maroon-deep shadow-brass` | `hover:bg-brass-light` + magnetic spring pull (`strength: 0.24`) |
| Secondary CTA (on dark) | `rounded-full border border-ivory/30 bg-maroon-darker/45 px-6 py-3.5 text-sm font-medium text-ivory backdrop-blur-sm` | `hover:border-brass-pale hover:bg-ivory/10` |
| Primary CTA (on light) | `rounded-full bg-maroon px-6 py-3.5 text-sm font-semibold text-ivory shadow-card` | `hover:bg-maroon-deep active:scale-[0.98]` |
| Secondary Outline (on light) | `rounded-full border border-maroon bg-ivory-pure px-8 py-3.5 text-sm font-semibold text-maroon` | `hover:bg-maroon hover:text-ivory` |
| Navbar Action (dark / light) | `rounded-full` — `bg-brass text-maroon-deep` (dark) / `bg-maroon text-ivory` (light) | smooth `transition-colors duration-300` |
| Status: Available | `rounded-full bg-river/95 px-2.5 py-1 text-[10.5px] font-semibold text-ivory` + `bg-emerald-200` dot | static |
| Status: Reserved | `rounded-full bg-maroon-deep/95 px-2.5 py-1 text-[10.5px] font-semibold text-brass-pale` | static |
| Status: Sold / Passed On | `rounded-full bg-charcoal/90 px-2.5 py-1 text-[10.5px] font-semibold text-ivory/90` | static |
| Segmented Pill Tab | `rounded-full px-4 py-2 text-xs font-semibold`; active uses `motion.span layoutId` (`bg-maroon`, spring `stiffness: 360, damping: 30`) | inactive `text-charcoal-soft hover:text-maroon` |
| Icon Action Circle | `h-9 w-9 rounded-full border` (`border-brass/30` dark / `border-sandstone-light` light) | `hover:bg-brass/15` / `hover:bg-ivory-warm` |
| Focus Ring | Global `:focus-visible`: `2px solid #b28a4a`, `outline-offset: 2px` | — |

---

## 6. Motion & Animation Timings

- **Hero headline reveal:** `y: '105%' → 0`, durations `0.72s` (delay `0.1s`), `0.75s` (delay `0.22s`), ease `[0.22, 1, 0.36, 1]`
- **Hero subcopy / buttons:** `opacity: 0 → 1, y: 14 → 0`, duration `0.65s`, delays `0.38s` / `0.48s`
- **Modal entrance:** `opacity: 0 → 1, y: 20 → 0, scale: 0.98 → 1`, duration `0.25s`
- **Scroll progress spring:** `stiffness: 180, damping: 28, restDelta: 0.001`
- **Custom cursor spring:** `stiffness: 420, damping: 32, mass: 0.4` (fine pointer desktop only, disabled on touch & reduced motion)
- **Magnetic button spring:** `stiffness: 260, damping: 18, mass: 0.4`
- **Layout pill spring:** `stiffness: 360, damping: 30`
- **Kinetic marquee:** `36s linear infinite` (`punahMarquee`), reverse `42s linear infinite`, pause on hover
- **Image zoom hover:** `duration-700 ease-out group-hover:scale-105` (cards) / `duration-1000 group-hover:scale-[1.08]` (bento)
- **Ambient float:** `floatSlow 7s ease-in-out infinite` (`0 → -8px → 0`)
- **Reduced motion:** All animations/transitions collapse to `0.01ms` / `iteration-count: 1` / `scroll-behavior: auto`

---

## 7. 3D Scene Setup & Lighting (`src/components/hero/HeroScene3D.tsx`)

- **Renderer:** React Three Fiber `<Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12, powerPreference: 'high-performance' }}>`
- **Camera:** `fov: 36`, presets:
  - `showcase` (default): `pos: [-0.95, 1.92, 6.25]`, `target: [0.25, 0.12, 0]`
  - `closeup`: `pos: [0.05, 0.92, 4.15]`, `target: [0.45, -0.1, 0.1]`
  - `overview`: `pos: [-0.35, 3.85, 5.1]`, `target: [0.65, -0.3, -0.1]`
- **Responsive framing:** Desktop `>=1024px`: `xOffset: 1.15, scale: 1, yOffset: 0.08`; Mobile/Tablet: `xOffset: 0, scale: width < 520 ? 0.68 : 0.84, yOffset: -0.15`
- **Lighting:**
  - `ambientLight`: `intensity: 0.44`, `color: "#F5E7D2"`
  - Key `directionalLight`: `position: [5.2, 6.8, 4.4]`, `intensity: 2.25`, `color: "#FFE5BA"`, `castShadow`, `shadow-mapSize: [2048, 2048]`, `shadow-bias: -0.0003`
  - Rim `directionalLight`: `position: [-4.8, 3.2, -3.2]`, `intensity: 0.95`, `color: "#8CC4BE"` (Ganga river teal)
  - Arch `spotLight`: `position: [0, 5.8, -3.5]`, `intensity: 2.6`, `angle: 0.58`, `penumbra: 0.9`, `color: "#DFAF60"`
  - Procedural `<Environment resolution={256} frames={1}>` with 3 `<Lightformer>` panels (`#FFF2DC`, `#CFA869`, `#6BA19C`)
  - `<ContactShadows position={[0, -1.36, 0]} opacity={0.6} scale={9} blur={2.2} far={3.5} color="#14060B" />`
  - `<Sparkles count={42} scale={[5.2, 3.4, 4.2]} position={[0, 1.35, 0]} size={2.1} speed={0.28} opacity={0.55} color="#EBD39D" />`
- **Stage props:** Chunar sandstone stepped plinth + inlaid brass compass rings + carved Indo-Gothic sandstone archway + swinging heritage brass lantern + Electric Kettle (+ kulhad + steam) + Induction Cooktop + Brass Study Lamp + Textbooks stack + 3-tier Steel Tiffin + floating ANC Headphones.
- **Controls:** `<OrbitControls enablePan={false} enableZoom={false} minPolarAngle={Math.PI * 0.22} maxPolarAngle={Math.PI * 0.48} minAzimuthAngle={-Math.PI * 0.48} maxAzimuthAngle={Math.PI * 0.48} />`
- **Fallback & recovery:** Lazy-loaded via `React.lazy` + `Suspense`, `SceneErrorBoundary`, `/images/hero-fallback.jpg` for reduced-motion/low-end fallback, and `webglcontextlost` (`e.preventDefault()`) + `webglcontextrestored`.

---

## 8. Breakpoints (Tailwind Defaults)
- Mobile base: `< 640px` (360–639px)
- `sm`: `640px`
- `md`: `768px`
- `lg`: `1024px` (3D desktop offset, sticky rails, sidebar filters, desktop nav)
- `xl`: `1280px` (vertical edge telemetry pills, 3-column marketplace grid)
- `2xl`: `1536px`

---

## 9. Reference Dependencies (`punah-ref/package.json`)
- `@react-three/drei`, `@react-three/fiber`, `three` (+ `@types/three`) — already installed in SpotDeal
- `framer-motion`, `lucide-react`, `clsx`, `tailwind-merge`, `tailwindcss` — already installed in SpotDeal
- `leaflet` (`^1.9.4`) + `@types/leaflet` — used in `punah-ref`'s `CampusHubMap.tsx` (**NOT** installed in SpotDeal; we use a zero-dependency Chunar sandstone SVG schematic map unless you approve adding Leaflet).
