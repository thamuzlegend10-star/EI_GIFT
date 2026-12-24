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
  { id: 'shrine', name: 'Shrine', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 1, hasFacings: true, frames: 1, emitsLight: true, lightRadius: 20, lightOffsetX: -9, lightOffsetY: 1 },
  { id: 'torii', name: 'Torii', category: 'buildings', kind: 'prop', footprint: [2, 1], variants: 1, hasFacings: true, frames: 1 },
  { id: 'house', name: 'Tea House', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 2, hasFacings: true, frames: 1, emitsLight: true, lightRadius: 20, lightOffsetX: -9, lightOffsetY: 1 },
  { id: 'kura', name: 'Kura', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 1, hasFacings: true, frames: 1, emitsLight: true, lightRadius: 16, lightOffsetX: -9, lightOffsetY: -1 },
  { id: 'watermill', name: 'Watermill', category: 'buildings', kind: 'prop', footprint: [2, 2], variants: 1, hasFacings: true, frames: 8, emitsLight: true, lightRadius: 16, lightOffsetX: -9, lightOffsetY: 1 },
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

function drawTree(
  ramp: readonly string[],
  variant: number,
  frame: number,
  bare = false
): SpriteCanvas {
  const b = new PixelBuf(44, 52);
  const cx = 22;
  const baseY = 46;
  const sway = [0, 1, 1, 0][frame % 4];
  const lean = variant % 2 === 0 ? -1 : 1;

  // Dithered ground shadow toward bottom-right
  b.ditherEllipse(cx + 4, baseY + 1, 11, 5, '#1A1C2C', 96);

  // Trunk & roots
  b.color(RAMPS.bark[0]);
  b.line(cx - 2, baseY, cx - 1, baseY - 14);
  b.color(RAMPS.bark[1]);
  b.rect(cx - 1, baseY - 14, 3, 14);
  b.color(RAMPS.bark[2]);
  b.line(cx - 1, baseY - 14, cx - 1, baseY - 3);
  // Branches
  b.color(RAMPS.bark[1]);
  b.line(cx, baseY - 13, cx - 6 + sway, baseY - 21);
  b.line(cx + 1, baseY - 14, cx + 7 + sway, baseY - 22);
  b.line(cx, baseY - 15, cx + lean * 2 + sway, baseY - 26);

  if (bare) {
    // Winter bare silhouette with delicate frost twigs
    b.color(RAMPS.bark[1]);
    b.line(cx - 6 + sway, baseY - 21, cx - 11 + sway, baseY - 27);
    b.line(cx + 7 + sway, baseY - 22, cx + 11 + sway, baseY - 28);
    b.color(RAMPS.snow[2]);
    b.line(cx - 9 + sway, baseY - 25, cx - 3 + sway, baseY - 20);
    b.line(cx + 3 + sway, baseY - 20, cx + 9 + sway, baseY - 26);
    b.px(cx + sway, baseY - 26);
    b.cleanOrphans();
    return b.toCanvas(cx, baseY);
  }

  // Overlapping leaf clumps shaded individually from top-left
  const s = variant * 19;
  const layer = new PixelBuf(44, 52);
  layer.clump(cx + 5 + sway, baseY - 22, 9, 6.5, ramp, s + 2);
  layer.clump(cx - 6 + sway, baseY - 21, 9, 6.5, ramp, s + 4);
  layer.clump(cx + sway * 1.4, baseY - 28, 10, 7, ramp, s + 6);
  layer.clump(cx - 3 + sway * 1.4, baseY - 32, 7.5, 5.5, ramp, s + 8);
  if (variant === 2) {
    layer.clump(cx + 7 + sway, baseY - 28, 7, 5, ramp, s + 10);
  }
  layer.cleanOrphans();
  layer.selOut(ramp[0], ramp[1]);

  // Composite foliage over trunk
  for (let i = 0; i < b.data.length; i += 4) {
    if (layer.data[i + 3] > 0) {
      b.data[i] = layer.data[i];
      b.data[i + 1] = layer.data[i + 1];
      b.data[i + 2] = layer.data[i + 2];
      b.data[i + 3] = layer.data[i + 3];
    }
  }
  return b.toCanvas(cx, baseY);
}

