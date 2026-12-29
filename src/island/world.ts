export type GroundType = 'water' | 'sand' | 'grass';
export type PathType = 'none' | 'stone' | 'dirt' | 'paddy';

export interface TileData {
  ground: GroundType;
  elev: number; // 0 = water, 1..3 = terrace height
  path: PathType;
  seed: number;
}

export interface PlacedObject {
  uid: string;
  id: string;
  tx: number;
  ty: number;
  variant: number;
  facing: number;
}

export interface WorldState {
  size: number;
  tiles: TileData[];
  objects: PlacedObject[];
}

export const WORLD_SIZE = 48;
export const PADDY_BOUNDS = { x0: 7, x1: 10, y0: 17, y1: 20 };

function hash2(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function tileIndex(size: number, x: number, y: number): number {
  return y * size + x;
}

let uidCounter = 1;
const uid = () => `obj_${uidCounter++}`;

export function createInitialWorld(): WorldState {
  const size = WORLD_SIZE;
  const cx = 13.5;
  const cy = 13.5;
  const tiles: TileData[] = new Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Domain-warped radial distance for the upper curated island silhouette
      const wx = x + (smoothNoise(x * 0.16, y * 0.16) - 0.5) * 4.2;
      const wy = y + (smoothNoise(x * 0.16 + 19, y * 0.16 + 7) - 0.5) * 4.2;
      const dist = Math.hypot((wx - cx) / 1.05, wy - cy);

      let ground: GroundType = 'water';
      let elev = 0;

      if (dist < 10.8) {
        if (dist > 9.2) {
          ground = 'sand';
          elev = 1;
        } else {
          ground = 'grass';
          elev = 1;
          if (x >= 5 && x <= 13 && y >= 5 && y <= 11 && dist < 8.6) {
            elev = 2;
          }
          if (x >= 6 && x <= 11 && y >= 6 && y <= 10) {
            elev = 3;
          }
        }
      }

      // Broad terraced southern hillside cape so mobile portrait fills edge-to-edge to the bottom
      const sum = x + y;
      const dx = Math.abs(wx - wy);
      if (sum >= 34 && dx <= 16.5 + Math.sin(sum * 0.14) * 1.8) {
        ground = 'grass';
        elev = 1;
        if (sum >= 48 && sum <= 60 && dx >= 6 && dx <= 13) elev = 2;
        if (sum >= 64 && sum <= 74 && dx <= 8) elev = 2;
      }

      // Cozy koi pond on right-center (leaving [16,13] dry for the east bridge bank)
      const pondDist = Math.hypot((x - 18.2) / 1.28, (y - 15.2) / 1.02);
      if (pondDist < 2.05) {
        ground = 'water';
        elev = 0;
      }

      // Lower garden lantern pond for floating water lanterns on mobile
      const pond2Dist = Math.hypot((x - 24.5) / 1.85, (y - 28.5) / 1.4);
      if (pond2Dist < 1.9) {
        ground = 'water';
        elev = 0;
      }

      tiles[tileIndex(size, x, y)] = {
        ground,
        elev,
        path: 'none',
        seed: hash2(x * 5, y * 11),
      };
    }
  }

  // Flowing millstream down x=15 (feeds watermill wheel at [15,12] & runs under bridge [15,13])
  for (const [x, y] of [
    [15, 10], [15, 11], [15, 12], [15, 13], [15, 14], [16, 14], [16, 15],
  ] as const) {
    const t = tiles[tileIndex(size, x, y)];
    if (t) {
      t.ground = 'water';
      t.elev = 0;
      t.path = 'none';
    }
  }

  // Guarantee solid low banks flanking the stream, watermill & both ends of the bridge
  for (const [bx, by] of [
    [14, 10], [14, 11], [14, 12], [14, 13], [14, 14],
    [16, 10], [16, 11], [16, 12], [16, 13],
  ] as const) {
    const bt = tiles[tileIndex(size, bx, by)];
    if (bt) {
      bt.ground = 'grass';
      bt.elev = 1;
    }
  }

  // Clean isolated single-tile water specks inside land
  const snapshot = tiles.map((t) => t.ground);
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const i = tileIndex(size, x, y);
      if (snapshot[i] === 'water') {
        const waterN =
          (snapshot[tileIndex(size, x - 1, y)] === 'water' ? 1 : 0) +
          (snapshot[tileIndex(size, x + 1, y)] === 'water' ? 1 : 0) +
          (snapshot[tileIndex(size, x, y - 1)] === 'water' ? 1 : 0) +
          (snapshot[tileIndex(size, x, y + 1)] === 'water' ? 1 : 0);
        if (waterN === 0) {
          tiles[i].ground = 'grass';
          tiles[i].elev = 1;
        }
      }
    }
  }

  // Stone shrine courtyard plaza & connected island walkways
  for (const [x, y] of [
    [7, 8], [8, 8], [9, 8], [10, 8],
    [7, 9], [8, 9], [9, 9], [10, 9],
    [8, 10], [9, 10], [9, 11], [10, 11], [10, 12], [11, 12], [11, 13],
    [12, 13], [13, 13], [14, 13],
    [16, 13], [16, 12], [16, 11], [16, 10],
    [13, 14], [14, 14], [14, 15], [14, 16], [14, 17], [14, 18], [14, 19], [14, 20],
  ] as const) {
    const t = tiles[tileIndex(size, x, y)];
    if (t && t.ground !== 'water') t.path = 'stone';
  }

  // Expansive terraced flooded rice paddies with raised earthen dikes
  for (let y = PADDY_BOUNDS.y0; y <= PADDY_BOUNDS.y1; y++) {
    for (let x = PADDY_BOUNDS.x0; x <= PADDY_BOUNDS.x1; x++) {
      const t = tiles[tileIndex(size, x, y)];
      if (t) {
        t.ground = 'grass';
        t.elev = 1;
        t.path = 'paddy';
      }
    }
  }

  // Dirt garden courtyard beside farmhouse & well
  for (const [x, y] of [[17, 10], [17, 11], [17, 12]] as const) {
    const t = tiles[tileIndex(size, x, y)];
    if (t && t.ground === 'grass') t.path = 'dirt';
  }

  // Southern lantern promenade winding from upper walkway down into the hillside village
  for (const [x, y] of [
    [14, 21], [14, 22], [15, 22], [16, 22], [17, 22], [17, 23], [18, 23], [19, 23],
    [19, 24], [20, 24], [20, 25], [20, 26], [20, 27], [20, 28], [20, 29], [21, 29],
    [21, 30], [22, 30], [22, 31], [23, 31], [24, 31], [25, 31], [26, 31], [26, 32],
    [26, 33], [26, 34], [27, 34], [28, 34], [28, 35], [29, 35], [30, 35], [31, 35],
    [32, 35], [33, 35],
  ] as const) {
    const t = tiles[tileIndex(size, x, y)];
    if (t && t.ground === 'grass') t.path = 'stone';
  }

  // Lower garden dirt terrace plaza
  for (const [x, y] of [
    [20, 25], [21, 25], [22, 25], [21, 26], [22, 26],
  ] as const) {
    const t = tiles[tileIndex(size, x, y)];
    if (t && t.ground === 'grass') t.path = 'dirt';
  }

  // Second lower-slope rice paddy patch for authentic countryside continuity
  for (let y = 30; y <= 33; y++) {
    for (let x = 18; x <= 20; x++) {
      const t = tiles[tileIndex(size, x, y)];
      if (t && t.ground === 'grass') {
        t.elev = 1;
        t.path = 'paddy';
      }
    }
  }

  const objects: PlacedObject[] = [
    // Landmark buildings (grammar-generated)
    { uid: uid(), id: 'shrine', tx: 8, ty: 7, variant: 0, facing: 0 },
    { uid: uid(), id: 'torii', tx: 10, ty: 12, variant: 0, facing: 0 },
    { uid: uid(), id: 'house', tx: 17, ty: 8, variant: 0, facing: 0 },
    { uid: uid(), id: 'kura', tx: 11, ty: 16, variant: 0, facing: 1 },
    { uid: uid(), id: 'watermill', tx: 14, ty: 12, variant: 0, facing: 0 },
    // Space-colonized sakura groves framing left & right slopes
    { uid: uid(), id: 'sakura', tx: 6, ty: 8, variant: 0, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 5, ty: 10, variant: 1, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 12, ty: 10, variant: 2, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 19, ty: 10, variant: 0, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 10, ty: 14, variant: 1, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 20, ty: 18, variant: 2, facing: 0 },
    // Dense layered Japanese cedar spires (variant 0) & sculpted cloud-pad pines (variant 1)
    { uid: uid(), id: 'pine', tx: 6, ty: 6, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 7, ty: 5, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 10, ty: 6, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 11, ty: 6, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 12, ty: 7, variant: 1, facing: 0 },
    { uid: uid(), id: 'pine', tx: 13, ty: 6, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 14, ty: 6, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 15, ty: 7, variant: 1, facing: 0 },
    { uid: uid(), id: 'pine', tx: 7, ty: 10, variant: 1, facing: 0 },
    { uid: uid(), id: 'pine', tx: 6, ty: 14, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 6, ty: 16, variant: 1, facing: 0 },
    // Maple & Bamboo grove beside paddy
    { uid: uid(), id: 'maple', tx: 6, ty: 12, variant: 0, facing: 0 },
    { uid: uid(), id: 'maple', tx: 16, ty: 19, variant: 1, facing: 0 },
    { uid: uid(), id: 'bamboo', tx: 6, ty: 18, variant: 0, facing: 0 },
    { uid: uid(), id: 'bamboo', tx: 6, ty: 19, variant: 1, facing: 0 },
    // Storytelling props: shrine lanterns, kitsune guardian, rice-paddy scarecrow, bridge & tea bench
    { uid: uid(), id: 'kitsune', tx: 9, ty: 9, variant: 0, facing: 0 },
    { uid: uid(), id: 'scarecrow', tx: 9, ty: 18, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 7, ty: 9, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 10, ty: 9, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 11, ty: 11, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 13, ty: 15, variant: 0, facing: 0 },
    { uid: uid(), id: 'paper_lantern', tx: 14, ty: 14, variant: 0, facing: 0 },
    { uid: uid(), id: 'lantern_string', tx: 14, ty: 17, variant: 0, facing: 0 },
    { uid: uid(), id: 'lantern_string', tx: 16, ty: 10, variant: 0, facing: 1 },
    { uid: uid(), id: 'banner', tx: 9, ty: 12, variant: 0, facing: 0 },
    { uid: uid(), id: 'banner', tx: 12, ty: 12, variant: 1, facing: 0 },
    { uid: uid(), id: 'well', tx: 17, ty: 11, variant: 0, facing: 0 },
    { uid: uid(), id: 'bench', tx: 16, ty: 17, variant: 0, facing: 0 },
    { uid: uid(), id: 'fence', tx: 11, ty: 19, variant: 0, facing: 0 },
    { uid: uid(), id: 'bridge', tx: 15, ty: 13, variant: 0, facing: 0 },
    { uid: uid(), id: 'rock', tx: 10, ty: 7, variant: 1, facing: 0 },
    { uid: uid(), id: 'rock', tx: 17, ty: 12, variant: 0, facing: 0 },
    { uid: uid(), id: 'rock', tx: 20, ty: 16, variant: 2, facing: 0 },
    { uid: uid(), id: 'bush', tx: 9, ty: 15, variant: 1, facing: 0 },
    { uid: uid(), id: 'bush', tx: 19, ty: 12, variant: 0, facing: 0 },
    { uid: uid(), id: 'bush', tx: 12, ty: 8, variant: 0, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 13, ty: 16, variant: 0, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 15, ty: 18, variant: 1, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 8, ty: 12, variant: 1, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 12, ty: 19, variant: 0, facing: 0 },
    // Extra upper-island storytelling accents
    { uid: uid(), id: 'sakura', tx: 18, ty: 6, variant: 1, facing: 0 },
    { uid: uid(), id: 'paper_lantern', tx: 11, ty: 13, variant: 0, facing: 0 },
    { uid: uid(), id: 'paper_lantern', tx: 16, ty: 14, variant: 0, facing: 0 },
    { uid: uid(), id: 'bench', tx: 13, ty: 14, variant: 1, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 19, ty: 11, variant: 1, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 16, ty: 16, variant: 0, facing: 0 },

    // Southern hillside village & glowing lantern gardens (fills mobile portrait to bottom)
    { uid: uid(), id: 'torii', tx: 18, ty: 23, variant: 0, facing: 0 },
    { uid: uid(), id: 'house', tx: 22, ty: 23, variant: 1, facing: 1 },
    { uid: uid(), id: 'kura', tx: 15, ty: 26, variant: 0, facing: 0 },
    { uid: uid(), id: 'house', tx: 29, ty: 28, variant: 0, facing: 0 },
    { uid: uid(), id: 'shrine', tx: 29, ty: 33, variant: 0, facing: 1 },
    { uid: uid(), id: 'torii', tx: 26, ty: 31, variant: 0, facing: 0 },
    { uid: uid(), id: 'kitsune', tx: 27, ty: 33, variant: 0, facing: 1 },
    { uid: uid(), id: 'scarecrow', tx: 19, ty: 31, variant: 0, facing: 0 },
    { uid: uid(), id: 'well', tx: 22, ty: 26, variant: 0, facing: 0 },
    { uid: uid(), id: 'bench', tx: 21, ty: 29, variant: 0, facing: 0 },
    { uid: uid(), id: 'bench', tx: 28, ty: 31, variant: 1, facing: 1 },

    // Warm lanterns & banners guiding the southern promenade
    { uid: uid(), id: 'lantern_string', tx: 16, ty: 22, variant: 0, facing: 0 },
    { uid: uid(), id: 'lantern_string', tx: 20, ty: 27, variant: 0, facing: 1 },
    { uid: uid(), id: 'lantern_string', tx: 24, ty: 31, variant: 0, facing: 0 },
    { uid: uid(), id: 'lantern_string', tx: 30, ty: 35, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 14, ty: 21, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 19, ty: 24, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 22, ty: 30, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 26, ty: 34, variant: 0, facing: 0 },
    { uid: uid(), id: 'stone_lantern', tx: 32, ty: 34, variant: 0, facing: 0 },
    { uid: uid(), id: 'paper_lantern', tx: 17, ty: 24, variant: 0, facing: 0 },
    { uid: uid(), id: 'paper_lantern', tx: 23, ty: 29, variant: 0, facing: 0 },
    { uid: uid(), id: 'paper_lantern', tx: 26, ty: 29, variant: 0, facing: 0 },
    { uid: uid(), id: 'paper_lantern', tx: 34, ty: 36, variant: 0, facing: 0 },
    { uid: uid(), id: 'banner', tx: 17, ty: 21, variant: 0, facing: 0 },
    { uid: uid(), id: 'banner', tx: 25, ty: 32, variant: 1, facing: 0 },
    { uid: uid(), id: 'fence', tx: 21, ty: 24, variant: 0, facing: 0 },
    { uid: uid(), id: 'fence', tx: 23, ty: 32, variant: 0, facing: 1 },

    // Lush sakura, maple, pine & bamboo framing the full southern peninsula
    { uid: uid(), id: 'sakura', tx: 12, ty: 23, variant: 0, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 17, ty: 20, variant: 2, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 24, ty: 22, variant: 1, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 21, ty: 28, variant: 0, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 27, ty: 26, variant: 2, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 16, ty: 30, variant: 1, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 32, ty: 31, variant: 0, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 28, ty: 38, variant: 2, facing: 0 },
    { uid: uid(), id: 'sakura', tx: 35, ty: 37, variant: 1, facing: 0 },
    { uid: uid(), id: 'maple', tx: 13, ty: 26, variant: 0, facing: 0 },
    { uid: uid(), id: 'maple', tx: 25, ty: 25, variant: 1, facing: 0 },
    { uid: uid(), id: 'maple', tx: 22, ty: 34, variant: 0, facing: 0 },
    { uid: uid(), id: 'maple', tx: 34, ty: 29, variant: 1, facing: 0 },
    { uid: uid(), id: 'maple', tx: 37, ty: 39, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 11, ty: 22, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 14, ty: 28, variant: 1, facing: 0 },
    { uid: uid(), id: 'pine', tx: 26, ty: 21, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 30, ty: 24, variant: 1, facing: 0 },
    { uid: uid(), id: 'pine', tx: 32, ty: 27, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 19, ty: 35, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 25, ty: 37, variant: 1, facing: 0 },
    { uid: uid(), id: 'pine', tx: 30, ty: 40, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 36, ty: 33, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 39, ty: 36, variant: 1, facing: 0 },
    { uid: uid(), id: 'pine', tx: 33, ty: 42, variant: 0, facing: 0 },
    { uid: uid(), id: 'pine', tx: 38, ty: 42, variant: 1, facing: 0 },
    { uid: uid(), id: 'bamboo', tx: 15, ty: 29, variant: 0, facing: 0 },
    { uid: uid(), id: 'bamboo', tx: 23, ty: 35, variant: 1, facing: 0 },
    { uid: uid(), id: 'bamboo', tx: 31, ty: 37, variant: 0, facing: 0 },
    { uid: uid(), id: 'bamboo', tx: 36, ty: 40, variant: 1, facing: 0 },

    // Rocks, bushes & wildflowers across southern meadow
    { uid: uid(), id: 'rock', tx: 19, ty: 27, variant: 1, facing: 0 },
    { uid: uid(), id: 'rock', tx: 26, ty: 27, variant: 0, facing: 0 },
    { uid: uid(), id: 'rock', tx: 24, ty: 34, variant: 2, facing: 0 },
    { uid: uid(), id: 'rock', tx: 35, ty: 35, variant: 1, facing: 0 },
    { uid: uid(), id: 'bush', tx: 15, ty: 24, variant: 0, facing: 0 },
    { uid: uid(), id: 'bush', tx: 23, ty: 27, variant: 1, facing: 0 },
    { uid: uid(), id: 'bush', tx: 29, ty: 26, variant: 0, facing: 0 },
    { uid: uid(), id: 'bush', tx: 27, ty: 36, variant: 1, facing: 0 },
    { uid: uid(), id: 'bush', tx: 33, ty: 38, variant: 0, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 18, ty: 25, variant: 0, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 21, ty: 27, variant: 1, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 27, ty: 30, variant: 0, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 29, ty: 36, variant: 1, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 24, ty: 38, variant: 0, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 34, ty: 34, variant: 1, facing: 0 },
    { uid: uid(), id: 'flowers', tx: 31, ty: 39, variant: 0, facing: 0 },
  ];

  return { size, tiles, objects };
}
