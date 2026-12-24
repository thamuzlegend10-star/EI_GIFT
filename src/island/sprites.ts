import {
  RAMPS,
  type Season,
  bayerThreshold,
  getMapleRamp,
  getSakuraRamp,
  hexToRgb,
} from './palette';

export type ItemCategory =
  | 'nature'
  | 'buildings'
  | 'decor'
  | 'lights'
  | 'paths'
  | 'terrain';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  kind: 'prop' | 'path' | 'terrain';
  footprint: [number, number];
  variants: number;
  hasFacings: boolean;
  frames: number;
  emitsLight?: boolean;
  lightRadius?: number;
  lightOffsetX?: number;
  lightOffsetY?: number;
}

export const ITEM_DEFS: ItemDef[] = [
  // Nature
  { id: 'sakura', name: 'Sakura', category: 'nature', kind: 'prop', footprint: [1, 1], variants: 3, hasFacings: false, frames: 4 },
  { id: 'maple', name: 'Maple', category: 'nature', kind: 'prop', footprint: [1, 1], variants: 2, hasFacings: false, frames: 4 },
  { id: 'pine', name: 'Pine', category: 'nature', kind: 'prop', footprint: [1, 1], variants: 2, hasFacings: false, frames: 4 },
  { id: 'bamboo', name: 'Bamboo', category: 'nature', kind: 'prop', footprint: [1, 1], variants: 2, hasFacings: false, frames: 4 },
  { id: 'bush', name: 'Bush', category: 'nature', kind: 'prop', footprint: [1, 1], variants: 2, hasFacings: false, frames: 1 },
  { id: 'flowers', name: 'Flowers', category: 'nature', kind: 'prop', footprint: [1, 1], variants: 2, hasFacings: false, frames: 1 },
  { id: 'rock', name: 'Rock', category: 'nature', kind: 'prop', footprint: [1, 1], variants: 3, hasFacings: false, frames: 1 },
  { id: 'paddy', name: 'Rice Paddy', category: 'nature', kind: 'path', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  // Buildings
  { id: 'shrine', name: 'Shrine', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 1, hasFacings: true, frames: 1, emitsLight: true, lightRadius: 22, lightOffsetX: -10, lightOffsetY: -1 },
  { id: 'torii', name: 'Torii', category: 'buildings', kind: 'prop', footprint: [2, 1], variants: 1, hasFacings: true, frames: 1 },
  { id: 'house', name: 'Farmhouse', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 2, hasFacings: true, frames: 1, emitsLight: true, lightRadius: 20, lightOffsetX: -10, lightOffsetY: 1 },
  { id: 'kura', name: 'Storehouse', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 1, hasFacings: true, frames: 1, emitsLight: true, lightRadius: 16, lightOffsetX: -10, lightOffsetY: -1 },
  { id: 'watermill', name: 'Watermill', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 1, hasFacings: true, frames: 8, emitsLight: true, lightRadius: 16, lightOffsetX: -10, lightOffsetY: 1 },
  // Decor
  { id: 'stone_lantern', name: 'Lantern', category: 'decor', kind: 'prop', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1, emitsLight: true, lightRadius: 15, lightOffsetX: 0, lightOffsetY: -6 },
  { id: 'bench', name: 'Bench', category: 'decor', kind: 'prop', footprint: [1, 1], variants: 1, hasFacings: true, frames: 1 },
  { id: 'well', name: 'Well', category: 'decor', kind: 'prop', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'fence', name: 'Fence', category: 'decor', kind: 'prop', footprint: [1, 1], variants: 1, hasFacings: true, frames: 1 },
  { id: 'banner', name: 'Banner', category: 'decor', kind: 'prop', footprint: [1, 1], variants: 2, hasFacings: false, frames: 4 },
  { id: 'bridge', name: 'Bridge', category: 'decor', kind: 'prop', footprint: [1, 1], variants: 1, hasFacings: true, frames: 1 },
  // Lights
  { id: 'paper_lantern', name: 'Paper Lamp', category: 'lights', kind: 'prop', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1, emitsLight: true, lightRadius: 16, lightOffsetX: 5, lightOffsetY: -5 },
  { id: 'lantern_string', name: 'Festoon', category: 'lights', kind: 'prop', footprint: [1, 1], variants: 1, hasFacings: true, frames: 1, emitsLight: true, lightRadius: 22, lightOffsetX: 0, lightOffsetY: -6 },
  // Paths
  { id: 'path_stone', name: 'Stone Path', category: 'paths', kind: 'path', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'path_dirt', name: 'Dirt Path', category: 'paths', kind: 'path', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'path_gravel', name: 'Gravel', category: 'paths', kind: 'path', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'path_clear', name: 'Clear Path', category: 'paths', kind: 'path', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  // Terrain
  { id: 'ter_raise', name: 'Raise', category: 'terrain', kind: 'terrain', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'ter_lower', name: 'Lower', category: 'terrain', kind: 'terrain', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'ter_water', name: 'Water', category: 'terrain', kind: 'terrain', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'ter_sand', name: 'Sand', category: 'terrain', kind: 'terrain', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
  { id: 'ter_grass', name: 'Grass', category: 'terrain', kind: 'terrain', footprint: [1, 1], variants: 1, hasFacings: false, frames: 1 },
];

export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(
  ITEM_DEFS.map((d) => [d.id, d])
);

export interface SpriteCanvas {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
}

class PixelBuf {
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
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0 | 0;
    let y = y0 | 0;
    for (;;) {
      this.px(x, y);
      if (x === (x1 | 0) && y === (y1 | 0)) break;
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
        if (d <= 1 && bayerThreshold(x, y) > d * 0.55) {
          this.px(x, y);
        }
      }
    }
  }

  /** Cluster clump shaded from top-left sun with slight organic edge irregularity */
  clump(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    ramp: readonly string[],
    seed: number
  ) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const h = hash(x * 13 + seed, y * 17 + seed * 3);
        const edge = 0.92 + (h - 0.5) * 0.28;
        const d = Math.sqrt(nx * nx + ny * ny);
        if (d > edge) continue;
        // Directional shading from top-left (-0.7, -0.7)
        const light = (-nx * 0.55 - ny * 0.65) * 0.6 + 0.5 + (h - 0.5) * 0.14;
        const idx =
          light > 0.78
            ? Math.min(4, ramp.length - 1)
            : light > 0.56
            ? Math.min(3, ramp.length - 1)
            : light > 0.34
            ? Math.min(2, ramp.length - 1)
            : 1;
        this.color(ramp[idx]);
        this.px(x, y);
      }
    }
  }

  /** Selective outline (sel-out): dark step of ramp, never pure black */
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

  /** Cleanup pass removing orphan single pixels */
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

  mirrorX(): PixelBuf {
    const m = new PixelBuf(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const src = (y * this.w + (this.w - 1 - x)) * 4;
        const dst = (y * this.w + x) * 4;
        m.data[dst] = this.data[src];
        m.data[dst + 1] = this.data[src + 1];
        m.data[dst + 2] = this.data[src + 2];
        m.data[dst + 3] = this.data[src + 3];
      }
    }
    return m;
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

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function compositeOver(dst: PixelBuf, src: PixelBuf) {
  for (let i = 0; i < dst.data.length; i += 4) {
    if (src.data[i + 3] > 0) {
      dst.data[i] = src.data[i];
      dst.data[i + 1] = src.data[i + 1];
      dst.data[i + 2] = src.data[i + 2];
      dst.data[i + 3] = src.data[i + 3];
    }
  }
}