function drawPine(season: Season, variant: number, frame: number): SpriteCanvas {
  const b = new PixelBuf(36, 54);
  const cx = 18;
  const baseY = 48;
  const sway = [0, 1, 0, -1][frame % 4];
  const snowTop = season === 'winter';

  b.ditherEllipse(cx + 3, baseY + 1, 9, 4, '#1A1C2C', 95);
  b.color(RAMPS.bark[0]);
  b.rect(cx - 2, baseY - 12, 4, 12);
  b.color(RAMPS.bark[1]);
  b.rect(cx - 1, baseY - 12, 2, 12);

  const layers = variant === 0 ? 4 : 5;
  const leaf = new PixelBuf(36, 54);
  for (let i = 0; i < layers; i++) {
    const ty = baseY - 10 - i * (variant === 0 ? 8 : 7);
    const hw = 12 - i * 2;
    const ox = i >= layers - 2 ? sway : 0;
    for (let dy = 0; dy < 9; dy++) {
      const span = Math.max(1, Math.floor((hw * (dy + 1)) / 9));
      for (let dx = -span; dx <= span; dx++) {
        const edgeJitter = (hash(dx + i * 7, dy * 3) - 0.5) * 0.4;
        if (Math.abs(dx) === span && dy % 2 === 0 && edgeJitter < 0) continue;
        const left = dx < -1;
        const right = dx > 2;
        const col =
          snowTop && dy <= 2
            ? left
              ? RAMPS.snow[2]
              : RAMPS.snow[1]
            : left
            ? RAMPS.pine[3]
            : right
            ? RAMPS.pine[1]
            : RAMPS.pine[2];
        leaf.color(col);
        leaf.px(cx + dx + ox, ty - 8 + dy);
      }
    }
  }
  leaf.cleanOrphans();
  leaf.selOut(RAMPS.pine[0], RAMPS.pine[1]);

  for (let i = 0; i < b.data.length; i += 4) {
    if (leaf.data[i + 3] > 0) {
      b.data[i] = leaf.data[i];
      b.data[i + 1] = leaf.data[i + 1];
      b.data[i + 2] = leaf.data[i + 2];
      b.data[i + 3] = leaf.data[i + 3];
    }
  }
  return b.toCanvas(cx, baseY);
}

