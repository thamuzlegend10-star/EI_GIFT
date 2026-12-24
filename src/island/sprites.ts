import {
  RAMPS,
  type Season,
  getMapleRamp,
  getSakuraRamp,
} from './palette';
import {
  PixelBuf,
  type SpriteCanvas,
  applySnowCap,
  compositeOver,
  drawColonizedPine,
  drawColonizedTree,
  drawKitsune,
  drawScarecrow,
  hash,
} from './flora';
import {
  BUILDING_RULES,
  drawIsoBox,
  generateBuildingFromGrammar,
} from './grammar';

export type { SpriteCanvas } from './flora';

export interface ItemDef {
  id: string;
  hasFacings: boolean;
  frames: number;
  emitsLight?: boolean;
  lightRadius?: number;
  lightOffsetX?: number;
  lightOffsetY?: number;
  groundBounce?: number;
  shadowRx: number;
  shadowRy: number;
}

export const ITEM_MAP: Record<string, ItemDef> = {
  sakura: { id: 'sakura', hasFacings: false, frames: 4, shadowRx: 14, shadowRy: 6 },
  maple: { id: 'maple', hasFacings: false, frames: 4, shadowRx: 14, shadowRy: 6 },
  pine: { id: 'pine', hasFacings: false, frames: 4, shadowRx: 11, shadowRy: 5 },
  bamboo: { id: 'bamboo', hasFacings: false, frames: 4, shadowRx: 9, shadowRy: 4 },
  bush: { id: 'bush', hasFacings: false, frames: 1, shadowRx: 8, shadowRy: 3.5 },
  flowers: { id: 'flowers', hasFacings: false, frames: 1, shadowRx: 0, shadowRy: 0 },
  rock: { id: 'rock', hasFacings: false, frames: 1, shadowRx: 8, shadowRy: 3.5 },
  shrine: { id: 'shrine', hasFacings: true, frames: 1, emitsLight: true, lightRadius: 24, lightOffsetX: -10, lightOffsetY: 1, groundBounce: 16, shadowRx: 26, shadowRy: 12 },
  torii: { id: 'torii', hasFacings: true, frames: 1, shadowRx: 18, shadowRy: 6 },
  house: { id: 'house', hasFacings: true, frames: 1, emitsLight: true, lightRadius: 22, lightOffsetX: -10, lightOffsetY: 1, groundBounce: 14, shadowRx: 26, shadowRy: 12 },
  kura: { id: 'kura', hasFacings: true, frames: 1, emitsLight: true, lightRadius: 17, lightOffsetX: -10, lightOffsetY: -1, groundBounce: 12, shadowRx: 22, shadowRy: 10 },
  watermill: { id: 'watermill', hasFacings: true, frames: 8, emitsLight: true, lightRadius: 17, lightOffsetX: -10, lightOffsetY: 1, groundBounce: 12, shadowRx: 26, shadowRy: 12 },
  stone_lantern: { id: 'stone_lantern', hasFacings: false, frames: 1, emitsLight: true, lightRadius: 18, lightOffsetX: 0, lightOffsetY: -8, groundBounce: 12, shadowRx: 6, shadowRy: 3 },
  paper_lantern: { id: 'paper_lantern', hasFacings: false, frames: 1, emitsLight: true, lightRadius: 18, lightOffsetX: 5, lightOffsetY: -5, groundBounce: 12, shadowRx: 4, shadowRy: 2 },
  lantern_string: { id: 'lantern_string', hasFacings: true, frames: 1, emitsLight: true, lightRadius: 24, lightOffsetX: 0, lightOffsetY: -6, groundBounce: 16, shadowRx: 12, shadowRy: 3 },
  bench: { id: 'bench', hasFacings: true, frames: 1, shadowRx: 10, shadowRy: 3.5 },
  well: { id: 'well', hasFacings: false, frames: 1, shadowRx: 11, shadowRy: 4.5 },
  fence: { id: 'fence', hasFacings: true, frames: 1, shadowRx: 8, shadowRy: 3 },
  banner: { id: 'banner', hasFacings: false, frames: 4, shadowRx: 4, shadowRy: 2 },
  bridge: { id: 'bridge', hasFacings: true, frames: 1, shadowRx: 0, shadowRy: 0 },
  kitsune: { id: 'kitsune', hasFacings: true, frames: 1, shadowRx: 5, shadowRy: 2 },
  scarecrow: { id: 'scarecrow', hasFacings: false, frames: 4, shadowRx: 5, shadowRy: 2 },
};

