# SpotDeal — Design Direction (Golden-Hour Voxel)

## Locked Palette
- Background (deep teal-navy): `#0b1b2e`
- Panel surface (warm charcoal): `#16181d`
- Ink / Snow white: `#f5f7fa` | Muted: `#a3b1c2`
- Primary CTA (grass green): `#4caf2a` (brighter hover)
- Lantern amber: `#ffbf3f`
- Gradient / Progress (sunset orange → rose-pink): `#ff9e4f` → `#ff7aa2`
- Cool magic accent (highlights only): `#3ec3ff`
- Status: Available `#22c55e` · Reserved `#f59e0b` · Sold `#ef4444`

## Typography & Components
- Headings: **Space Grotesk** · Body: **Inter** · Pixel labels/badges/numbers: **Silkscreen**
- Framed `VoxelPanel` with bezel + corner logo slot, beveled grass-green pill `Button`, `RoundArrowButton`, orange→pink `SegmentedProgressBar`, `.inventory-slot` cards, `.achievement-toast` popups
- CSS `.pixel-block-bg` utility + lightweight `SnowParticles` canvas (paused off-screen)