function drawBamboo(variant: number, frame: number): SpriteCanvas {
  const b = new PixelBuf(32, 48);
  const cx = 16;
  const baseY = 43;
  const sway = [0, 1, 1, 0][frame % 4];
  b.ditherEllipse(cx + 2, baseY + 1, 8, 3, '#1A1C2C', 80);

  const stalks = variant === 0 ? [-5, 0, 5] : [-6, -1, 4, 7];
  stalks.forEach((sx, idx) => {
    const h = 24 + ((idx * 7) % 10);
    const x = cx + sx;
    for (let y = 0; y < h; y++) {
      const off = y > h * 0.55 ? sway : 0;
      b.color(y % 6 === 0 ? RAMPS.pine[0] : RAMPS.grass[2]);
      b.px(x + off, baseY - y);
      b.color(y % 6 === 0 ? RAMPS.grass[1] : RAMPS.grass[3]);
      b.px(x + off - 1, baseY - y);
    }
    // Leaf clusters near top
    b.clump(x + sway + (idx % 2 === 0 ? -2 : 2), baseY - h, 4.2, 2.5, RAMPS.grass, idx * 9 + 1);
  });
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

function drawBuilding(
  kind: 'shrine' | 'house' | 'kura' | 'watermill',
  season: Season,
  lightsOn: boolean,
  variant: number,
  frame: number
): SpriteCanvas {
  const b = new PixelBuf(76, 76);
  const cx = 38;
  const baseY = 62;
  const roof =
    season === 'winter'
      ? RAMPS.snow
      : kind === 'shrine'
      ? RAMPS.roof
      : kind === 'kura'
      ? RAMPS.roof
      : RAMPS.roof;
  const roofMain = season === 'winter' ? RAMPS.snow[2] : kind === 'shrine' ? RAMPS.roof[2] : RAMPS.roof[2];
  const roofDark = season === 'winter' ? RAMPS.snow[0] : RAMPS.roof[0];
  const roofMid = season === 'winter' ? RAMPS.snow[1] : RAMPS.roof[1];

  // Ground shadow toward bottom-right
  b.ditherEllipse(cx + 8, baseY - 2, 24, 11, '#1A1C2C', 96);

  // Stone foundation
  drawIsoBox(b, cx, baseY, 24, 12, 4, RAMPS.stone[3], RAMPS.stone[2], RAMPS.stone[1]);

  // Walls
  const wallTop = RAMPS.plaster[2];
  const wallL = kind === 'shrine' ? RAMPS.lacquer[2] : kind === 'kura' ? RAMPS.plaster[2] : RAMPS.plaster[2];
  const wallR = kind === 'shrine' ? RAMPS.lacquer[1] : kind === 'kura' ? RAMPS.plaster[0] : RAMPS.plaster[1];
  const wallH = kind === 'kura' ? 20 : 16;
  drawIsoBox(b, cx, baseY - 4, 20, 10, wallH, wallTop, wallL, wallR);

  // Timber frame beams aligned cleanly to the isometric wall corners & midpoints
  b.color(kind === 'shrine' ? RAMPS.lacquer[0] : RAMPS.wood[1]);
  for (const bx of [-20, -10, 0, 10, 19]) {
    const yBot = bx <= 0
      ? baseY - 4 + Math.floor(((bx + 20) * 10) / 20)
      : baseY - 4 + 10 - Math.floor((bx * 10) / 20);
    b.rect(cx + bx, yBot - wallH, 1, wallH + 1);
  }
  // Horizontal wall plate under eaves
  b.line(cx - 20, baseY - 4 - wallH, cx, baseY - 4 - wallH + 10);
  b.line(cx, baseY - 4 - wallH + 10, cx + 20, baseY - 4 - wallH);

  // Door & glowing lattice windows aligned flush to the wall planes
  const winCol = lightsOn ? RAMPS.paper[2] : RAMPS.wood[0];
  const winGlow = lightsOn ? RAMPS.paper[0] : RAMPS.wood[1];
  // Left face doorway (slanted 2:1)
  for (let dx = 0; dx < 7; dx++) {
    const drop = Math.floor(dx / 2);
    b.color(dx === 0 || dx === 6 ? RAMPS.wood[0] : lightsOn ? winGlow : RAMPS.wood[0]);
    b.rect(cx - 13 + dx, baseY - 11 + drop, 1, 9);
    if (dx >= 1 && dx <= 5) {
      b.color(winCol);
      b.rect(cx - 13 + dx, baseY - 10 + drop, 1, 7);
    }
  }
  // Right face shoji window (slanted 2:1)
  if (kind !== 'kura' || variant === 0) {
    for (let dx = 0; dx < 8; dx++) {
      const rise = Math.floor(dx / 2);
      b.color(dx === 0 || dx === 7 ? RAMPS.wood[1] : winGlow);
      b.rect(cx + 6 + dx, baseY - 9 - rise, 1, 6);
      if (dx >= 1 && dx <= 6) {
        b.color(dx === 3 || dx === 4 ? RAMPS.wood[1] : winCol);
        b.rect(cx + 6 + dx, baseY - 8 - rise, 1, 4);
      }
    }
  }

  // Curved Japanese tiled hip-and-gable roof with clean sel-out & eave shadow
  const eaveY = baseY - 4 - wallH;
  const roofLayer = new PixelBuf(76, 76);
  for (let row = 0; row < 16; row++) {
    const t = row / 15;
    const hw = Math.round(28 * (1 - t * 0.72));
    const curveLift = Math.round(Math.pow(1 - t, 2) * 3);
    const ry = eaveY + 1 - row;
    for (let x = -hw; x <= hw; x++) {
      const isLeft = x < 0;
      const absX = Math.abs(x);
      const flare = absX > hw - 5 ? Math.floor((absX - (hw - 5)) / 2) : 0;
      const tileEdge = (x + row * 2) % 4 === 0;
      const col =
        row === 15
          ? season === 'winter'
            ? RAMPS.snow[2]
            : kind === 'shrine'
            ? RAMPS.paper[1]
            : RAMPS.roof[3]
          : tileEdge
          ? isLeft
            ? roofMid
            : roofDark
          : isLeft
          ? roofMain
          : roofMid;
      roofLayer.color(col);
      roofLayer.px(cx + x, ry - flare + curveLift - (row > 11 ? 1 : 0));
    }
  }
  roofLayer.cleanOrphans();
  roofLayer.selOut(roofDark, season === 'winter' ? RAMPS.snow[1] : roof[roof.length - 1]);

  // Eave shadow cast onto upper wall
  b.color('#1A1C2C', 110);
  for (let x = -20; x <= 20; x++) {
    const yOff = x <= 0 ? Math.floor(((x + 20) * 10) / 20) : 10 - Math.floor((x * 10) / 20);
    b.px(cx + x, eaveY + yOff + 1);
  }

  // Composite roof over walls
  for (let i = 0; i < b.data.length; i += 4) {
    if (roofLayer.data[i + 3] > 0) {
      b.data[i] = roofLayer.data[i];
      b.data[i + 1] = roofLayer.data[i + 1];
      b.data[i + 2] = roofLayer.data[i + 2];
      b.data[i + 3] = roofLayer.data[i + 3];
    }
  }

  // Shrine gold crest ornament
  if (kind === 'shrine') {
    b.color(RAMPS.paper[1]);
    b.rect(cx - 2, eaveY - 19, 4, 3);
    b.color(RAMPS.lacquer[2]);
    b.line(cx - 6, eaveY - 17, cx + 6, eaveY - 17);
  }

  // Turning 8-frame watermill wheel tucked neatly alongside right wall below eave
  if (kind === 'watermill') {
    const wx = cx + 23;
    const wy = baseY - 7;
    const r = 8;
    b.color(RAMPS.wood[0]);
    for (let a = 0; a < 20; a++) {
      const ang = (a / 20) * Math.PI * 2;
      b.px(wx + Math.round(Math.cos(ang) * r), wy + Math.round(Math.sin(ang) * r));
    }
    const rot = (frame / 8) * Math.PI * 2;
    b.color(RAMPS.wood[2]);
    for (let k = 0; k < 4; k++) {
      const ang = rot + (k * Math.PI) / 2;
      b.line(
        wx,
        wy,
        wx + Math.round(Math.cos(ang) * r),
        wy + Math.round(Math.sin(ang) * r)
      );
      b.color(RAMPS.water[4]);
      b.px(wx + Math.round(Math.cos(ang) * (r + 1)), wy + Math.round(Math.sin(ang) * (r + 1)));
      b.color(RAMPS.wood[2]);
    }
  }

  return b.toCanvas(cx, baseY);
}

function drawTorii(): SpriteCanvas {
  const b = new PixelBuf(56, 54);
  const cx = 28;
  const baseY = 48;
  b.ditherEllipse(cx + 3, baseY + 1, 16, 6, '#1A1C2C', 92);

  // Stone bases
  b.color(RAMPS.stone[1]);
  b.rect(cx - 13, baseY - 5, 5, 5);
  b.rect(cx + 8, baseY - 5, 5, 5);
  // Vermilion pillars
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 12, baseY - 34, 4, 30);
  b.rect(cx + 8, baseY - 34, 4, 30);
  b.color(RAMPS.lacquer[0]);
  b.rect(cx - 9, baseY - 34, 1, 30);
  b.rect(cx + 11, baseY - 34, 1, 30);
  // Lower beam (nuki)
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 17, baseY - 27, 34, 3);
  b.color(RAMPS.lacquer[0]);
  b.rect(cx - 17, baseY - 24, 34, 1);
  // Top curved lintel (kasagi)
  b.color(RAMPS.roof[0]);
  b.rect(cx - 21, baseY - 37, 42, 3);
  b.px(cx - 22, baseY - 38);
  b.px(cx + 21, baseY - 38);
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 19, baseY - 34, 38, 3);
  // Center nameplate
  b.color(RAMPS.wood[0]);
  b.rect(cx - 3, baseY - 32, 6, 7);
  b.color(RAMPS.paper[1]);
  b.px(cx, baseY - 30);
  b.px(cx, baseY - 28);
  return b.toCanvas(cx, baseY);
}