/** Lightly dust exposed top pixels of a layer with crisp snow highlights */
function applySnowCap(layer: PixelBuf, density = 0.72) {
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

function drawTree(
  ramp: readonly string[],
  variant: number,
  frame: number,
  bare = false,
  snowy = false
): SpriteCanvas {
  const b = new PixelBuf(48, 56);
  const cx = 24;
  const baseY = 49;
  const sway = [0, 1, 1, 0][frame % 4];
  const lean = variant % 2 === 0 ? -1 : 1;

  // Dithered ground shadow toward bottom-right
  b.ditherEllipse(cx + 5, baseY + 1, 12, 5, '#1A1C2C', 96);

  // Fallen petals/leaves or snow patch around tree base
  if (snowy) {
    b.ditherEllipse(cx, baseY + 1, 10, 4, RAMPS.snow[1], 110);
  } else if (ramp === RAMPS.sakura || ramp === RAMPS.maple) {
    for (const [px, py] of [
      [-8, 1], [-4, 2], [2, 2], [7, 1], [-6, -1], [5, 0],
    ]) {
      b.color(ramp[px < 0 ? 3 : 2]);
      b.px(cx + px, baseY + py);
    }
  }

  // Mossy roots + gnarled textured trunk
  b.color(RAMPS.bark[0]);
  b.line(cx - 4, baseY + 1, cx - 1, baseY - 3);
  b.line(cx + 4, baseY + 1, cx + 1, baseY - 3);
  b.rect(cx - 2, baseY - 15, 5, 16);
  b.color(RAMPS.bark[1]);
  b.rect(cx - 1, baseY - 15, 3, 15);
  b.color(RAMPS.bark[2]);
  b.line(cx - 1, baseY - 15, cx - 1, baseY - 2);
  b.px(cx - 2, baseY - 1);
  // Subtle bark crevices
  b.color(RAMPS.bark[0]);
  b.px(cx + 1, baseY - 6);
  b.px(cx, baseY - 10);
  b.px(cx + 1, baseY - 13);
  // Root moss speck
  if (!snowy) {
    b.color(RAMPS.grass[1]);
    b.px(cx - 3, baseY);
    b.px(cx + 2, baseY);
  }

  // Sweeping upper branches
  b.color(RAMPS.bark[1]);
  b.line(cx, baseY - 13, cx - 7 + sway, baseY - 22);
  b.line(cx + 1, baseY - 14, cx + 8 + sway, baseY - 23);
  b.line(cx, baseY - 15, cx + lean * 2 + sway, baseY - 28);
  b.color(RAMPS.bark[0]);
  b.line(cx - 1, baseY - 13, cx - 8 + sway, baseY - 21);

  if (bare) {
    // Winter bare silhouette with delicate frost-crusted twigs
    b.color(RAMPS.bark[1]);
    b.line(cx - 7 + sway, baseY - 22, cx - 13 + sway, baseY - 28);
    b.line(cx - 5 + sway, baseY - 20, cx - 9 + sway, baseY - 20);
    b.line(cx + 8 + sway, baseY - 23, cx + 13 + sway, baseY - 29);
    b.line(cx + 5 + sway, baseY - 21, cx + 10 + sway, baseY - 21);
    b.line(cx + lean * 2 + sway, baseY - 28, cx + lean * 5 + sway, baseY - 35);
    b.color(RAMPS.snow[2]);
    b.line(cx - 12 + sway, baseY - 28, cx - 4 + sway, baseY - 21);
    b.line(cx + 4 + sway, baseY - 21, cx + 12 + sway, baseY - 29);
    b.line(cx + lean * 1 + sway, baseY - 29, cx + lean * 4 + sway, baseY - 35);
    // Small hanging frost clumps
    b.color(RAMPS.snow[1]);
    b.rect(cx - 10 + sway, baseY - 25, 3, 2);
    b.rect(cx + 7 + sway, baseY - 26, 3, 2);
    b.cleanOrphans();
    return b.toCanvas(cx, baseY);
  }

  // 5-6 overlapping leaf clumps shaded individually from top-left
  const s = variant * 19;
  const layer = new PixelBuf(48, 56);
  layer.clump(cx + 6 + sway, baseY - 22, 9.5, 6.5, ramp, s + 2);
  layer.clump(cx - 7 + sway, baseY - 21, 9.5, 6.5, ramp, s + 4);
  layer.clump(cx + lean + sway * 1.3, baseY - 28, 10.5, 7.2, ramp, s + 6);
  layer.clump(cx - 4 + sway * 1.3, baseY - 33, 7.8, 5.5, ramp, s + 8);
  layer.clump(cx + 5 + sway * 1.3, baseY - 31, 6.8, 5, ramp, s + 12);
  if (variant === 2) {
    layer.clump(cx - 1 + sway * 1.5, baseY - 37, 6.5, 4.5, ramp, s + 10);
  }
  // Subtle sunlit highlight blossom clusters
  layer.color(ramp[ramp.length - 1]);
  layer.px(cx - 5 + sway, baseY - 35);
  layer.px(cx - 4 + sway, baseY - 35);
  layer.px(cx - 9 + sway, baseY - 23);
  if (snowy) applySnowCap(layer, 0.78);
  layer.cleanOrphans();
  layer.selOut(snowy ? RAMPS.snow[0] : ramp[0], ramp[1]);

  compositeOver(b, layer);
  return b.toCanvas(cx, baseY);
}

function drawPine(snowy: boolean, variant: number, frame: number): SpriteCanvas {
  const b = new PixelBuf(46, 68);
  const cx = 23;
  const baseY = 60;
  const sway = [0, 1, 0, -1][frame % 4];

  if (variant === 0) {
    // Tall slender Japanese cedar (Sugi) spire from reference forest backdrop
    b.ditherEllipse(cx + 4, baseY + 1, 9, 4, '#162436', 100);
    if (snowy) b.ditherEllipse(cx, baseY + 1, 8, 3.5, RAMPS.snow[1], 110);

    b.color(RAMPS.bark[0]);
    b.rect(cx - 2, baseY - 12, 4, 12);
    b.color(RAMPS.bark[2]);
    b.rect(cx - 1, baseY - 12, 1, 12);

    const leaf = new PixelBuf(46, 68);
    const tiers = 9;
    for (let i = 0; i < tiers; i++) {
      const ty = baseY - 9 - i * 5;
      const hw = Math.max(2, Math.round(11 - i * 1.05));
      const ox = i >= 6 ? sway : 0;
      for (let dy = 0; dy < 7; dy++) {
        const span = Math.max(1, Math.floor((hw * (dy + 1)) / 6));
        for (let dx = -span; dx <= span; dx++) {
          if (Math.abs(dx) === span && dy % 2 === 0 && hash(dx + i * 5, dy) < 0.35) continue;
          const left = dx < -1;
          const right = dx > 1;
          const col =
            snowy && dy <= 1
              ? left ? RAMPS.snow[2] : RAMPS.snow[1]
              : left
              ? dy <= 2 ? RAMPS.pine[4] : RAMPS.pine[3]
              : right
              ? dy >= 4 ? RAMPS.pine[0] : RAMPS.pine[1]
              : RAMPS.pine[2];
          leaf.color(col);
          leaf.px(cx + dx + ox, ty - 6 + dy);
        }
      }
    }
    leaf.cleanOrphans();
    leaf.selOut(RAMPS.pine[0], snowy ? RAMPS.snow[0] : RAMPS.pine[1]);
    compositeOver(b, leaf);
    return b.toCanvas(cx, baseY);
  }

  // Sculpted Japanese black pine (Matsu) with winding reddish trunk & flat cloud needle pads
  b.ditherEllipse(cx + 4, baseY + 1, 12, 5, '#162436', 100);
  if (snowy) b.ditherEllipse(cx, baseY + 1, 10, 4, RAMPS.snow[1], 110);

  // Gnarled curving reddish-brown trunk & limbs
  b.color(RAMPS.bark[0]);
  b.line(cx - 3, baseY, cx - 1, baseY - 12);
  b.line(cx - 1, baseY - 12, cx + 2, baseY - 24);
  b.color(RAMPS.bark[1]);
  b.rect(cx - 2, baseY - 10, 3, 10);
  b.line(cx, baseY - 11, cx + 2, baseY - 24);
  b.line(cx, baseY - 18, cx - 10 + sway, baseY - 24);
  b.line(cx + 1, baseY - 22, cx + 10 + sway, baseY - 28);
  b.line(cx + 2, baseY - 24, cx + 1 + sway, baseY - 36);
  b.color(RAMPS.bark[2]);
  b.line(cx - 2, baseY - 10, cx - 2, baseY - 2);
  b.line(cx - 1, baseY - 18, cx - 9 + sway, baseY - 24);

  const leaf = new PixelBuf(46, 68);
  leaf.clump(cx - 11 + sway, baseY - 26, 8.5, 4.0, RAMPS.pine, 11);
  leaf.clump(cx + 11 + sway, baseY - 30, 8.5, 4.0, RAMPS.pine, 23);
  leaf.clump(cx - 2 + sway, baseY - 35, 9.5, 4.3, RAMPS.pine, 37);
  leaf.clump(cx + 4 + sway, baseY - 40, 7.5, 3.6, RAMPS.pine, 49);
  if (snowy) applySnowCap(leaf, 0.72);
  leaf.cleanOrphans();
  leaf.selOut(RAMPS.pine[0], snowy ? RAMPS.snow[0] : RAMPS.pine[1]);
  compositeOver(b, leaf);
  return b.toCanvas(cx, baseY);
}

function drawBamboo(variant: number, frame: number, snowy = false): SpriteCanvas {
  const b = new PixelBuf(36, 52);
  const cx = 18;
  const baseY = 46;
  const sway = [0, 1, 1, 0][frame % 4];
  b.ditherEllipse(cx + 2, baseY + 1, 9, 3.5, '#1A1C2C', 85);

  const stalks = variant === 0 ? [-6, -1, 5] : [-7, -2, 3, 7];
  const leafLayer = new PixelBuf(36, 52);
  stalks.forEach((sx, idx) => {
    const h = 25 + ((idx * 9) % 12);
    const x = cx + sx;
    for (let y = 0; y < h; y++) {
      const off = y > h * 0.55 ? sway : 0;
      const isNode = y % 6 === 0 && y > 0;
      b.color(isNode ? RAMPS.pine[0] : RAMPS.grass[2]);
      b.px(x + off, baseY - y);
      b.color(isNode ? RAMPS.grass[4] : RAMPS.grass[3]);
      b.px(x + off - 1, baseY - y);
    }
    // Small sprout beside base
    if (idx === 0) {
      b.color(RAMPS.grass[1]);
      b.rect(x - 3, baseY - 4, 2, 4);
      b.color(RAMPS.grass[3]);
      b.px(x - 3, baseY - 5);
    }
    // Layered feathery leaf clusters
    leafLayer.clump(x + sway + (idx % 2 === 0 ? -3 : 3), baseY - h, 4.6, 2.5, RAMPS.grass, idx * 9 + 1);
    leafLayer.clump(x + (idx % 2 === 0 ? 3 : -2), baseY - Math.round(h * 0.72), 3.6, 2, RAMPS.pine, idx * 13 + 3);
  });
  if (snowy) applySnowCap(leafLayer, 0.7);
  leafLayer.cleanOrphans();
  leafLayer.selOut(RAMPS.pine[0], RAMPS.grass[1]);
  compositeOver(b, leafLayer);
  return b.toCanvas(cx, baseY);
}

function drawIsoBox(
  b: PixelBuf,
  cx: number,
  cy: number,
  hw: number,
  hd: number,
  h: number,
  top: string,
  left: string,
  right: string
) {
  // Left face
  for (let x = -hw; x <= 0; x++) {
    const yBot = cy + Math.floor(((x + hw) * hd) / hw);
    for (let y = yBot - h; y <= yBot; y++) {
      b.color(left);
      b.px(cx + x, y);
    }
  }
  // Right face
  for (let x = 0; x <= hw; x++) {
    const yBot = cy + hd - Math.floor((x * hd) / hw);
    for (let y = yBot - h; y <= yBot; y++) {
      b.color(right);
      b.px(cx + x, y);
    }
  }
  // Top diamond
  for (let x = -hw; x <= hw; x++) {
    const maxY = hd - Math.floor((Math.abs(x) * hd) / hw);
    for (let y = -maxY; y <= maxY; y++) {
      b.color(top);
      b.px(cx + x, cy - h + y);
    }
  }
}

/**
 * Reference-matched 2:1 isometric Japanese gabled architecture:
 * - shrine: vermilion pillars, veranda railings, raised stone plinth, indigo tiled roof, gold chigi & katsuogi
 * - house: farmhouse/tea house with indigo gabled tile roof, dark lower siding, white plaster, shoji porch
 * - kura: tall 2-story white storehouse with indigo gabled roof & crisp namako-kabe diamond base
 * - watermill: golden thatched gabled roof (kayabuki), dark timber walls & side paddle wheel in stream
 */
function drawBuilding(
  kind: 'shrine' | 'house' | 'kura' | 'watermill',
  snowy: boolean,
  lightsOn: boolean,
  variant: number,
  frame: number
): SpriteCanvas {
  const b = new PixelBuf(82, 86);
  const cx = 41;
  const baseY = 71;
  const isThatch = kind === 'watermill';
  const roofRamp = snowy ? RAMPS.snow : isThatch ? RAMPS.thatch : RAMPS.roof;
  const roofLit = roofRamp[roofRamp.length - 1];
  const roofMid = roofRamp[Math.min(2, roofRamp.length - 1)];
  const roofShade = roofRamp[1];
  const roofDark = roofRamp[0];

  // Footprint dimensions tuned per building silhouette
  const hw = kind === 'kura' ? 18 : 22;
  const hd = kind === 'kura' ? 9 : 11;
  const wallH = kind === 'kura' ? 23 : kind === 'shrine' ? 18 : 16;

  // Cool indigo drop shadow toward bottom-right
  b.ditherEllipse(cx + 8, baseY - 2, hw + 5, hd + 2, '#162238', 105);

  // Cut-stone masonry plinth with mortar joints
  drawIsoBox(b, cx, baseY, hw + 3, hd + 2, 5, RAMPS.stone[3], RAMPS.stone[2], RAMPS.stone[1]);
  b.color(RAMPS.stone[0]);
  for (let mx = -hw; mx < 0; mx += 6) {
    const sy = baseY + Math.floor(((mx + hw + 3) * (hd + 2)) / (hw + 3));
    b.rect(cx + mx, sy - 4, 1, 4);
  }
  for (let mx = 4; mx < hw + 1; mx += 6) {
    const sy = baseY + hd + 2 - Math.floor((mx * (hd + 2)) / (hw + 3));
    b.rect(cx + mx, sy - 4, 1, 4);
  }
  // Front entry stone steps (bottom-left facade)
  if (kind === 'shrine' || kind === 'house') {
    drawIsoBox(b, cx - 10, baseY + 7, 5, 2, 2, RAMPS.stone[3], RAMPS.stone[2], RAMPS.stone[1]);
  }

  // Main walls
  const wallL =
    kind === 'shrine'
      ? RAMPS.lacquer[2]
      : kind === 'watermill'
      ? RAMPS.wood[2]
      : RAMPS.plaster[2];
  const wallR =
    kind === 'shrine'
      ? RAMPS.lacquer[1]
      : kind === 'watermill'
      ? RAMPS.wood[1]
      : RAMPS.plaster[1];
  drawIsoBox(b, cx, baseY - 5, hw, hd, wallH, RAMPS.plaster[2], wallL, wallR);

  // Kura crisp namako-kabe diamond wainscoting
  if (kind === 'kura') {
    for (let x = -hw + 1; x < 0; x++) {
      const yBot = baseY - 5 + Math.floor(((x + hw) * hd) / hw);
      for (let h = 0; h < 8; h++) {
        b.color((x + h) % 4 === 0 || (x - h) % 4 === 0 ? RAMPS.plaster[2] : RAMPS.roof[0]);
        b.px(cx + x, yBot - h);
      }
    }
    for (let x = 0; x < hw; x++) {
      const yBot = baseY - 5 + hd - Math.floor((x * hd) / hw);
      for (let h = 0; h < 8; h++) {
        b.color((x + h) % 4 === 0 || (x - h) % 4 === 0 ? RAMPS.plaster[1] : RAMPS.roof[0]);
        b.px(cx + x, yBot - h);
      }
    }
  }

  // Farmhouse dark vertical wood lower siding
  if (kind === 'house' || kind === 'watermill') {
    b.color(RAMPS.wood[1]);
    for (let x = -hw + 1; x < 0; x += 2) {
      const yBot = baseY - 5 + Math.floor(((x + hw) * hd) / hw);
      b.rect(cx + x, yBot - 6, 1, 6);
    }
    b.color(RAMPS.wood[0]);
    for (let x = 1; x < hw; x += 2) {
      const yBot = baseY - 5 + hd - Math.floor((x * hd) / hw);
      b.rect(cx + x, yBot - 6, 1, 6);
    }
  }

  // Vertical corner & bay timber pillars (vermilion on shrine)
  b.color(kind === 'shrine' ? RAMPS.lacquer[0] : RAMPS.wood[1]);
  for (const bx of [-hw, -Math.round(hw / 2), 0, Math.round(hw / 2), hw - 1]) {
    const yBot =
      bx <= 0
        ? baseY - 5 + Math.floor(((bx + hw) * hd) / hw)
        : baseY - 5 + hd - Math.floor((bx * hd) / hw);
    b.rect(cx + bx, yBot - wallH, 1, wallH + 1);
  }

  // Warm shoji lattice doors & glowing windows
  const winCol = lightsOn ? RAMPS.paper[2] : kind === 'shrine' ? RAMPS.paper[0] : RAMPS.wood[0];
  const winGlow = lightsOn ? RAMPS.paper[1] : RAMPS.wood[1];
  for (let dx = 0; dx < 9; dx++) {
    const drop = Math.floor(dx / 2);
    b.color(dx === 0 || dx === 8 || dx === 4 ? RAMPS.wood[0] : winGlow);
    b.rect(cx - 14 + dx, baseY - 13 + drop, 1, 10);
    if (dx !== 0 && dx !== 8 && dx !== 4) {
      b.color(winCol);
      b.rect(cx - 14 + dx, baseY - 12 + drop, 1, 8);
      if (kind === 'shrine') {
        b.color(RAMPS.lacquer[1]);
        b.px(cx - 14 + dx, baseY - 9 + drop);
        b.px(cx - 14 + dx, baseY - 6 + drop);
      }
    }
  }
  // Right-face lattice window (skip low on watermill so axle stays clear)
  if (kind === 'kura' || variant === 0) {
    const wyOff = kind === 'kura' ? 14 : 9;
    for (let dx = 0; dx < 7; dx++) {
      const rise = Math.floor(dx / 2);
      b.color(dx === 0 || dx === 6 ? RAMPS.wood[1] : winGlow);
      b.rect(cx + 5 + dx, baseY - wyOff - rise, 1, 5);
      if (dx >= 1 && dx <= 5) {
        b.color(dx === 3 ? RAMPS.wood[1] : winCol);
        b.rect(cx + 5 + dx, baseY - wyOff + 1 - rise, 1, 3);
      }
    }
  }

  // Shrine vermilion veranda railing + offering box + golden bell rope
  if (kind === 'shrine') {
    b.color(RAMPS.lacquer[2]);
    for (let x = -hw; x <= 0; x++) {
      const ry = baseY - 4 + Math.floor(((x + hw) * hd) / hw);
      b.px(cx + x, ry - 4);
      if (x % 4 === 0) b.rect(cx + x, ry - 4, 1, 4);
    }
    b.color(RAMPS.wood[2]);
    b.rect(cx - 13, baseY - 3, 6, 3);
    b.color(RAMPS.paper[1]);
    b.px(cx - 10, baseY - 14);
    b.color(RAMPS.plaster[2]);
    b.line(cx - 10, baseY - 13, cx - 10, baseY - 6);
  }

  // --- TRUE 2:1 ISOMETRIC GABLED ROOF (exact vertex alignment with walls!) ---
  // Ridge axis u runs along (-1,-0.5) -> (+1,+0.5) matching L->F and B->R wall plates.
  // Span axis v runs along (+1,-0.5) -> (-1,+0.5) matching B->L and R->F wall plates.
  const eaveBaseY = baseY - 5 - wallH;
  const halfU = hw / 2; // 11 (house/shrine/watermill) or 9 (kura)
  const halfV = hw / 2;
  const ohU = 3; // gable overhang past front/back walls
  const ohV = 3; // eave overhang past left/right walls
  const roofH = kind === 'kura' ? 14 : isThatch ? 15 : 13;
  const roofLayer = new PixelBuf(82, 86);

  const roofPt = (du: number, dv: number): [number, number] => {
    const absV = Math.abs(dv);
    const t = absV / halfV; // 0 at ridge, 1 at wall plate, >1 at eave overhang
    // Gentle concave sori curve matching traditional Japanese roofs
    const z = isThatch
      ? roofH * (1 - t * 0.96)
      : roofH * (1 - t + 0.14 * t * (1 - t));
    return [
      Math.round(cx + du - dv),
      Math.round(eaveBaseY + (du + dv) * 0.5 - z),
    ];
  };

  // Back-right slope (dv < 0) drawn first so ridge overlaps it cleanly
  for (let du = -(halfU + ohU); du <= halfU + ohU; du += 0.5) {
    const rib = !isThatch && !snowy && ((Math.round(du + 40)) % 3 === 0);
    for (let dv = -(halfV + ohV); dv <= 0; dv += 0.5) {
      const [px, py] = roofPt(du, dv);
      const isEave = dv <= -(halfV + ohV - 0.8);
      const col = snowy
        ? isEave ? RAMPS.snow[0] : RAMPS.snow[1]
        : isThatch
        ? Math.floor(-dv) % 4 === 3 ? RAMPS.thatch[0] : RAMPS.thatch[1]
        : isEave ? roofDark : rib ? roofDark : roofShade;
      roofLayer.color(col);
      roofLayer.px(px, py);
    }
  }

  // Front-right triangular gable wall (at du = +halfU, facing viewer's right)
  for (let dv = -halfV; dv <= halfV; dv += 0.5) {
    const [gx, gyTop] = roofPt(halfU, dv);
    const gxBase = Math.round(cx + halfU - dv);
    const gyBase = Math.round(eaveBaseY + (halfU + dv) * 0.5);
    const gableCol =
      kind === 'shrine'
        ? RAMPS.lacquer[1]
        : kind === 'watermill'
        ? RAMPS.wood[1]
        : RAMPS.plaster[1];
    roofLayer.color(gableCol);
    for (let y = gyTop; y <= gyBase; y++) {
      roofLayer.px(gx, y);
    }
    // Small triangular gable vent / ornament
    if (Math.abs(dv) < 2 && kind === 'kura') {
      roofLayer.color(RAMPS.roof[0]);
      roofLayer.px(gxBase, gyBase - 4);
      roofLayer.px(gxBase, gyBase - 5);
    }
  }

  // Broad front-left slope (dv >= 0, facing viewer's bottom-left sun side)
  for (let du = -(halfU + ohU); du <= halfU + ohU; du += 0.5) {
    const rib = (Math.round(du + 40)) % 3 === 0;
    const isGableEdge = du >= halfU + ohU - 0.8 || du <= -(halfU + ohU - 0.8);
    for (let dv = 0; dv <= halfV + ohV; dv += 0.5) {
      const [px, py] = roofPt(du, dv);
      const isEave = dv >= halfV + ohV - 0.8;
      let col: string;
      if (snowy) {
        col = isEave ? RAMPS.snow[0] : dv < halfV * 0.45 ? RAMPS.snow[2] : RAMPS.snow[1];
      } else if (isThatch) {
        col = isEave
          ? RAMPS.thatch[0]
          : isGableEdge
          ? RAMPS.thatch[1]
          : Math.floor(dv) % 4 === 3
          ? RAMPS.thatch[1]
          : rib
          ? RAMPS.thatch[2]
          : dv < 5
          ? RAMPS.thatch[4]
          : RAMPS.thatch[3];
      } else {
        col = isEave
          ? roofDark
          : isGableEdge
          ? kind === 'shrine' ? RAMPS.lacquer[2] : RAMPS.roof[3]
          : rib
          ? roofShade
          : dv < 3.5
          ? roofLit
          : roofMid;
      }
      roofLayer.color(col);
      roofLayer.px(px, py);
    }
  }

  // Crisp angled bargeboard trim along the front-right gable edge (signature reference detail!)
  const trimCol = snowy
    ? RAMPS.snow[2]
    : kind === 'shrine'
    ? RAMPS.lacquer[2]
    : isThatch
    ? RAMPS.thatch[0]
    : RAMPS.roof[3];
  for (let dv = -(halfV + ohV); dv <= halfV + ohV; dv += 0.5) {
    const [bx, by] = roofPt(halfU + ohU, dv);
    roofLayer.color(trimCol);
    roofLayer.px(bx, by);
    roofLayer.color(roofDark);
    roofLayer.px(bx, by + 1);
  }

  // Heavy ridge beam capping the roof peak (dv = 0)
  for (let du = -(halfU + ohU); du <= halfU + ohU; du += 0.5) {
    const [rx, ry] = roofPt(du, 0);
    roofLayer.color(
      snowy
        ? RAMPS.snow[2]
        : kind === 'shrine'
        ? RAMPS.lacquer[2]
        : isThatch
        ? RAMPS.thatch[1]
        : RAMPS.roof[0]
    );
    roofLayer.rect(rx, ry - 2, 1, 3);
    roofLayer.color(
      snowy
        ? RAMPS.snow[2]
        : kind === 'shrine'
        ? RAMPS.paper[1]
        : isThatch
        ? RAMPS.thatch[4]
        : RAMPS.roof[3]
    );
    roofLayer.px(rx, ry - 2);
  }

  // White plaster ridge end-caps (onigawara) on tiled roofs
  if (!snowy && !isThatch && kind !== 'shrine') {
    for (const endU of [-(halfU + ohU), halfU + ohU]) {
      const [ox, oy] = roofPt(endU, 0);
      roofLayer.color(RAMPS.plaster[2]);
      roofLayer.rect(ox - 1, oy - 3, 2, 2);
    }
  }

  // Eave snow icicles when snowy
  if (snowy) {
    roofLayer.color(RAMPS.water[4]);
    for (let du = -halfU; du <= halfU; du += 5) {
      const [ix, iy] = roofPt(du, halfV + ohV);
      roofLayer.rect(ix, iy + 1, 1, du % 2 === 0 ? 2 : 1);
    }
  }

  roofLayer.cleanOrphans();
  roofLayer.selOut(roofDark, roofLit);

  // Dark eave shadow cast onto upper facade
  b.color('#162238', 110);
  for (let x = -hw; x <= 0; x++) {
    const yOff = Math.floor(((x + hw) * hd) / hw);
    b.px(cx + x, eaveBaseY + yOff + 1);
    b.px(cx + x, eaveBaseY + yOff + 2);
  }
  compositeOver(b, roofLayer);

  // Iconic Shrine crossed golden/vermilion Chigi X-finials & horizontal Katsuogi logs
  if (kind === 'shrine') {
    for (const rEnd of [-(halfU + ohU - 2), halfU + ohU - 2]) {
      const [fx, fy] = roofPt(rEnd, 0);
      b.color(RAMPS.lacquer[2]);
      b.line(fx - 3, fy - 7, fx + 3, fy + 1);
      b.line(fx + 3, fy - 7, fx - 3, fy + 1);
      b.color(RAMPS.paper[1]);
      b.px(fx - 3, fy - 7);
      b.px(fx + 3, fy - 7);
    }
    for (const ku of [-6, 0, 6]) {
      const [kx, ky] = roofPt(ku, 0);
      b.color(RAMPS.paper[1]);
      b.rect(kx - 1, ky - 4, 4, 2);
    }
  }

  // Hanging vermilion lanterns flanking shrine/farmhouse front eaves
  if (kind === 'shrine' || kind === 'house') {
    for (const lu of [-6, 4]) {
      const [lx, ly] = roofPt(lu, halfV + 1.5);
      b.color(lightsOn ? RAMPS.paper[2] : RAMPS.lacquer[2]);
      b.rect(lx - 1, ly + 1, 3, 4);
      b.color(RAMPS.wood[0]);
      b.px(lx, ly);
      b.px(lx, ly + 5);
    }
  }

  // Turning 8-frame watermill wheel dipped directly into the adjacent stream ([tx+1, ty])!
  if (kind === 'watermill') {
    const wx = cx + 19;
    const wy = baseY - 2;
    const r = 9;
    // Wooden horizontal axle connecting right wall -> wheel hub
    b.color(RAMPS.wood[0]);
    b.rect(cx + 12, wy - 1, 7, 3);
    b.color(RAMPS.wood[2]);
    b.rect(cx + 12, wy - 1, 7, 1);

    const rx = 5;
    const ry = r;
    const rot = (frame / 8) * Math.PI * 2;
    b.color(RAMPS.wood[1]);
    for (let k = 0; k < 6; k++) {
      const ang = rot + (k * Math.PI * 2) / 6;
      b.line(wx, wy, wx + Math.round(Math.cos(ang) * rx), wy + Math.round(Math.sin(ang) * ry));
    }
    b.color(RAMPS.wood[0]);
    for (let a = 0; a < 28; a++) {
      const ang = (a / 28) * Math.PI * 2;
      b.px(wx + Math.round(Math.cos(ang) * rx), wy + Math.round(Math.sin(ang) * ry));
      b.px(wx + Math.round(Math.cos(ang) * (rx - 1)), wy + Math.round(Math.sin(ang) * (ry - 1)));
    }
    for (let k = 0; k < 6; k++) {
      const ang = rot + (k * Math.PI * 2) / 6;
      const px = wx + Math.round(Math.cos(ang) * rx);
      const py = wy + Math.round(Math.sin(ang) * ry);
      b.color(RAMPS.wood[3]);
      b.rect(px - 1, py, 2, 1);
      if (Math.sin(ang) > -0.25 && Math.cos(ang) > -0.2) {
        b.color(RAMPS.water[4]);
        b.px(px + 1, py + 1);
      }
    }
    b.color(RAMPS.wood[3]);
    b.rect(wx - 1, wy - 1, 3, 3);
    // Turbulent 2:1 isometric whitewater splash aligned with the flowing stream
    const splash = frame % 2;
    b.color(RAMPS.water[2]);
    b.line(wx - 5, wy + ry + 1, wx + 4, wy + ry - 3);
    b.line(wx - 4, wy + ry + 2, wx + 5, wy + ry - 2);
    b.color(RAMPS.water[4]);
    b.line(wx - 3 + splash, wy + ry + 1, wx + 3 + splash, wy + ry - 2);
    b.px(wx + 4, wy + ry - 3 + splash);
    b.px(wx - 4, wy + ry + splash);
  }

  return b.toCanvas(cx, baseY);
}

function drawTorii(snowy = false): SpriteCanvas {
  const b = new PixelBuf(56, 56);
  const cx = 28;
  const baseY = 50;
  b.ditherEllipse(cx + 3, baseY + 1, 17, 6, '#1A1C2C', 94);

  // Sculpted stone bases
  b.color(RAMPS.stone[0]);
  b.rect(cx - 14, baseY - 6, 7, 6);
  b.rect(cx + 7, baseY - 6, 7, 6);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 13, baseY - 6, 4, 5);
  b.rect(cx + 8, baseY - 6, 4, 5);
  // Vermilion pillars with highlight & shadow sides
  for (const px of [cx - 12, cx + 8]) {
    b.color(RAMPS.lacquer[2]);
    b.rect(px, baseY - 35, 4, 30);
    b.color(RAMPS.lacquer[1]);
    b.rect(px + 2, baseY - 35, 1, 30);
    b.color(RAMPS.lacquer[0]);
    b.rect(px + 3, baseY - 35, 1, 30);
  }
  // Lower beam (nuki) with wooden wedges
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 18, baseY - 28, 36, 3);
  b.color(RAMPS.lacquer[0]);
  b.rect(cx - 18, baseY - 25, 36, 1);
  b.color(RAMPS.wood[0]);
  b.rect(cx - 13, baseY - 29, 6, 1);
  b.rect(cx + 7, baseY - 29, 6, 1);
  // Twisted shimenawa straw rope + zig-zag white shide streamers
  b.color(RAMPS.paper[0]);
  b.line(cx - 8, baseY - 25, cx, baseY - 23);
  b.line(cx, baseY - 23, cx + 8, baseY - 25);
  b.color(RAMPS.plaster[2]);
  for (const sx of [-6, -2, 2, 6]) {
    b.px(cx + sx, baseY - 23);
    b.px(cx + sx + (sx < 0 ? -1 : 1), baseY - 22);
    b.px(cx + sx, baseY - 21);
  }
  // Double-layered curved lintel (kasagi + shimaki)
  b.color(snowy ? RAMPS.snow[2] : RAMPS.roof[0]);
  b.rect(cx - 22, baseY - 39, 44, 3);
  b.px(cx - 23, baseY - 40);
  b.px(cx + 22, baseY - 40);
  b.px(cx - 24, baseY - 41);
  b.px(cx + 23, baseY - 41);
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 20, baseY - 36, 40, 3);
  // Gold-framed gakuzuka center plaque
  b.color(RAMPS.paper[1]);
  b.rect(cx - 4, baseY - 34, 8, 8);
  b.color(RAMPS.wood[0]);
  b.rect(cx - 3, baseY - 33, 6, 6);
  b.color(RAMPS.paper[1]);
  b.px(cx, baseY - 32);
  b.rect(cx - 1, baseY - 30, 3, 1);
  b.px(cx, baseY - 29);
  return b.toCanvas(cx, baseY);
}

