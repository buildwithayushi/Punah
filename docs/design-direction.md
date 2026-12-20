# SpotDeal — Design Direction (Voxel Frozen World)

## Palette
- Sky & base: `#04070f` midnight navy fading into subtle `#10203a` dawn horizon
- Snow & ice: `#e6f2ff` snow, `#7dd3fc` frozen pond, `#b8d4f0` shadow frost
- Heritage campus: `#c25b6e` rose-pink wall, `#9e3b4f` deep red trim, `#e8c4a0` sandstone dome
- Warm accent: `#ff9f43` emissive lanterns & market stall glow against cool blue snow
- Nature & rock: `#2d6a4f` pine leaves, `#6b4c3b` dirt/trunk, `#64748b` stone underside

## Block Materials
- Original procedural 16×16 pixel `CanvasTexture` maps using `NearestFilter`
- Matte/flat voxel shading (`roughness: 0.92`, `metalness: 0`) so blocks read crisp, not glossy
- Emissive-only selective bloom on orange lanterns

## Lighting & Motion
- Cool directional moonlight/sky key + warm lantern point lights
- Staggered ripple-rise island build intro (< 3s, skippable, once per session)
- Slow bobbing marketplace props, drifting blocky clouds, cube snowfall
- Smooth Lenis + GSAP ScrollTrigger camera orbit & dolly; `dpr` capped at `1.5`
