/**
 * Single locked palette for all SpotDeal voxel sections below the hero.
 * Sampled to sit seamlessly alongside the golden-hour hero render:
 * - Warm plum-black backgrounds (no cold blue grid or cyan borders)
 * - Warm charcoal panels with wood-amber bevels
 * - Strictly 5 hues max per scene; no pure primaries (#f00, #00f)
 * - Ice blue reserved strictly for ice/pond/tiny magic highlights (<5%)
 */
export const WORLD_PALETTE = {
  // Surfaces & UI
  bgDeep: "#0b0a12",
  bgWarm: "#170f1e",
  panel: "#17141d",
  panelBorder: "#5b4630",
  panelBorderLight: "#7c5e3f",
  text: "#f4efe6",
  muted: "#b9ad9f",

  // Skies
  stormTop: "#14101f",
  stormHorizon: "#3a1626",
  stormFlash: "#c4b5fd",
  goldenTop: "#1d1b33",
  goldenMid: "#ff9e4f",
  goldenHorizon: "#ffc58a",
  goldenRose: "#ff7aa2",

  // Blocks
  grass: "#4f9a2b",
  grassLight: "#6cb33d",
  dirt: "#7a4a2b",
  dirtDark: "#5a3720",
  stone: "#8a8f98",
  stoneDark: "#6a6e78",
  wood: "#9b6a3a",
  woodDark: "#6e4726",
  snow: "#eef4f8",
  roofWarm: "#a85258",
  roofDeep: "#7a3842",

  // Emissives & Accents
  lantern: "#ffd23f",
  flame: "#ff8a2b",
  rose: "#ff6f91",
  ctaGreen: "#2ecc5f",
  ice: "#7ad7ff",

  // Semantic Status
  available: "#2ecc5f",
  reserved: "#ffd23f",
  sold: "#d9534f",
} as const;

/**
 * Applies deterministic subtle brightness jitter (about +/- 8%) so
 * neighboring voxel blocks never look flat or plastic.
 */
export function jitterHex(hex: string, seed: number, amount = 0.08): string {
  const n = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const frac = n - Math.floor(n); // 0..1
  const factor = 1 + (frac * 2 - 1) * amount;

  const clean = hex.replace("#", "");
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));

  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