function drawRock(variant: number, snowy = false): SpriteCanvas {
  const b = new PixelBuf(30, 24);
  const cx = 15;
  const baseY = 19;
  b.ditherEllipse(cx + 2, baseY + 1, 8, 3.5, '#1A1C2C', 92);
  const layer = new PixelBuf(30, 24);
  layer.clump(cx, baseY - 4, 6.5 + (variant % 2), 4.8, RAMPS.stone, variant * 13);
  layer.clump(cx - 5, baseY - 2, 3.2, 2.5, RAMPS.stone, variant * 13 + 7);
  if (variant === 2) layer.clump(cx + 5, baseY - 3, 4.2, 3.2, RAMPS.stone, 31);
  if (snowy) {
    applySnowCap(layer, 0.78);
  } else {
    // Moss cap on top-left shoulder
    layer.color(RAMPS.grass[2]);
    layer.px(cx - 3, baseY - 7);
    layer.px(cx - 2, baseY - 7);
    layer.px(cx - 4, baseY - 6);
  }
  layer.cleanOrphans();
  layer.selOut(RAMPS.stone[0], RAMPS.stone[1]);
  compositeOver(b, layer);
  // Neighboring tiny pebbles
  b.color(RAMPS.stone[2]);
  b.px(cx + 8, baseY + 1);
  b.px(cx - 8, baseY);
  return b.toCanvas(cx, baseY);
}