function drawCedar(snowy: boolean, frame: number): SpriteCanvas {
  const b = new PixelBuf(44, 68);
  const cx = 22;
  const baseY = 60;
  const sway = [0, 1, 0, -1][frame % 4];

  b.ditherEllipse(cx, baseY + 1, 6, 2.5, '#131A2B', 115);
  if (snowy) b.ditherEllipse(cx, baseY + 1, 8, 3.5, RAMPS.snow[1], 110);

  b.color(RAMPS.bark[0]);
  b.rect(cx - 2, baseY - 12, 4, 12);
  b.color(RAMPS.bark[2]);
  b.rect(cx - 1, baseY - 12, 1, 12);

  const leaf = new PixelBuf(44, 68);
  for (let i = 0; i < 9; i++) {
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

function drawBamboo(variant: number, frame: number, snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(36, 52);
  const cx = 18;
  const baseY = 46;
  const sway = [0, 1, 1, 0][frame % 4];
  b.ditherEllipse(cx, baseY + 1, 8, 3, '#131A2B', 90);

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
    if (idx === 0) {
      b.color(RAMPS.grass[1]);
      b.rect(x - 3, baseY - 4, 2, 4);
      b.color(RAMPS.grass[3]);
      b.px(x - 3, baseY - 5);
    }
    leafLayer.clump(x + sway + (idx % 2 === 0 ? -3 : 3), baseY - h, 4.6, 2.5, RAMPS.grass, idx * 9 + 1, true);
    leafLayer.clump(x + (idx % 2 === 0 ? 3 : -2), baseY - Math.round(h * 0.72), 3.6, 2, RAMPS.pine, idx * 13 + 3);
  });
  if (snowy) applySnowCap(leafLayer, 0.7);
  leafLayer.cleanOrphans();
  leafLayer.selOut(RAMPS.pine[0], RAMPS.grass[1]);
  compositeOver(b, leafLayer);
  return b.toCanvas(cx, baseY);
}

function drawTorii(snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(56, 56);
  const cx = 28;
  const baseY = 50;
  b.ditherEllipse(cx, baseY + 1, 16, 4, '#131A2B', 110);

  b.color(RAMPS.stone[0]);
  b.rect(cx - 14, baseY - 6, 7, 6);
  b.rect(cx + 7, baseY - 6, 7, 6);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 13, baseY - 6, 4, 5);
  b.rect(cx + 8, baseY - 6, 4, 5);
  for (const px of [cx - 12, cx + 8]) {
    b.color(RAMPS.lacquer[2]);
    b.rect(px, baseY - 35, 4, 30);
    b.color(RAMPS.lacquer[1]);
    b.rect(px + 2, baseY - 35, 1, 30);
    b.color(RAMPS.lacquer[0]);
    b.rect(px + 3, baseY - 35, 1, 30);
  }
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 18, baseY - 28, 36, 3);
  b.color(RAMPS.lacquer[0]);
  b.rect(cx - 18, baseY - 25, 36, 1);
  b.color(RAMPS.wood[0]);
  b.rect(cx - 13, baseY - 29, 6, 1);
  b.rect(cx + 7, baseY - 29, 6, 1);
  // Twisted shimenawa straw rope + zig-zag shide paper streamers
  b.color(RAMPS.paper[0]);
  b.line(cx - 8, baseY - 25, cx, baseY - 23);
  b.line(cx, baseY - 23, cx + 8, baseY - 25);
  b.color(RAMPS.plaster[2]);
  for (const sx of [-6, -2, 2, 6]) {
    b.px(cx + sx, baseY - 23);
    b.px(cx + sx + (sx < 0 ? -1 : 1), baseY - 22);
    b.px(cx + sx, baseY - 21);
  }
  b.color(snowy ? RAMPS.snow[2] : RAMPS.roof[0]);
  b.rect(cx - 22, baseY - 39, 44, 3);
  b.px(cx - 23, baseY - 40);
  b.px(cx + 22, baseY - 40);
  b.px(cx - 24, baseY - 41);
  b.px(cx + 23, baseY - 41);
  b.color(RAMPS.lacquer[2]);
  b.rect(cx - 20, baseY - 36, 40, 3);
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

function drawRock(variant: number, snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(30, 24);
  const cx = 15;
  const baseY = 19;
  b.ditherEllipse(cx, baseY + 1, 7.5, 3, '#131A2B', 110);
  const layer = new PixelBuf(30, 24);
  layer.clump(cx, baseY - 4, 6.5 + (variant % 2), 4.8, RAMPS.stone, variant * 13);
  layer.clump(cx - 5, baseY - 2, 3.2, 2.5, RAMPS.stone, variant * 13 + 7);
  if (variant === 2) layer.clump(cx + 5, baseY - 3, 4.2, 3.2, RAMPS.stone, 31);
  if (snowy) {
    applySnowCap(layer, 0.78);
  } else {
    layer.color(RAMPS.grass[2]);
    layer.px(cx - 3, baseY - 7);
    layer.px(cx - 2, baseY - 7);
    layer.px(cx - 4, baseY - 6);
  }
  layer.cleanOrphans();
  layer.selOut(RAMPS.stone[0], RAMPS.stone[1]);
  compositeOver(b, layer);
  b.color(RAMPS.stone[2]);
  b.px(cx + 8, baseY + 1);
  b.px(cx - 8, baseY);
  return b.toCanvas(cx, baseY);
}