function drawRock(variant: number): SpriteCanvas {
  const b = new PixelBuf(28, 22);
  const cx = 14;
  const baseY = 18;
  b.ditherEllipse(cx + 2, baseY + 1, 7, 3, '#1A1C2C', 90);
  const layer = new PixelBuf(28, 22);
  layer.clump(cx, baseY - 4, 6 + (variant % 2), 4.5, RAMPS.stone, variant * 13);
  if (variant === 2) layer.clump(cx + 5, baseY - 3, 4, 3, RAMPS.stone, 31);
  layer.cleanOrphans();
  layer.selOut(RAMPS.stone[0], RAMPS.stone[1]);
  for (let i = 0; i < b.data.length; i += 4) {
    if (layer.data[i + 3] > 0) {
      b.data[i] = layer.data[i];
      b.data[i + 1] = layer.data[i + 1];
      b.data[i + 2] = layer.data[i + 2];
      b.data[i + 3] = layer.data[i + 3];
    }
  }
  return b.toCanvas(cx, baseY);
}

function drawBush(season: Season, variant: number): SpriteCanvas {
  const b = new PixelBuf(26, 22);
  const cx = 13;
  const baseY = 18;
  b.ditherEllipse(cx + 2, baseY + 1, 7, 3, '#1A1C2C', 80);
  const ramp =
    season === 'autumn'
      ? RAMPS.maple
      : season === 'winter'
      ? RAMPS.snow
      : RAMPS.pine;
  const layer = new PixelBuf(26, 22);
  layer.clump(cx - 2, baseY - 4, 5.5, 4, ramp, variant * 7);
  layer.clump(cx + 3, baseY - 3, 4.5, 3.5, ramp, variant * 7 + 3);
  if (season === 'spring' && variant === 1) {
    layer.color(RAMPS.sakura[3]);
    layer.px(cx - 3, baseY - 5);
    layer.px(cx + 2, baseY - 4);
  }
  layer.cleanOrphans();
  layer.selOut(ramp[0], ramp[1]);
  for (let i = 0; i < b.data.length; i += 4) {
    if (layer.data[i + 3] > 0) {
      b.data[i] = layer.data[i];
      b.data[i + 1] = layer.data[i + 1];
      b.data[i + 2] = layer.data[i + 2];
      b.data[i + 3] = layer.data[i + 3];
    }
  }
  return b.toCanvas(cx, baseY);
}

