import { RAMPS, bayerThreshold, hexToRgb } from './palette';

export interface SpriteCanvas {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
}

export class PixelBuf {
  w: number;
  h: number;
  data: Uint8ClampedArray;
  private cur: [number, number, number, number] = [0, 0, 0, 255];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  color(hex: string, alpha = 255) {
    const [r, g, b] = hexToRgb(hex);
    this.cur = [r, g, b, alpha];
  }

  px(x: number, y: number) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const i = (iy * this.w + ix) * 4;
    const [r, g, b, a] = this.cur;
    if (a >= 255) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = 255;
    } else {
      const sa = a / 255;
      const da = this.data[i + 3] / 255;
      const oa = sa + da * (1 - sa);
      if (oa <= 0) return;
      this.data[i] = (r * sa + this.data[i] * da * (1 - sa)) / oa;
      this.data[i + 1] = (g * sa + this.data[i + 1] * da * (1 - sa)) / oa;
      this.data[i + 2] = (b * sa + this.data[i + 2] * da * (1 - sa)) / oa;
      this.data[i + 3] = oa * 255;
    }
  }

  isOpaque(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    return this.data[(y * this.w + x) * 4 + 3] > 200;
  }

  rect(x: number, y: number, w: number, h: number) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) this.px(x + dx, y + dy);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number) {
    const dx = Math.abs((x1 | 0) - (x0 | 0));
    const dy = Math.abs((y1 | 0) - (y0 | 0));
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0 | 0;
    let y = y0 | 0;
    const tx = x1 | 0;
    const ty = y1 | 0;
    for (;;) {
      this.px(x, y);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
  }

  ditherEllipse(cx: number, cy: number, rx: number, ry: number, hex: string, alpha = 92) {
    this.color(hex, alpha);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d <= 1 && bayerThreshold(x, y) > d * 0.55) this.px(x, y);
      }
    }
  }

  clump(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    ramp: readonly string[],
    seed: number,
    translucentRim = false
  ) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const h = hash(x * 13 + seed, y * 17 + seed * 3);
        const edge = 0.92 + (h - 0.5) * 0.28;
        const d = Math.sqrt(nx * nx + ny * ny);
        if (d > edge) continue;
        // Directional shading from top-left sun + subsurface translucency on sunlit outer rim
        const light = (-nx * 0.55 - ny * 0.65) * 0.62 + 0.5 + (h - 0.5) * 0.14;
        const rimGlow = translucentRim && d > edge - 0.24 && nx + ny < -0.1;
        const idx = rimGlow
          ? ramp.length - 1
          : light > 0.76
          ? Math.min(4, ramp.length - 1)
          : light > 0.54
          ? Math.min(3, ramp.length - 1)
          : light > 0.34
          ? Math.min(2, ramp.length - 1)
          : 1;
        this.color(ramp[idx]);
        this.px(x, y);
      }
    }
  }

  selOut(shadowHex: string, litHex: string) {
    const out: Array<[number, number, string]> = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.isOpaque(x, y)) continue;
        const top = this.isOpaque(x, y - 1);
        const bot = this.isOpaque(x, y + 1);
        const lft = this.isOpaque(x - 1, y);
        const rgt = this.isOpaque(x + 1, y);
        if (top || bot || lft || rgt) {
          out.push([x, y, bot || rgt ? litHex : shadowHex]);
        }
      }
    }
    for (const [x, y, hex] of out) {
      this.color(hex);
      this.px(x, y);
    }
  }

  cleanOrphans() {
    const drop: Array<[number, number]> = [];
    for (let y = 1; y < this.h - 1; y++) {
      for (let x = 1; x < this.w - 1; x++) {
        if (!this.isOpaque(x, y)) continue;
        let n = 0;
        if (this.isOpaque(x - 1, y)) n++;
        if (this.isOpaque(x + 1, y)) n++;
        if (this.isOpaque(x, y - 1)) n++;
        if (this.isOpaque(x, y + 1)) n++;
        if (n === 0) drop.push([x, y]);
      }
    }
    for (const [x, y] of drop) {
      this.data[(y * this.w + x) * 4 + 3] = 0;
    }
  }

  toCanvas(anchorX: number, anchorY: number): SpriteCanvas {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(this.w, this.h);
    img.data.set(this.data);
    ctx.putImageData(img, 0, 0);
    return { canvas, w: this.w, h: this.h, anchorX, anchorY };
  }
}

