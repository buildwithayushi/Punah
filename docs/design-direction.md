# SpotDeal — Design Direction (Unified Golden-Hour Voxel World)

## Locked Palette (`src/world/palette.ts`)
- World background: warm plum-black `#0b0a12` → `#170f1e` (no cold blue grid or cyan borders)
- Panel surface: warm charcoal `#17141d` with wood-amber bevel border `#5b4630`
- Text: `#f4efe6` · Muted: `#b9ad9f`
- Storm sky: `#14101f` → `#3a1626` (lavender lightning `#c4b5fd`)
- Golden-hour sky: `#1d1b33` → `#ff9e4f` → `#ffc58a` / rose `#ff7aa2`
- Voxel blocks: grass `#4f9a2b`/`#6cb33d`, dirt `#7a4a2b`/`#5a3720`, stone `#8a8f98`, wood `#9b6a3a`, snow `#eef4f8`, lantern `#ffd23f`, flame `#ff8a2b`, rose `#ff6f91`, CTA green `#2ecc5f`, ice `#7ad7ff` (<5% highlights only)

## Shared Rendering (`src/world/`)
- **One shared R3F `<Canvas>`** (`SharedWorldCanvas.tsx`) renders all below-hero sections via drei `<View>` (2 WebGL contexts total: Hero + Shared World)
- `voxelCache.ts` shares baked per-face vertex-shaded box geometry + hero `16×16` pixel textures (`NearestFilter`)
- `WorldLightingRig.tsx`: warm hemisphere + low directional sun + minimum ambient so no scene goes murky
- `frameloop="demand"`, `dpr` capped at `1.5`, shader prewarm inside `requestIdleCallback`

## Typography
- Headings: **Space Grotesk** · Body: **Inter** · Small labels/numbers: **Pixelify Sans** (`min 12px`, `letter-spacing >= 0.04em`)