function drawFlowers(season: Season, variant: number): SpriteCanvas {
  const b = new PixelBuf(24, 16);
  const cx = 12;
  const baseY = 13;
  const c1 = season === 'winter' ? RAMPS.snow[2] : variant === 0 ? RAMPS.sakura[3] : RAMPS.paper[1];
  const c2 = season === 'winter' ? RAMPS.snow[1] : RAMPS.lacquer[2];
  for (const [fx, fy] of [
    [-4, -2],
    [0, -4],
    [4, -1],
    [-1, 0],
    [3, -4],
  ]) {
    b.color(RAMPS.grass[2]);
    b.px(cx + fx, baseY + fy + 1);
    b.color(Math.abs(fx) % 2 === 0 ? c1 : c2);
    b.px(cx + fx, baseY + fy);
  }
  return b.toCanvas(cx, baseY);
}

function drawStoneLantern(lightsOn: boolean): SpriteCanvas {
  const b = new PixelBuf(22, 30);
  const cx = 11;
  const baseY = 26;
  b.ditherEllipse(cx + 2, baseY + 1, 5, 2.5, '#1A1C2C', 90);
  b.color(RAMPS.stone[1]);
  b.rect(cx - 3, baseY - 3, 6, 3);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 1, baseY - 11, 3, 8);
  b.color(RAMPS.stone[3]);
  b.rect(cx - 4, baseY - 12, 8, 2);
  // Light box
  b.color(lightsOn ? RAMPS.paper[2] : RAMPS.stone[0]);
  b.rect(cx - 2, baseY - 16, 5, 4);
  // Hat
  b.color(RAMPS.stone[2]);
  b.rect(cx - 5, baseY - 18, 10, 2);
  b.rect(cx - 3, baseY - 20, 6, 2);
  b.px(cx, baseY - 21);
  return b.toCanvas(cx, baseY);
}