function drawBush(season: Season, variant: number, snowy = false): SpriteCanvas {
  const b = new PixelBuf(28, 24);
  const cx = 14;
  const baseY = 19;
  b.ditherEllipse(cx + 2, baseY + 1, 7.5, 3, '#1A1C2C', 82);
  const ramp =
    season === 'autumn'
      ? RAMPS.maple
      : season === 'winter'
      ? RAMPS.pine
      : RAMPS.pine;
  const layer = new PixelBuf(28, 24);
  layer.clump(cx - 2, baseY - 4, 6, 4.2, ramp, variant * 7);
  layer.clump(cx + 3, baseY - 3, 4.8, 3.6, ramp, variant * 7 + 3);
  if (snowy) {
    applySnowCap(layer, 0.85);
  } else if (season === 'spring' && variant === 1) {
    for (const [bx, by] of [[-4, -6], [-1, -5], [2, -4], [4, -5], [-3, -3]]) {
      layer.color(RAMPS.sakura[3]);
      layer.px(cx + bx, baseY + by);
    }
  } else if (season === 'summer') {
    layer.color(RAMPS.lacquer[2]);
    layer.px(cx - 2, baseY - 5);
    layer.px(cx + 3, baseY - 4);
  }
  layer.cleanOrphans();
  layer.selOut(ramp[0], snowy ? RAMPS.snow[0] : ramp[1]);
  compositeOver(b, layer);
  return b.toCanvas(cx, baseY);
}