export function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

export function compositeOver(dst: PixelBuf, src: PixelBuf) {
  for (let i = 0; i < dst.data.length; i += 4) {
    if (src.data[i + 3] > 0) {
      dst.data[i] = src.data[i];
      dst.data[i + 1] = src.data[i + 1];
      dst.data[i + 2] = src.data[i + 2];
      dst.data[i + 3] = src.data[i + 3];
    }
  }
}

export function applySnowCap(layer: PixelBuf, density = 0.72) {
  const cap: Array<[number, number, string]> = [];
  for (let y = 1; y < layer.h; y++) {
    for (let x = 0; x < layer.w; x++) {
      if (!layer.isOpaque(x, y)) continue;
      if (!layer.isOpaque(x, y - 1)) {
        const h = hash(x * 7, y * 13);
        if (h < density) {
          cap.push([x, y, h < density * 0.65 ? RAMPS.snow[2] : RAMPS.snow[1]]);
          if (y + 1 < layer.h && layer.isOpaque(x, y + 1) && h < density * 0.45) {
            cap.push([x, y + 1, RAMPS.snow[1]]);
          }
        }
      }
    }
  }
  for (const [x, y, col] of cap) {
    layer.color(col);
    layer.px(x, y);
  }
}

// --- SPACE COLONIZATION BRANCHING SKELETON ---
interface BranchNode {
  x: number;
  y: number;
  parent: number;
  depth: number;
  children: number;
}

function buildSpaceColonization(
  cx: number,
  baseY: number,
  seed: number,
  style: 'blossom' | 'pine'
): BranchNode[] {
  const nodes: BranchNode[] = [
    { x: cx, y: baseY, parent: -1, depth: 0, children: 0 },
    { x: cx + (seed % 2 === 0 ? -0.6 : 0.6), y: baseY - 5, parent: 0, depth: 1, children: 0 },
    { x: cx + (seed % 2 === 0 ? 0.5 : -0.5), y: baseY - 10, parent: 1, depth: 2, children: 0 },
    { x: cx, y: baseY - (style === 'pine' ? 16 : 15), parent: 2, depth: 3, children: 0 },
  ];
  nodes[0].children = 1;
  nodes[1].children = 1;
  nodes[2].children = 1;

  // Scatter organic crown attractor points
  const attractors: Array<{ x: number; y: number; alive: boolean }> = [];
  const count = style === 'pine' ? 16 : 22;
  const crownRx = style === 'pine' ? 16 : 15;
  const crownRy = style === 'pine' ? 11 : 13;
  const crownCy = style === 'pine' ? baseY - 31 : baseY - 28;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + hash(seed + i, i * 3) * 0.5;
    const r = 0.45 + hash(i * 11, seed + 5) * 0.58;
    const ax = cx + Math.cos(a) * crownRx * r;
    const ay = crownCy + Math.sin(a) * crownRy * r;
    // Slight asymmetry for painterly bonsai/sakura silhouette
    attractors.push({
      x: ax + (style === 'pine' && i % 3 === 0 ? (seed % 2 === 0 ? -4 : 4) : 0),
      y: ay,
      alive: true,
    });
  }

  const influence = 18;
  const killDist = 4.6;
  const step = 3.6;

  for (let iter = 0; iter < 14; iter++) {
    const pulls = new Map<number, { sx: number; sy: number; n: number }>();
    let anyAlive = false;

    for (const att of attractors) {
      if (!att.alive) continue;
      anyAlive = true;
      let best = -1;
      let bestD = influence;
      for (let i = 2; i < nodes.length; i++) {
        const d = Math.hypot(att.x - nodes[i].x, att.y - nodes[i].y);
        if (d < killDist) {
          att.alive = false;
          best = -1;
          break;
        }
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (best >= 0 && att.alive) {
        const dx = att.x - nodes[best].x;
        const dy = att.y - nodes[best].y;
        const len = Math.max(0.001, Math.hypot(dx, dy));
        const cur = pulls.get(best) ?? { sx: 0, sy: 0, n: 0 };
        cur.sx += dx / len;
        cur.sy += dy / len;
        cur.n += 1;
        pulls.set(best, cur);
      }
    }

    if (!anyAlive || pulls.size === 0) break;

    for (const [parentIdx, p] of pulls.entries()) {
      const len = Math.max(0.001, Math.hypot(p.sx, p.sy));
      const par = nodes[parentIdx];
      nodes.push({
        x: par.x + (p.sx / len) * step,
        y: par.y + (p.sy / len) * step,
        parent: parentIdx,
        depth: par.depth + 1,
        children: 0,
      });
      par.children += 1;
    }
  }
  return nodes;
}

