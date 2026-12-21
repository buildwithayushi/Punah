# SpotDeal Visual Redesign Progress

- [x] **Hero & Loader**: Golden-hour voxel campus island (`HeroScene3D`), `TIME_OF_DAY` switch, recognizable voxel props with status cards, drag-to-rotate (`yaw`), golden-hour campfire loader (`Preloader`), Pause/Play & Reset buttons, scroll progress bar.
- [x] **World System & Shared Kit**: Locked palette (`#0b1b2e`, `#16181d`, `#4caf2a`, `#ffbf3f`, `#ff9e4f → #ff7aa2`, `#3ec3ff`), `VoxelMiniMap` (wired in `LandingPage`), `VoxelCampFooterArt` (wired in `SiteFooter`), `VoxelPanel`, `SegmentedProgressBar`, `SnowParticles` (all wired into `ProblemSolutionSection`).
- [x] **Problem → Solution Diorama**: Replaced in place with framed `VoxelPanel`, `SegmentedProgressBar` + labeled dots (`Problem`, `Shift`, `Solution`), `SnowParticles`, crossfading storm→golden-hour sky, and lazy-loaded demand-rendered `ProblemSolutionDiorama` R3F village (cobbled path, 4 hostel houses, signpost buried by falling bubbles, campfire, 6 stalls with flags).
- [x] **Live Availability & Quest Board Diorama**: Replaced inside `LiveAvailabilitySection` with `VoxelPanel`, lazy single-context `LiveAvailabilityDiorama` (Shelf + Quest Board with Rajputana hostel & courier), and mobile carousel using `RoundArrowButton` + `SegmentedProgressBar`.
- [x] **Trust, Stats, CTA, Footer**: Warm golden-hour styling, `.achievement-toast` popups, XP-style pixel `RatingBars`, campfire skyline SVG, orange→pink `BackToTopButton`.
- [x] **App Pages**: `AppLayout`, `StateViews`, and `BrowsePage` restyled with `.inventory-slot` cards and `.pixel-block-bg` (zero WebGL on app pages).