function drawFlowers(variant: number, snowy = false): SpriteCanvas {
  const b = new PixelBuf(26, 18);
  const cx = 13;
  const baseY = 14;
  const c1 = snowy ? RAMPS.snow[2] : variant === 0 ? RAMPS.sakura[3] : RAMPS.paper[1];
  const c2 = snowy ? RAMPS.snow[1] : variant === 0 ? RAMPS.sakura[4] : RAMPS.lacquer[2];
  for (const [fx, fy] of [
    [-5, -2], [-2, -5], [1, -3], [5, -1], [-1, 0], [3, -5], [-4, 1],
  ]) {
    b.color(RAMPS.grass[1]);
    b.px(cx + fx - 1, baseY + fy + 1);
    b.color(RAMPS.grass[2]);
    b.px(cx + fx, baseY + fy + 1);
    b.color(Math.abs(fx) % 2 === 0 ? c1 : c2);
    b.px(cx + fx, baseY + fy);
    if (!snowy && fx % 3 === 0) {
      b.color(RAMPS.paper[2]);
      b.px(cx + fx, baseY + fy - 1);
    }
  }
  return b.toCanvas(cx, baseY);
}

function drawStoneLantern(lightsOn: boolean, snowy = false): SpriteCanvas {
  // Taller sculptural courtyard toro matching the reference shrine plaza
  const b = new PixelBuf(26, 36);
  const cx = 13;
  const baseY = 31;
  b.ditherEllipse(cx + 3, baseY + 1, 6, 3, '#162238', 100);
  // Wide stepped base
  b.color(RAMPS.stone[0]);
  b.rect(cx - 5, baseY - 3, 10, 3);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 4, baseY - 3, 7, 2);
  // Tall slender shaft
  b.color(RAMPS.stone[1]);
  b.rect(cx - 2, baseY - 15, 4, 12);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 2, baseY - 15, 2, 12);
  // Platform tray (chudai)
  b.color(RAMPS.stone[0]);
  b.rect(cx - 5, baseY - 16, 10, 2);
  b.color(RAMPS.stone[3]);
  b.rect(cx - 5, baseY - 17, 10, 1);
  // Carved fire-box (hibukuro)
  b.color(RAMPS.stone[0]);
  b.rect(cx - 3, baseY - 22, 6, 5);
  b.color(lightsOn ? RAMPS.paper[2] : RAMPS.paper[0]);
  b.rect(cx - 2, baseY - 21, 4, 3);
  // Broad flaring pagoda roof cap (kasa) + lotus finial
  b.color(snowy ? RAMPS.snow[2] : RAMPS.stone[2]);
  b.rect(cx - 6, baseY - 24, 12, 2);
  b.rect(cx - 4, baseY - 26, 8, 2);
  b.color(snowy ? RAMPS.snow[2] : RAMPS.stone[3]);
  b.rect(cx - 5, baseY - 24, 8, 1);
  b.rect(cx - 1, baseY - 28, 2, 2);
  if (!snowy) {
    b.color(RAMPS.grass[2]);
    b.px(cx - 5, baseY - 24);
  }
  return b.toCanvas(cx, baseY);
}

