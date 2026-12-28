import * as THREE from 'three';

/**
 * Procedural PBR Texture Engine for PUNAH (पुनः).
 * Generates crisp, realistic CanvasTextures in memory with zero external fetches:
 * - Chunar Sandstone (albedo + bump)
 * - Brushed Stainless Steel (albedo + bump)
 * - Induction Cooktop Ceramic Glass Display (crisp UI + copper coils)
 * - Hardcover Engineering Textbook Covers (linen grain + gold foil typography)
 * - Hammered Burnished Brass (subtle patina + sheen)
 */

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createSandstoneTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const rand = seededRand(1919); // BENCO founding year seed

  // Warm Chunar sandstone base
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#D2B592');
  grad.addColorStop(0.5, '#C4A27D');
  grad.addColorStop(1, '#B8936C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle horizontal sedimentary strata bands
  for (let y = 0; y < size; y += 6) {
    const alpha = 0.03 + rand() * 0.05;
    ctx.fillStyle = rand() > 0.5 ? `rgba(145, 92, 62, ${alpha})` : `rgba(242, 224, 196, ${alpha})`;
    ctx.fillRect(0, y, size, 2 + rand() * 5);

    const bVal = Math.floor(110 + rand() * 35);
    bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bctx.fillRect(0, y, size, 2 + rand() * 4);
  }

  // Fine sandstone mineral grain speckles
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.5 + rand() * 1.6;
    const tone = rand();
    if (tone < 0.4) {
      ctx.fillStyle = 'rgba(110, 68, 46, 0.16)';
      bctx.fillStyle = 'rgba(60, 60, 60, 0.25)';
    } else if (tone < 0.78) {
      ctx.fillStyle = 'rgba(245, 232, 208, 0.18)';
      bctx.fillStyle = 'rgba(200, 200, 200, 0.22)';
    } else {
      ctx.fillStyle = 'rgba(168, 102, 74, 0.14)';
      bctx.fillStyle = 'rgba(100, 100, 100, 0.2)';
    }
    ctx.fillRect(x, y, r, r);
    bctx.fillRect(x, y, r, r);
  }

  // Subtle ashlar stone block joints
  ctx.strokeStyle = 'rgba(92, 58, 38, 0.16)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#303030';
  bctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const y = row * 128;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(size, y);
    bctx.stroke();
    const offset = row % 2 === 0 ? 0 : 128;
    for (let x = offset; x < size; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 128);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x, y + 128);
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

export function createBrushedMetalTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(42);

  ctx.fillStyle = '#D8D4CC';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const delta = Math.floor((rand() - 0.5) * 32);
    const v = Math.min(248, Math.max(180, 216 + delta));
    ctx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
    ctx.fillRect(0, y, size, 1);
  }

  // Subtle horizontal polish bands
  for (let i = 0; i < 180; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const w = 80 + rand() * 240;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(90,82,74,0.08)';
    ctx.fillRect(x, y, w, 1.2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createInductionGlassTexture() {
  const w = 1024;
  const h = 820;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep smoked obsidian ceramic glass
  const bg = ctx.createRadialGradient(w / 2, h * 0.44, 40, w / 2, h * 0.44, w * 0.65);
  bg.addColorStop(0, '#221C1A');
  bg.addColorStop(0.55, '#141110');
  bg.addColorStop(1, '#0C0A09');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle hairline frame inset
  ctx.strokeStyle = 'rgba(207, 168, 105, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Concentric brass/copper heating zone markings
  const cx = w / 2;
  const cy = h * 0.42;
  const rings = [245, 222, 175, 130, 82];
  rings.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle =
      idx === 0
        ? 'rgba(218, 168, 92, 0.85)'
        : idx === 1
        ? 'rgba(218, 168, 92, 0.32)'
        : 'rgba(228, 205, 158, 0.5)';
    ctx.lineWidth = idx === 0 ? 5 : 2;
    if (idx === 2) ctx.setLineDash([14, 10]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Center emblem text
  ctx.fillStyle = 'rgba(228, 205, 158, 0.72)';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('INDUCTION • 2100W', cx, cy + 8);

  // Subtle diagonal glass glare
  const glare = ctx.createLinearGradient(0, 0, w * 0.75, h * 0.7);
  glare.addColorStop(0, 'rgba(255,245,225,0.08)');
  glare.addColorStop(0.4, 'rgba(255,245,225,0.02)');
  glare.addColorStop(0.42, 'rgba(255,245,225,0)');
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, w, h);

  // Bottom LED control strip
  ctx.fillStyle = 'rgba(53, 19, 31, 0.85)';
  ctx.fillRect(90, h - 160, w - 180, 104);
  ctx.strokeStyle = 'rgba(207, 168, 105, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(90, h - 160, w - 180, 104);

  // Digital 7-segment style readout
  ctx.fillStyle = '#FFB357';
  ctx.font = 'bold 54px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('1600', cx, h - 92);
  ctx.fillStyle = 'rgba(255, 200, 128, 0.7)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('CHAI MODE • READY', cx, h - 68);

  // Touch icons
  const labels = ['BOIL', 'MAGGI', '  −  ', '  +  ', 'TIMER', 'PWR'];
  const xs = [165, 275, 390, 634, 745, 855];
  labels.forEach((lbl, i) => {
    ctx.beginPath();
    ctx.arc(xs[i], h - 108, 28, 0, Math.PI * 2);
    ctx.strokeStyle = i === 5 ? 'rgba(255, 145, 110, 0.85)' : 'rgba(228, 205, 158, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = i === 5 ? '#FFB299' : '#E4CD9E';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(lbl, xs[i], h - 103);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createBookCoverTexture(title: string, subtitle: string, bgHex: string) {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(title.length * 97);

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  // Woven linen cloth texture
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(rand() * w, rand() * h, rand() > 0.5 ? 6 : 1.5, rand() > 0.5 ? 1.5 : 6);
  }

  // Gold foil border
  ctx.strokeStyle = 'rgba(228, 205, 158, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, w - 52, h - 52);
  ctx.strokeStyle = 'rgba(228, 205, 158, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // Foil typography
  ctx.fillStyle = '#EBD7AD';
  ctx.textAlign = 'center';
  ctx.font = '600 40px Georgia, serif';
  ctx.fillText(title, w / 2, h / 2 - 8);

  ctx.fillStyle = 'rgba(235, 215, 173, 0.78)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, w / 2, h / 2 + 34);

  ctx.fillStyle = 'rgba(235, 215, 173, 0.58)';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('IIT (BHU) • LIBRARY EDITION', w / 2, h - 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBrassTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(2012);

  ctx.fillStyle = '#C9A15A';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 232, 180, 0.14)' : 'rgba(110, 74, 24, 0.14)';
    ctx.fillRect(x, y, 2 + rand() * 8, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