function drawBush(season: Season, variant: number, snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(28, 24);
  const cx = 14;
  const baseY = 19;
  b.ditherEllipse(cx, baseY + 1, 7, 3, '#131A2B', 100);
  const ramp = season === 'autumn' ? RAMPS.maple : RAMPS.pine;
  const layer = new PixelBuf(28, 24);
  layer.clump(cx - 2, baseY - 4, 6, 4.2, ramp, variant * 7, true);
  layer.clump(cx + 3, baseY - 3, 4.8, 3.6, ramp, variant * 7 + 3, true);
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

function drawFlowers(variant: number, snowy: boolean): SpriteCanvas {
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

function drawStoneLantern(lightsOn: boolean, snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(26, 36);
  const cx = 13;
  const baseY = 31;
  b.ditherEllipse(cx, baseY + 1, 5.5, 2.5, '#131A2B', 115);
  b.color(RAMPS.stone[0]);
  b.rect(cx - 5, baseY - 3, 10, 3);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 4, baseY - 3, 7, 2);
  b.color(RAMPS.stone[1]);
  b.rect(cx - 2, baseY - 15, 4, 12);
  b.color(RAMPS.stone[2]);
  b.rect(cx - 2, baseY - 15, 2, 12);
  b.color(RAMPS.stone[0]);
  b.rect(cx - 5, baseY - 16, 10, 2);
  b.color(RAMPS.stone[3]);
  b.rect(cx - 5, baseY - 17, 10, 1);
  b.color(RAMPS.stone[0]);
  b.rect(cx - 3, baseY - 22, 6, 5);
  b.color(lightsOn ? RAMPS.paper[2] : RAMPS.paper[0]);
  b.rect(cx - 2, baseY - 21, 4, 3);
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
  b.ditherEllipse(cx, baseY + 1, 3.5, 1.8, '#131A2B', 95);
  b.color(RAMPS.stone[1]);
  b.rect(cx - 2, baseY - 2, 4, 2);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 1, baseY - 20, 2, 18);
  b.rect(cx - 1, baseY - 20, 7, 1);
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

function drawBench(snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(30, 24);
  const cx = 15;
  const baseY = 18;
  b.ditherEllipse(cx, baseY + 1, 10, 3, '#131A2B', 100);
  b.color(RAMPS.wood[0]);
  b.rect(cx - 8, baseY - 5, 2, 5);
  b.rect(cx + 6, baseY - 5, 2, 5);
  b.rect(cx - 7, baseY - 3, 14, 1);
  b.color(snowy ? RAMPS.snow[2] : RAMPS.wood[2]);
  b.rect(cx - 10, baseY - 7, 20, 3);
  b.color(snowy ? RAMPS.snow[1] : RAMPS.wood[3]);
  b.rect(cx - 10, baseY - 7, 20, 1);
  if (!snowy) {
    b.color(RAMPS.lacquer[2]);
    b.rect(cx - 7, baseY - 8, 8, 2);
    b.color(RAMPS.plaster[2]);
    b.rect(cx + 4, baseY - 9, 2, 2);
  }
  return b.toCanvas(cx, baseY);
}

function drawWell(snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(30, 32);
  const cx = 15;
  const baseY = 27;
  b.ditherEllipse(cx, baseY + 1, 10, 4, '#131A2B', 110);
  drawIsoBox(b, cx, baseY, 9, 4, 8, RAMPS.water[0], RAMPS.stone[2], RAMPS.stone[1]);
  b.color(RAMPS.water[3]);
  b.px(cx - 2, baseY - 9);
  b.px(cx + 1, baseY - 8);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 8, baseY - 22, 2, 14);
  b.rect(cx + 6, baseY - 22, 2, 14);
  b.color(RAMPS.wood[2]);
  b.rect(cx - 6, baseY - 17, 12, 2);
  b.color(RAMPS.plaster[2]);
  b.rect(cx, baseY - 15, 1, 5);
  b.color(RAMPS.wood[0]);
  b.rect(cx - 1, baseY - 11, 3, 2);
  b.color(snowy ? RAMPS.snow[2] : RAMPS.roof[2]);
  b.rect(cx - 11, baseY - 23, 22, 3);
  b.color(snowy ? RAMPS.snow[1] : RAMPS.roof[3]);
  b.rect(cx - 9, baseY - 25, 18, 2);
  b.rect(cx - 6, baseY - 27, 12, 2);
  return b.toCanvas(cx, baseY);
}