function drawPaperLantern(lightsOn: boolean): SpriteCanvas {
  const b = new PixelBuf(22, 30);
  const cx = 11;
  const baseY = 26;
  b.ditherEllipse(cx + 1, baseY + 1, 4, 2, '#1A1C2C', 80);
  b.color(RAMPS.stone[1]);
  b.rect(cx - 2, baseY - 2, 4, 2);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 1, baseY - 20, 2, 18);
  b.rect(cx - 1, baseY - 20, 7, 1);
  // Ribbed lantern body + tassel
  b.color(lightsOn ? RAMPS.paper[2] : RAMPS.lacquer[2]);
  b.rect(cx + 3, baseY - 16, 5, 7);
  b.color(lightsOn ? RAMPS.paper[0] : RAMPS.lacquer[0]);
  b.line(cx + 3, baseY - 14, cx + 7, baseY - 14);
  b.line(cx + 3, baseY - 12, cx + 7, baseY - 12);
  b.color(RAMPS.wood[0]);
  b.rect(cx + 4, baseY - 17, 3, 1);
  b.rect(cx + 4, baseY - 9, 3, 1);
  b.color(RAMPS.lacquer[1]);
  b.rect(cx + 5, baseY - 8, 1, 2);
  return b.toCanvas(cx, baseY);
}