const skeletonCache = new Map<string, BranchNode[]>();

function getSkeleton(seed: number, style: 'blossom' | 'pine'): BranchNode[] {
  const key = `${style}|${seed}`;
  const hit = skeletonCache.get(key);
  if (hit) return hit;
  const built = buildSpaceColonization(26, 52, seed, style);
  skeletonCache.set(key, built);
  return built;
}

/**
 * Space-colonization blossom tree (sakura / maple) with curved twisting wood,
 * glowing translucent canopy rims, ground blossom scatter & 4-frame wind sway.
 */
export function drawColonizedTree(
  ramp: readonly string[],
  variant: number,
  frame: number,
  bare = false,
  snowy = false,
  isBlossom = true
): SpriteCanvas {
  const b = new PixelBuf(52, 60);
  const cx = 26;
  const baseY = 52;
  const sway = [0, 1, 1, 0][frame % 4];
  const nodes = getSkeleton(variant * 13 + (isBlossom ? 3 : 29), 'blossom');

  // Ground ambient occlusion & fallen blossom carpet
  b.ditherEllipse(cx, baseY + 1, 7, 2.5, '#131A2B', 115);
  if (snowy) {
    b.ditherEllipse(cx, baseY + 1, 11, 4, RAMPS.snow[1], 110);
  } else {
    for (let i = 0; i < 8; i++) {
      const px = Math.round((hash(i * 7, variant) - 0.5) * 18);
      const py = Math.round((hash(variant, i * 11) - 0.3) * 6);
      b.color(ramp[i % 2 === 0 ? 3 : 2]);
      b.px(cx + px, baseY + py);
    }
  }

  // Mossy root flares
  b.color(RAMPS.bark[0]);
  b.line(cx - 4, baseY + 1, cx - 1, baseY - 3);
  b.line(cx + 4, baseY + 1, cx + 1, baseY - 3);
  b.color(RAMPS.bark[1]);
  b.line(cx - 3, baseY, cx - 1, baseY - 3);
  if (!snowy) {
    b.color(RAMPS.grass[1]);
    b.px(cx - 3, baseY);
    b.px(cx + 2, baseY + 1);
  }

  // Draw tapered space-colonized trunk & limbs (thicker at root, 1px at terminal twigs)
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const p = nodes[n.parent];
    const swayAmt = Math.max(0, (n.depth - 3) * 0.25) * sway;
    const pSwayAmt = Math.max(0, (p.depth - 3) * 0.25) * sway;
    const x0 = Math.round(p.x + pSwayAmt);
    const y0 = Math.round(p.y);
    const x1 = Math.round(n.x + swayAmt);
    const y1 = Math.round(n.y);

    if (n.depth <= 2) {
      b.color(RAMPS.bark[0]);
      b.line(x0 + 2, y0, x1 + 1, y1);
      b.color(RAMPS.bark[1]);
      b.line(x0, y0, x1, y1);
      b.line(x0 + 1, y0, x1 + 1, y1);
      b.color(RAMPS.bark[2]);
      b.line(x0 - 1, y0, x1 - 1, y1);
    } else if (n.depth <= 4) {
      b.color(RAMPS.bark[0]);
      b.line(x0 + 1, y0, x1 + 1, y1);
      b.color(RAMPS.bark[1]);
      b.line(x0, y0, x1, y1);
    } else {
      b.color(RAMPS.bark[1]);
      b.line(x0, y0, x1, y1);
    }
  }

  if (bare) {
    // Frost-crusted bare twigs in winter
    b.color(RAMPS.snow[2]);
    for (let i = 4; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.children === 0 || n.depth >= 5) {
        const sx = Math.round(n.x + Math.max(0, (n.depth - 3) * 0.25) * sway);
        const sy = Math.round(n.y);
        b.px(sx, sy - 1);
        if (i % 2 === 0) b.px(sx - 1, sy - 1);
      }
    }
    b.cleanOrphans();
    return b.toCanvas(cx, baseY);
  }

  // Dense sunlit blossom / maple clusters attached directly to space-colonized branch tips!
  const foliage = new PixelBuf(52, 60);
  // First draw deep inner-crown back clusters for rich volume
  for (let i = 4; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.depth < 4) continue;
    const sx = Math.round(n.x + Math.max(0, (n.depth - 3) * 0.28) * sway);
    const sy = Math.round(n.y);
    const isTip = n.children === 0;
    const rx = isTip ? 6.2 : 4.8;
    const ry = isTip ? 4.4 : 3.4;
    foliage.clump(sx, sy - 1, rx, ry, ramp, variant * 17 + i * 5, isTip);
  }
  // Crown apex cap
  foliage.clump(cx - 1 + sway, baseY - 35, 7.2, 4.8, ramp, variant * 19 + 91, true);
  // Stray organic blossom pixels catching top-left sun
  foliage.color(ramp[ramp.length - 1]);
  foliage.px(cx - 6 + sway, baseY - 36);
  foliage.px(cx + 3 + sway, baseY - 39);
  if (snowy) applySnowCap(foliage, 0.72);
  foliage.cleanOrphans();
  foliage.selOut(snowy ? RAMPS.snow[0] : ramp[0], ramp[1]);

  compositeOver(b, foliage);
  return b.toCanvas(cx, baseY);
}