function drawFence(snowy: boolean): SpriteCanvas {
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
  b.ditherEllipse(cx, baseY + 1, 3.5, 1.8, '#131A2B', 90);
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
  b.color(RAMPS.paper[1]);
  b.px(cx + 3, baseY - 22);
  b.rect(cx + 2, baseY - 20, 3, 1);
  b.px(cx + 3, baseY - 18);
  return b.toCanvas(cx, baseY);
}

function drawBridge(snowy: boolean): SpriteCanvas {
  const b = new PixelBuf(48, 40);
  const cx = 24;
  const baseY = 24;
  const deckHalfW = 7;

  const pt = (u: number, v: number): [number, number] => {
    const arch = Math.round(Math.cos((u / 16) * (Math.PI / 2)) * 5);
    return [cx + Math.round(u - v), baseY + Math.round(u * 0.5 + v * 0.5) - arch - 4];
  };

  b.ditherEllipse(cx + 1, baseY + 2, 14, 7, '#112A36', 110);

  for (const side of [-14, 14]) {
    const [ax, ay] = pt(side, 0);
    b.color(RAMPS.stone[0]);
    b.rect(ax - 5, ay + 1, 10, 6);
    b.color(RAMPS.stone[2]);
    b.rect(ax - 4, ay + 1, 7, 4);
    b.color(RAMPS.stone[3]);
    b.rect(ax - 4, ay + 1, 5, 1);
  }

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

  for (let u = -15; u <= 15; u++) {
    const isJoint = (u + 15) % 3 === 0;
    for (let v = -deckHalfW; v <= deckHalfW; v++) {
      const [px, py] = pt(u, v);
      b.color(snowy ? (isJoint ? RAMPS.snow[1] : RAMPS.snow[2]) : isJoint ? RAMPS.wood[1] : RAMPS.wood[2]);
      b.rect(px, py, 2, 2);
    }
  }
  for (let u = -15; u <= 15; u++) {
    const [px, py] = pt(u, deckHalfW);
    b.color(RAMPS.wood[0]);
    b.rect(px, py + 1, 2, 4);
    b.color(RAMPS.wood[1]);
    b.rect(px, py + 1, 2, 1);
  }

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
  b.ditherEllipse(cx, baseY + 1, 13, 3, '#131A2B', 70);
  b.color(RAMPS.wood[1]);
  b.rect(cx - 14, baseY - 22, 2, 22);
  b.rect(cx + 12, baseY - 22, 2, 22);
  b.color(RAMPS.wood[0]);
  b.line(cx - 13, baseY - 21, cx, baseY - 16);
  b.line(cx, baseY - 16, cx + 13, baseY - 21);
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
  snowy = false,
  wetRain = false
): SpriteCanvas {
  const isSnow = snowy || season === 'winter';
  const key = `${id}|${season}|${isSnow ? 1 : 0}|${wetRain ? 1 : 0}|${lightsOn ? 1 : 0}|${variant}|${facing}|${frame}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;

  let sp: SpriteCanvas;
  switch (id) {
    case 'sakura':
      sp = drawColonizedTree(getSakuraRamp(season), variant, frame, season === 'winter', isSnow, true);
      break;
    case 'maple':
      sp = drawColonizedTree(getMapleRamp(season), variant, frame, season === 'winter', isSnow, false);
      break;
    case 'pine':
      sp = variant === 0 ? drawCedar(isSnow, frame) : drawColonizedPine(isSnow, variant, frame);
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
      sp = generateBuildingFromGrammar(BUILDING_RULES.shrine, isSnow, lightsOn, wetRain, variant, frame);
      break;
    case 'house':
      sp = generateBuildingFromGrammar(BUILDING_RULES.house, isSnow, lightsOn, wetRain, variant, frame);
      break;
    case 'kura':
      sp = generateBuildingFromGrammar(BUILDING_RULES.kura, isSnow, lightsOn, wetRain, variant, frame);
      break;
    case 'watermill':
      sp = generateBuildingFromGrammar(BUILDING_RULES.watermill, isSnow, lightsOn, wetRain, variant, frame);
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
    case 'kitsune':
      sp = drawKitsune(isSnow);
      break;
    case 'scarecrow':
      sp = drawScarecrow(frame, isSnow);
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