function drawBench(snowy = false): SpriteCanvas {
  const b = new PixelBuf(30, 24);
  const cx = 15;
  const baseY = 18;
  b.ditherEllipse(cx + 1, baseY + 1, 10, 3, '#1A1C2C', 86);
  // Legs + crossbar
  b.color(RAMPS.wood[0]);
  b.rect(cx - 8, baseY - 5, 2, 5);
  b.rect(cx + 6, baseY - 5, 2, 5);
  b.rect(cx - 7, baseY - 3, 14, 1);
  // Slatted seat
  b.color(snowy ? RAMPS.snow[2] : RAMPS.wood[2]);
  b.rect(cx - 10, baseY - 7, 20, 3);
  b.color(snowy ? RAMPS.snow[1] : RAMPS.wood[3]);
  b.rect(cx - 10, baseY - 7, 20, 1);
  // Red tea cloth cushion + tiny cup
  if (!snowy) {
    b.color(RAMPS.lacquer[2]);
    b.rect(cx - 7, baseY - 8, 8, 2);
    b.color(RAMPS.plaster[2]);
    b.rect(cx + 4, baseY - 9, 2, 2);
  }
  return b.toCanvas(cx, baseY);
}

function drawWell(snowy = false): SpriteCanvas {
  const b = new PixelBuf(30, 32);
  const cx = 15;
  const baseY = 27;
  b.ditherEllipse(cx + 2, baseY + 1, 10, 4, '#1A1C2C', 92);
  drawIsoBox(b, cx, baseY, 9, 4, 8, RAMPS.water[0], RAMPS.stone[2], RAMPS.stone[1]);
  b.color(RAMPS.water[3]);
  b.px(cx - 2, baseY - 9);
  b.px(cx + 1, baseY - 8);
  // Posts + crank roller + rope & bucket
  b.color(RAMPS.wood[1]);
  b.rect(cx - 8, baseY - 22, 2, 14);
  b.rect(cx + 6, baseY - 22, 2, 14);
  b.color(RAMPS.wood[2]);
  b.rect(cx - 6, baseY - 17, 12, 2);
  b.color(RAMPS.plaster[2]);
  b.rect(cx, baseY - 15, 1, 5);
  b.color(RAMPS.wood[0]);
  b.rect(cx - 1, baseY - 11, 3, 2);
  // Gabled tiled roof
  b.color(snowy ? RAMPS.snow[2] : RAMPS.roof[2]);
  b.rect(cx - 11, baseY - 23, 22, 3);
  b.color(snowy ? RAMPS.snow[1] : RAMPS.roof[3]);
  b.rect(cx - 9, baseY - 25, 18, 2);
  b.rect(cx - 6, baseY - 27, 12, 2);
  return b.toCanvas(cx, baseY);
}

function drawFence(snowy = false): SpriteCanvas {
  const b = new PixelBuf(30, 22);
  const cx = 15;
  const baseY = 17;
  b.color(RAMPS.stone[1]);
  b.rect(cx - 10, baseY - 1, 3, 2);
  b.rect(cx + 8, baseY + 2, 3, 2);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 10, baseY - 11, 2, 10);
  b.rect(cx, baseY - 7, 2, 8);
  b.rect(cx + 9, baseY - 3, 2, 6);
  b.color(RAMPS.wood[2]);
  b.line(cx - 9, baseY - 9, cx + 10, baseY - 1);
  b.line(cx - 9, baseY - 5, cx + 10, baseY + 3);
  // Rope lashings
  b.color(RAMPS.wood[0]);
  b.px(cx - 9, baseY - 9);
  b.px(cx, baseY - 5);
  b.px(cx + 9, baseY - 1);
  if (snowy) {
    b.color(RAMPS.snow[2]);
    b.line(cx - 10, baseY - 12, cx + 10, baseY - 2);
  }
  return b.toCanvas(cx, baseY);
}

function drawBanner(variant: number, frame: number): SpriteCanvas {
  const b = new PixelBuf(24, 38);
  const cx = 12;
  const baseY = 34;
  const wave = [0, 1, 2, 1][frame % 4];
  b.ditherEllipse(cx + 2, baseY + 1, 4, 2, '#1A1C2C', 80);
  b.color(RAMPS.stone[1]);
  b.rect(cx - 2, baseY - 2, 4, 2);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 1, baseY - 28, 2, 26);
  b.rect(cx - 1, baseY - 28, 7, 1);
  const body = variant === 0 ? RAMPS.lacquer[2] : RAMPS.water[2];
  const shade = variant === 0 ? RAMPS.lacquer[0] : RAMPS.water[0];
  for (let y = 0; y < 15; y++) {
    const off = y > 6 ? wave : 0;
    b.color(y % 4 === 3 ? shade : body);
    b.rect(cx + 1 + off, baseY - 26 + y, 5, 1);
  }
  // Crest emblem
  b.color(RAMPS.paper[1]);
  b.px(cx + 3, baseY - 22);
  b.rect(cx + 2, baseY - 20, 3, 1);
  b.px(cx + 3, baseY - 18);
  return b.toCanvas(cx, baseY);
}

/**
 * True 2:1 isometric arched wooden taiko-bashi bridge spanning the tx axis
 * from west bank (-16, -8) UP-AND-OVER the stream tile to east bank (+16, +8).
 * Facing=1 mirrors it cleanly to span the ty axis!
 */
