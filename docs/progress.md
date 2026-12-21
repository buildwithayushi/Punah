# SpotDeal Visual Foundation Progress

- [x] **Palette Lock (`src/world/palette.ts`)**: Replaced cold navy/cyan grid & borders with warm plum-black (`#0b0a12 → #170f1e`), charcoal panels (`#17141d`), wood-amber bevels (`#5b4630`), and warm sunset/grass/lantern/wood block palette.
- [x] **Pixel Font Fix (`index.html`, `tailwind.config.js`, `index.css`)**: Replaced `Silkscreen` with **`Pixelify Sans`** (`min 12px`, `tracking-[0.04em]`) so `"SPOTDEAL"`, `"NUMBERS"`, and `"TOWERS"` render legibly.
- [x] **One Shared World Canvas (`src/world/SharedWorldCanvas.tsx`, `src/world/voxelCache.ts`, `src/world/WorldLightingRig.tsx`)**: All below-hero dioramas share **one WebGL context** via drei `<View>`, reusing hero `createVoxelTextures()`, `RECOGNIZABLE_PROPS`, baked per-face vertex shading, warm hemisphere + sun lighting, and `requestIdleCallback` shader prewarming.
- [x] **Instant Poster Layers**: Every `<View>` renders over an immediate CSS gradient poster (`.poster-storm` / `.poster-golden`) so there is never an empty black canvas flash.
- [x] **Expanded Layouts**: Diorama viewports fill their panels (`aspect-[16/9]` / `aspect-[21/6]`, slim `VoxelPanel` headers, zero dead margins).
- [x] **Hero Untouched**: Hero canvas, golden-hour campfire, drag-to-rotate, and loader remain completely intact.
