import * as THREE from "three";

/**
 * Generates crisp 16x16 procedural pixel textures using NearestFilter.
 * Original art only — zero external image files needed.
 */
function makePixelTexture(
  draw: (ctx: CanvasRenderingContext2D, rng: () => number) => void,
  seed = 1
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext("2d")!;

  // Deterministic lightweight PRNG so textures look consistent across reloads
  let s = seed >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  draw(ctx, rng);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function speckle(
  ctx: CanvasRenderingContext2D,
  base: string,
  shades: string[],
  rng: () => number,
  density = 0.35
) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (rng() < density) {
        ctx.fillStyle = shades[Math.floor(rng() * shades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

export interface VoxelTextureSet {
  snow: THREE.CanvasTexture;
  dirt: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  ice: THREE.CanvasTexture;
  wallPink: THREE.CanvasTexture;
  wallRed: THREE.CanvasTexture;
  dome: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  leaf: THREE.CanvasTexture;
  awningA: THREE.CanvasTexture;
  awningB: THREE.CanvasTexture;
  dispose: () => void;
}

export function createVoxelTextures(): VoxelTextureSet {
  const snow = makePixelTexture(
    (ctx, rng) => speckle(ctx, "#e6f2ff", ["#d6e8fb", "#f5faff", "#cde1f7"], rng, 0.35),
    11
  );
  const dirt = makePixelTexture(
    (ctx, rng) => speckle(ctx, "#6b4c3b", ["#5b3f30", "#7c5844", "#4f3628"], rng, 0.45),
    23
  );
  const stone = makePixelTexture(
    (ctx, rng) => speckle(ctx, "#526073", ["#465365", "#617185", "#3b4656"], rng, 0.48),
    37
  );
  const ice = makePixelTexture(
    (ctx, rng) => {
      speckle(ctx, "#7dd3fc", ["#67c5f5", "#a5e4ff", "#5ab8e8"], rng, 0.3);
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(2, 3, 4, 1);
      ctx.fillRect(3, 4, 2, 1);
      ctx.fillRect(9, 10, 4, 1);
    },
    53
  );
  const wallPink = makePixelTexture(
    (ctx, rng) => {
      speckle(ctx, "#c86d7d", ["#b85e6e", "#d47c8b", "#bc6373"], rng, 0.25);
      // subtle brick mortar lines
      ctx.fillStyle = "#a64f5f";
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(7, 0, 1, 7);
      ctx.fillRect(15, 8, 1, 7);
    },
    71
  );
  const wallRed = makePixelTexture(
    (ctx, rng) => speckle(ctx, "#9e3b4f", ["#8a3143", "#b0455a"], rng, 0.32),
    83
  );
  const dome = makePixelTexture(
    (ctx, rng) => speckle(ctx, "#e8c4a0", ["#d8b18b", "#f2d3b4"], rng, 0.28),
    97
  );
  const wood = makePixelTexture(
    (ctx, rng) => {
      speckle(ctx, "#5c3d2e", ["#4a3023", "#6d4a38"], rng, 0.4);
      ctx.fillStyle = "#3e271c";
      ctx.fillRect(4, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
    },
    109
  );
  const leaf = makePixelTexture(
    (ctx, rng) => speckle(ctx, "#235c47", ["#1b4a39", "#2f7058", "#dceeff"], rng, 0.36),
    127
  );
  const awningA = makePixelTexture(
    (ctx) => {
      ctx.fillStyle = "#f97316";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(0, 0, 16, 4);
    },
    139
  );
  const awningB = makePixelTexture(
    (ctx) => {
      ctx.fillStyle = "#f0f7ff";
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = "#dbeafe";
      ctx.fillRect(0, 12, 16, 4);
    },
    149
  );

  const all = [
    snow,
    dirt,
    stone,
    ice,
    wallPink,
    wallRed,
    dome,
    wood,
    leaf,
    awningA,
    awningB,
  ];

  return {
    snow,
    dirt,
    stone,
    ice,
    wallPink,
    wallRed,
    dome,
    wood,
    leaf,
    awningA,
    awningB,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