/**
 * Space-colonization sculpted Japanese black pine (Matsu) with twisting
 * reddish trunk & horizontal cloud needle pads.
 */
export function drawColonizedPine(snowy: boolean, variant: number, frame: number): SpriteCanvas {
  const b = new PixelBuf(52, 64);
  const cx = 26;
  const baseY = 56;
  const sway = [0, 1, 0, -1][frame % 4];
  const nodes = getSkeleton(variant * 17 + 7, 'pine');

  b.ditherEllipse(cx, baseY + 1, 7, 2.5, '#131A2B', 115);
  if (snowy) b.ditherEllipse(cx, baseY + 1, 10, 3.8, RAMPS.snow[1], 110);

  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const p = nodes[n.parent];
    const x0 = Math.round(p.x);
    const y0 = Math.round(p.y + 4);
    const x1 = Math.round(n.x + (n.depth > 4 ? sway : 0));
    const y1 = Math.round(n.y + 4);
    if (n.depth <= 3) {
      b.color(RAMPS.bark[0]);
      b.line(x0 + 1, y0, x1 + 1, y1);
      b.color(RAMPS.bark[1]);
      b.line(x0, y0, x1, y1);
      b.color(RAMPS.bark[2]);
      b.line(x0 - 1, y0, x1 - 1, y1);
    } else {
      b.color(RAMPS.bark[1]);
      b.line(x0, y0, x1, y1);
    }
  }

  const pads = new PixelBuf(52, 64);
  for (let i = 4; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.children !== 0) continue;
    const px = Math.round(n.x + sway);
    const py = Math.round(n.y + 3);
    pads.clump(px, py, 7.2, 3.3, RAMPS.pine, variant * 23 + i * 7, true);
  }
  pads.clump(cx + sway, baseY - 37, 8.2, 3.6, RAMPS.pine, 97, true);
  if (snowy) applySnowCap(pads, 0.72);
  pads.cleanOrphans();
  pads.selOut(RAMPS.pine[0], snowy ? RAMPS.snow[0] : RAMPS.pine[1]);
  compositeOver(b, pads);
  return b.toCanvas(cx, baseY);
}

