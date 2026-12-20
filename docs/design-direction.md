# SpotDeal — Design Direction (Frozeverse)

## Palette
- Base background: `#04070f` (near-black midnight navy)
- Frosted surface: `rgba(12, 22, 42, 0.58)` with `backdrop-filter: blur(20px)`
- Primary ice accent: `#38bdf8` (icy cyan) → `#2563eb` (electric blue)
- Specular highlight: `#e0f2fe` (frost white)
- Semantic status: Available `#22c55e`, Reserved `#f59e0b`, Sold `#ef4444`

## Materials & Lighting
- Glossy crystalline shards, bevelled ice cubes, and a central floating loot box
- Physically based `MeshPhysicalMaterial` (clearcoat, low roughness, metalness) + procedural `<Environment>`
- Soft volumetric-style navy fog (`#04070f`), subtle selective bloom, drifting snow-like particles

## Motion Rules
- Slow sin-wave floating and gentle orbital drift on 3D geometry
- Smooth Lenis + GSAP ScrollTrigger camera dolly on scroll
- Short (< 2.5s), skippable, once-per-session loot-box intro reveal
- Respect `prefers-reduced-motion` and cap `dpr` at `1.75`
