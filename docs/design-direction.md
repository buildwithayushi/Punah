# SpotDeal — Design Direction (Voxel Golden-Hour Campfire)

## Theme Switch
- Controlled via `TIME_OF_DAY` in `HeroScene3D.tsx` (`"golden"` default, `"night"` preserved)

## Palette (Golden Hour)
- Sky gradient: `#071521` deep teal-navy → `#d97706` amber → `#ec4899` rose-pink horizon
- Island: `#4ade80` / `#22c55e` lush grass tops, `#6b4c3b` dirt, `#64748b` stone underside
- Heritage campus: `#c86d7d` rose-pink walls, `#9e3b4f` deep red trim, `#e8c4a0` sandstone dome
- Warm accent: `#ff9f43` flickering campfire & lanterns, `#fbbf24` rising sparks & fireflies
- Cool magic accent: `#38bdf8` subtle glowing window/portal blocks
- Primary CTA: grass-green pill `#4ade80` → `#22c55e` with bevel & hover glow

## Lighting & Motion
- Low warm directional sun key + flickering campfire point light + soft teal sky fill
- Warm drifting fireflies, rising campfire sparks, animated flame voxels
- Session-persisted Pause/Play toggle freezes 3D motion & particles for accessibility
- Thin orange→pink segmented scroll progress bar along the hero bottom edge