/** Tiny carved stone fox guardian (Kitsune) seated beside the shrine courtyard */
export function drawKitsune(snowy = false): SpriteCanvas {
  const b = new PixelBuf(18, 22);
  const cx = 9;
  const baseY = 18;
  b.ditherEllipse(cx, baseY + 1, 4, 2, '#131A2B', 110);
  // Pedestal
  b.color(RAMPS.stone[0]);
  b.rect(cx - 4, baseY - 3, 8, 3);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 3, baseY - 3, 5, 2);
  // Seated fox body
  b.color(RAMPS.plaster[2]);
  b.rect(cx - 2, baseY - 10, 4, 7);
  b.color(RAMPS.plaster[1]);
  b.rect(cx + 1, baseY - 10, 1, 7);
  // Upright curled tail
  b.color(RAMPS.plaster[2]);
  b.rect(cx + 2, baseY - 9, 2, 5);
  // Pointed ears + head
  b.color(RAMPS.plaster[2]);
  b.rect(cx - 3, baseY - 13, 4, 3);
  b.px(cx - 2, baseY - 14);
  b.px(cx, baseY - 14);
  // Vermilion bib (yodarekake)
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 2, baseY - 9, 3, 2);
  if (snowy) {
    b.color(RAMPS.snow[2]);
    b.px(cx - 2, baseY - 15);
    b.px(cx, baseY - 15);
  }
  return b.toCanvas(cx, baseY);
}

/** Charming countryside wooden scarecrow (Kakashi) perched by the rice paddies */
export function drawScarecrow(frame: number, snowy = false): SpriteCanvas {
  const b = new PixelBuf(24, 32);
  const cx = 12;
  const baseY = 27;
  const tilt = [0, 0, 1, 0][frame % 4];
  b.ditherEllipse(cx, baseY + 1, 4, 1.5, '#131A2B', 95);
  // Bamboo stake & crossbar arms
  b.color(RAMPS.wood[1]);
  b.rect(cx, baseY - 20, 1, 20);
  b.rect(cx - 7, baseY - 14, 15, 1);
  // Indigo kimono tunic
  b.color(RAMPS.roof[2]);
  b.rect(cx - 3, baseY - 14, 7, 6);
  b.color(RAMPS.roof[0]);
  b.rect(cx + 2, baseY - 14, 2, 6);
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 3, baseY - 10, 7, 1);
  // Straw head + conical sugegasa hat
  b.color(RAMPS.paper[0]);
  b.rect(cx - 1 + tilt, baseY - 18, 3, 3);
  b.color(snowy ? RAMPS.snow[2] : RAMPS.thatch[3]);
  b.rect(cx - 5 + tilt, baseY - 19, 11, 1);
  b.color(snowy ? RAMPS.snow[2] : RAMPS.thatch[4]);
  b.rect(cx - 3 + tilt, baseY - 20, 7, 1);
  b.rect(cx - 1 + tilt, baseY - 21, 3, 1);
  return b.toCanvas(cx, baseY);
}
