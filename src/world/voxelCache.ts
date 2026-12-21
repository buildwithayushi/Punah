import * as THREE from "three";
import { createVoxelTextures, type VoxelTextureSet } from "@/components/hero/voxel/voxelTextures";
import { WORLD_PALETTE } from "./palette";

/**
 * Builds a BoxGeometry with per-face shading baked into vertex colors
 * (top 1.0, front/back 0.82, left/right 0.70, bottom 0.55) so voxels read
 * crisply without heavy real-time shadow maps.
 */
export function createShadedBoxGeometry(size = 1): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(size, size, size);
  const normal = geo.getAttribute("normal");
  const count = normal.count;
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const nx = normal.getX(i);
    const ny = normal.getY(i);
    let shade = 0.82; // front / back default
    if (ny > 0.5) shade = 1.0; // top face
    else if (ny < -0.5) shade = 0.55; // bottom face
    else if (Math.abs(nx) > 0.5) shade = 0.7; // side faces

    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

export interface SharedVoxelKit {
  boxGeo: THREE.BoxGeometry;
  unitGeo: THREE.BoxGeometry;
  textures: VoxelTextureSet;
  materials: {
    grass: THREE.MeshStandardMaterial;
    grassLight: THREE.MeshStandardMaterial;
    dirt: THREE.MeshStandardMaterial;
    dirtDark: THREE.MeshStandardMaterial;
    stone: THREE.MeshStandardMaterial;
    stoneDark: THREE.MeshStandardMaterial;
    wood: THREE.MeshStandardMaterial;
    woodDark: THREE.MeshStandardMaterial;
    snow: THREE.MeshStandardMaterial;
    roofWarm: THREE.MeshStandardMaterial;
    roofDeep: THREE.MeshStandardMaterial;
    ice: THREE.MeshStandardMaterial;
    lantern: THREE.MeshStandardMaterial;
    flame: THREE.MeshStandardMaterial;
    rose: THREE.MeshStandardMaterial;
    ctaGreen: THREE.MeshStandardMaterial;
  };
}

let cachedKit: SharedVoxelKit | null = null;

/**
 * Singleton cache shared across all below-hero Views inside SharedWorldCanvas.
 * Reuses the hero's procedural 16x16 pixel textures so textures are created once.
 */
export function getSharedVoxelKit(): SharedVoxelKit {
  if (cachedKit) return cachedKit;

  const textures = createVoxelTextures();
  const boxGeo = createShadedBoxGeometry(1);
  const unitGeo = createShadedBoxGeometry(0.14);

  const matte = (color: string, map?: THREE.CanvasTexture) =>
    new THREE.MeshStandardMaterial({
      color,
      map,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0,
    });

  const emissive = (color: string, intensity = 1.45) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: intensity,
      roughness: 0.4,
      metalness: 0,
      toneMapped: false,
    });

  cachedKit = {
    boxGeo,
    unitGeo,
    textures,
    materials: {
      grass: matte(WORLD_PALETTE.grass),
      grassLight: matte(WORLD_PALETTE.grassLight),
      dirt: matte(WORLD_PALETTE.dirt, textures.dirt),
      dirtDark: matte(WORLD_PALETTE.dirtDark, textures.dirt),
      stone: matte(WORLD_PALETTE.stone, textures.stone),
      stoneDark: matte(WORLD_PALETTE.stoneDark, textures.stone),
      wood: matte(WORLD_PALETTE.wood, textures.wood),
      woodDark: matte(WORLD_PALETTE.woodDark, textures.wood),
      snow: matte(WORLD_PALETTE.snow, textures.snow),
      roofWarm: matte(WORLD_PALETTE.roofWarm, textures.wallPink),
      roofDeep: matte(WORLD_PALETTE.roofDeep, textures.wallRed),
      ice: new THREE.MeshStandardMaterial({
        color: WORLD_PALETTE.ice,
        map: textures.ice,
        emissive: WORLD_PALETTE.ice,
        emissiveIntensity: 0.25,
        vertexColors: true,
        roughness: 0.4,
        metalness: 0.05,
      }),
      lantern: emissive(WORLD_PALETTE.lantern, 1.55),
      flame: emissive(WORLD_PALETTE.flame, 1.85),
      rose: matte(WORLD_PALETTE.rose),
      ctaGreen: matte(WORLD_PALETTE.ctaGreen),
    },
  };

  return cachedKit;
}

/**
 * Simple neighbor-based ambient occlusion multiplier for grid-placed voxels.
 * Blocks touching 2+ neighbors darken subtly so corners feel grounded.
 */
export function getNeighborAO(neighborCount: number): number {
  if (neighborCount >= 4) return 0.72;
  if (neighborCount >= 2) return 0.84;
  return 1.0;
}