function drawPaperLantern(lightsOn: boolean): SpriteCanvas {
  const b = new PixelBuf(20, 28);
  const cx = 10;
  const baseY = 25;
  b.color(RAMPS.wood[1]);
  b.rect(cx - 1, baseY - 18, 2, 18);
  b.rect(cx - 1, baseY - 18, 6, 1);
  b.color(lightsOn ? RAMPS.paper[2] : RAMPS.lacquer[2]);
  b.rect(cx + 3, baseY - 15, 5, 6);
  b.color(RAMPS.wood[0]);
  b.rect(cx + 4, baseY - 16, 3, 1);
  b.rect(cx + 4, baseY - 9, 3, 1);
  return b.toCanvas(cx, baseY);
}

function drawBench(): SpriteCanvas {
  const b = new PixelBuf(28, 22);
  const cx = 14;
  const baseY = 17;
  b.ditherEllipse(cx + 1, baseY + 1, 9, 3, '#1A1C2C', 85);
  b.color(RAMPS.wood[0]);
  b.rect(cx - 7, baseY - 4, 2, 4);
  b.rect(cx + 5, baseY - 4, 2, 4);
  b.color(RAMPS.wood[2]);
  b.rect(cx - 9, baseY - 6, 18, 3);
  b.color(RAMPS.wood[3]);
  b.rect(cx - 9, baseY - 6, 18, 1);
  return b.toCanvas(cx, baseY);
}

function drawWell(): SpriteCanvas {
  const b = new PixelBuf(28, 30);
  const cx = 14;
  const baseY = 26;
  b.ditherEllipse(cx + 2, baseY + 1, 9, 4, '#1A1C2C', 92);
  drawIsoBox(b, cx, baseY, 8, 4, 7, RAMPS.water[1], RAMPS.stone[2], RAMPS.stone[1]);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 7, baseY - 20, 2, 13);
  b.rect(cx + 5, baseY - 20, 2, 13);
  b.color(RAMPS.roof[2]);
  b.rect(cx - 10, baseY - 22, 20, 3);
  b.color(RAMPS.roof[3]);
  b.rect(cx - 8, baseY - 24, 16, 2);
  return b.toCanvas(cx, baseY);
}

function drawFence(): SpriteCanvas {
  const b = new PixelBuf(28, 20);
  const cx = 14;
  const baseY = 16;
  b.color(RAMPS.wood[1]);
  b.rect(cx - 10, baseY - 10, 2, 10);
  b.rect(cx, baseY - 6, 2, 6);
  b.rect(cx + 9, baseY - 2, 2, 6);
  b.color(RAMPS.wood[2]);
  b.line(cx - 9, baseY - 8, cx + 10, baseY);
  b.line(cx - 9, baseY - 4, cx + 10, baseY + 3);
  return b.toCanvas(cx, baseY);
}

function drawBanner(variant: number, frame: number): SpriteCanvas {
  const b = new PixelBuf(24, 38);
  const cx = 12;
  const baseY = 34;
  const wave = [0, 1, 2, 1][frame % 4];
  b.color(RAMPS.wood[1]);
  b.rect(cx - 1, baseY - 28, 2, 28);
  b.rect(cx - 1, baseY - 28, 7, 1);
  b.color(variant === 0 ? RAMPS.lacquer[2] : RAMPS.water[2]);
  for (let y = 0; y < 14; y++) {
    const off = y > 7 ? wave : 0;
    b.rect(cx + 1 + off, baseY - 26 + y, 5, 1);
  }
  b.color(RAMPS.paper[1]);
  b.px(cx + 3, baseY - 22);
  b.px(cx + 3, baseY - 19);
  return b.toCanvas(cx, baseY);
}