function drawBridge(snowy = false): SpriteCanvas {
  const b = new PixelBuf(48, 40);
  const cx = 24;
  const baseY = 24; // tile center (wy + TILE_H/2)
  const deckHalfW = 7; // perpendicular deck half-width along ty axis

  // Helper: 2:1 point along bridge span (u in [-14..+14], v perp in [-deckHalfW..+deckHalfW])
  const pt = (u: number, v: number): [number, number] => {
    const arch = Math.round(Math.cos((u / 16) * (Math.PI / 2)) * 5);
    // u moves along tx (+1, +0.5); v moves along ty (-1, +0.5)
    return [cx + Math.round(u - v), baseY + Math.round(u * 0.5 + v * 0.5) - arch - 4];
  };

  // Water contact shadow directly beneath the bridge deck
  b.ditherEllipse(cx + 1, baseY + 2, 14, 7, '#112A36', 110);

  // Symmetric stone bank abutments anchored flush into both stream banks
  for (const side of [-14, 14]) {
    const [ax, ay] = pt(side, 0);
    b.color(RAMPS.stone[0]);
    b.rect(ax - 5, ay + 1, 10, 6);
    b.color(RAMPS.stone[2]);
    b.rect(ax - 4, ay + 1, 7, 4);
    b.color(RAMPS.stone[3]);
    b.rect(ax - 4, ay + 1, 5, 1);
  }

  // Far (back-right) vermilion railing behind the deck
  for (let u = -14; u <= 14; u++) {
    const [rx, ry] = pt(u, -deckHalfW);
    b.color(RAMPS.lacquer[0]);
    b.rect(rx, ry - 4, 2, 2);
    b.color(snowy ? RAMPS.snow[1] : RAMPS.lacquer[1]);
    b.rect(rx, ry - 5, 2, 1);
  }
  for (const pu of [-14, 0, 14]) {
    const [rx, ry] = pt(pu, -deckHalfW);
    b.color(RAMPS.lacquer[0]);
    b.rect(rx, ry - 7, 2, 7);
    b.color(RAMPS.paper[1]);
    b.rect(rx, ry - 8, 2, 1);
  }

  // Solid watertight arched wooden deck (2x2 stamps prevent rounding pinholes!)
  for (let u = -15; u <= 15; u++) {
    const isJoint = (u + 15) % 3 === 0;
    for (let v = -deckHalfW; v <= deckHalfW; v++) {
      const [px, py] = pt(u, v);
      b.color(
        snowy
          ? isJoint
            ? RAMPS.snow[1]
            : RAMPS.snow[2]
          : isJoint
          ? RAMPS.wood[1]
          : RAMPS.wood[2]
      );
      b.rect(px, py, 2, 2);
    }
  }
  // Thick curved dark-wood side arch fascia along the front deck edge
  for (let u = -15; u <= 15; u++) {
    const [px, py] = pt(u, deckHalfW);
    b.color(RAMPS.wood[0]);
    b.rect(px, py + 1, 2, 4);
    b.color(RAMPS.wood[1]);
    b.rect(px, py + 1, 2, 1);
  }

  // Near (front-left) vermilion railing with solid rails, balusters & brass giboshi finials
  for (let u = -14; u <= 14; u++) {
    const [rx, ry] = pt(u, deckHalfW);
    b.color(RAMPS.lacquer[0]);
    b.rect(rx, ry - 3, 2, 2);
    b.color(snowy ? RAMPS.snow[2] : RAMPS.lacquer[2]);
    b.rect(rx, ry - 6, 2, 1);
    b.color(RAMPS.lacquer[1]);
    b.rect(rx, ry - 5, 2, 1);
    if (u % 5 === 0) {
      b.color(RAMPS.lacquer[0]);
      b.rect(rx, ry - 5, 1, 5);
    }
  }
  for (const pu of [-14, 0, 14]) {
    const [rx, ry] = pt(pu, deckHalfW);
    b.color(RAMPS.lacquer[0]);
    b.rect(rx, ry - 8, 2, 9);
    b.color(RAMPS.lacquer[2]);
    b.rect(rx, ry - 8, 1, 9);
    b.color(RAMPS.paper[1]);
    b.rect(rx, ry - 9, 2, 1);
  }

  return b.toCanvas(cx, baseY);
}

function drawLanternString(lightsOn: boolean): SpriteCanvas {
  const b = new PixelBuf(36, 32);
  const cx = 18;
  const baseY = 27;
  b.ditherEllipse(cx, baseY + 1, 13, 3, '#1A1C2C', 60);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 14, baseY - 22, 2, 22);
  b.rect(cx + 12, baseY - 22, 2, 22);
  b.color(RAMPS.wood[0]);
  b.line(cx - 13, baseY - 21, cx, baseY - 16);
  b.line(cx, baseY - 16, cx + 13, baseY - 21);
  // 5 alternating hanging festival lanterns
  for (const [lx, ly, col] of [
    [-10, -19, RAMPS.lacquer[2]],
    [-5, -16, RAMPS.paper[2]],
    [0, -14, RAMPS.lacquer[2]],
    [5, -16, RAMPS.paper[2]],
    [10, -19, RAMPS.lacquer[2]],
  ] as const) {
    b.color(lightsOn ? RAMPS.paper[2] : col);
    b.rect(cx + lx - 1, baseY + ly, 3, 4);
    b.color(RAMPS.wood[0]);
    b.px(cx + lx, baseY + ly - 1);
  }
  return b.toCanvas(cx, baseY);
}

const spriteCache = new Map<string, SpriteCanvas>();

export function getSprite(
  id: string,
  season: Season,
  lightsOn: boolean,
  variant = 0,
  facing = 0,
  frame = 0,
  snowy = false
): SpriteCanvas {
  const isSnow = snowy || season === 'winter';
  const key = `${id}|${season}|${isSnow ? 1 : 0}|${lightsOn ? 1 : 0}|${variant}|${facing}|${frame}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;

  let sp: SpriteCanvas;
  switch (id) {
    case 'sakura':
      sp = drawTree(getSakuraRamp(season), variant, frame, season === 'winter', isSnow);
      break;
    case 'maple':
      sp = drawTree(getMapleRamp(season), variant, frame, season === 'winter', isSnow);
      break;
    case 'pine':
      sp = drawPine(isSnow, variant, frame);
      break;
    case 'bamboo':
      sp = drawBamboo(variant, frame, isSnow);
      break;
    case 'bush':
      sp = drawBush(season, variant, isSnow);
      break;
    case 'flowers':
      sp = drawFlowers(variant, isSnow);
      break;
    case 'rock':
      sp = drawRock(variant, isSnow);
      break;
    case 'shrine':
      sp = drawBuilding('shrine', isSnow, lightsOn, variant, frame);
      break;
    case 'house':
      sp = drawBuilding('house', isSnow, lightsOn, variant, frame);
      break;
    case 'kura':
      sp = drawBuilding('kura', isSnow, lightsOn, variant, frame);
      break;
    case 'watermill':
      sp = drawBuilding('watermill', isSnow, lightsOn, variant, frame);
      break;
    case 'torii':
      sp = drawTorii(isSnow);
      break;
    case 'stone_lantern':
      sp = drawStoneLantern(lightsOn, isSnow);
      break;
    case 'paper_lantern':
      sp = drawPaperLantern(lightsOn);
      break;
    case 'bench':
      sp = drawBench(isSnow);
      break;
    case 'well':
      sp = drawWell(isSnow);
      break;
    case 'fence':
      sp = drawFence(isSnow);
      break;
    case 'banner':
      sp = drawBanner(variant, frame);
      break;
    case 'bridge':
      sp = drawBridge(isSnow);
      break;
    case 'lantern_string':
      sp = drawLanternString(lightsOn);
      break;
    default:
      sp = drawRock(0, isSnow);
  }

  if (facing % 2 === 1) {
    const tmp = document.createElement('canvas');
    tmp.width = sp.w;
    tmp.height = sp.h;
    const ctx = tmp.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(sp.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sp.canvas, 0, 0);
    sp = {
      canvas: tmp,
      w: sp.w,
      h: sp.h,
      anchorX: sp.w - sp.anchorX,
      anchorY: sp.anchorY,
    };
  }

  spriteCache.set(key, sp);
  return sp;
}