function drawBridge(): SpriteCanvas {
  const b = new PixelBuf(36, 26);
  const cx = 18;
  const baseY = 20;
  // Arched wooden deck with darker bottom side
  for (let x = -14; x <= 14; x++) {
    const arch = Math.round(Math.cos((x / 14) * (Math.PI / 2)) * 3);
    b.color(RAMPS.wood[0]);
    b.rect(cx + x, baseY - 1 - arch, 1, 2);
    b.color(x % 3 === 0 ? RAMPS.wood[1] : RAMPS.wood[2]);
    b.rect(cx + x, baseY - 4 - arch, 1, 3);
  }
  // Symmetric back & front vermilion railings with end posts
  for (const px of [-14, 0, 13]) {
    const arch = Math.round(Math.cos((px / 14) * (Math.PI / 2)) * 3);
    b.color(RAMPS.lacquer[0]);
    b.rect(cx + px, baseY - 11 - arch, 2, 7);
    b.color(RAMPS.lacquer[2]);
    b.rect(cx + px, baseY - 11 - arch, 1, 7);
    b.color(RAMPS.paper[0]);
    b.px(cx + px, baseY - 12 - arch);
  }
  b.color(RAMPS.lacquer[2]);
  for (let x = -14; x <= 14; x++) {
    const arch = Math.round(Math.cos((x / 14) * (Math.PI / 2)) * 3);
    b.px(cx + x, baseY - 9 - arch);
  }
  return b.toCanvas(cx, baseY);
}

function drawLanternString(lightsOn: boolean): SpriteCanvas {
  const b = new PixelBuf(32, 30);
  const cx = 16;
  const baseY = 26;
  b.color(RAMPS.wood[1]);
  b.rect(cx - 12, baseY - 20, 2, 20);
  b.rect(cx + 10, baseY - 20, 2, 20);
  b.color(RAMPS.wood[0]);
  b.line(cx - 11, baseY - 19, cx, baseY - 15);
  b.line(cx, baseY - 15, cx + 11, baseY - 19);
  for (const [lx, ly, col] of [
    [-7, -16, RAMPS.lacquer[2]],
    [0, -13, RAMPS.paper[2]],
    [7, -16, RAMPS.lacquer[2]],
  ] as const) {
    b.color(lightsOn ? RAMPS.paper[2] : col);
    b.rect(cx + lx - 1, baseY + ly, 3, 4);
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
  frame = 0
): SpriteCanvas {
  const key = `${id}|${season}|${lightsOn ? 1 : 0}|${variant}|${facing}|${frame}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;

  let sp: SpriteCanvas;
  switch (id) {
    case 'sakura':
      sp = drawTree(getSakuraRamp(season), variant, frame, season === 'winter');
      break;
    case 'maple':
      sp = drawTree(getMapleRamp(season), variant, frame, season === 'winter');
      break;
    case 'pine':
      sp = drawPine(season, variant, frame);
      break;
    case 'bamboo':
      sp = drawBamboo(variant, frame);
      break;
    case 'bush':
      sp = drawBush(season, variant);
      break;
    case 'flowers':
      sp = drawFlowers(season, variant);
      break;
    case 'rock':
      sp = drawRock(variant);
      break;
    case 'shrine':
      sp = drawBuilding('shrine', season, lightsOn, variant, frame);
      break;
    case 'house':
      sp = drawBuilding('house', season, lightsOn, variant, frame);
      break;
    case 'kura':
      sp = drawBuilding('kura', season, lightsOn, variant, frame);
      break;
    case 'watermill':
      sp = drawBuilding('watermill', season, lightsOn, variant, frame);
      break;
    case 'torii':
      sp = drawTorii();
      break;
    case 'stone_lantern':
      sp = drawStoneLantern(lightsOn);
      break;
    case 'paper_lantern':
      sp = drawPaperLantern(lightsOn);
      break;
    case 'bench':
      sp = drawBench();
      break;
    case 'well':
      sp = drawWell();
      break;
    case 'fence':
      sp = drawFence();
      break;
    case 'banner':
      sp = drawBanner(variant, frame);
      break;
    case 'bridge':
      sp = drawBridge();
      break;
    case 'lantern_string':
      sp = drawLanternString(lightsOn);
      break;
    default:
      sp = drawRock(0);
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
