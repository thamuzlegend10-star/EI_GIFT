export type GroundType = 'water' | 'sand' | 'grass';
export type PathType = 'none' | 'stone' | 'dirt' | 'gravel' | 'paddy';

export interface TileData {
  ground: GroundType;
  elev: number; // 0 = water, 1..4 = terrace height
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
  popTimer?: number;
}

export interface WorldState {
  version: 1;
  size: number;
  tiles: TileData[];
  objects: PlacedObject[];
}

export const WORLD_SIZE = 28;
const SAVE_KEY = 'ei_gift_pixel_island_v1';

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
export function nextUid(): string {
  return `obj_${Date.now().toString(36)}_${uidCounter++}`;
}

export function createInitialWorld(): WorldState {
  const size = WORLD_SIZE;
  const cx = size / 2 - 0.5;
  const cy = size / 2 - 0.5;
  const tiles: TileData[] = new Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Domain-warped radial distance for an organic Japanese island silhouette
      const wx = x + (smoothNoise(x * 0.16, y * 0.16) - 0.5) * 4.2;
      const wy = y + (smoothNoise(x * 0.16 + 19, y * 0.16 + 7) - 0.5) * 4.2;
      const dist = Math.hypot((wx - cx) / 1.05, wy - cy);

      let ground: GroundType = 'water';
      let elev = 0;

      if (dist < 10.6) {
        if (dist > 9.1) {
          ground = 'sand';
          elev = 1;
        } else {
          ground = 'grass';
          elev = 1;
          // Raised back-left shrine terrace
          if (x >= 5 && x <= 14 && y >= 5 && y <= 13 && dist < 8.4) {
            elev = 2;
          }
          if (x >= 6 && x <= 11 && y >= 6 && y <= 10) {
            elev = 3;
          }
        }
      }

      // Cozy koi pond on right-center
      const pondDist = Math.hypot((x - 18.0) / 1.28, (y - 14.5) / 1.02);
      if (pondDist < 2.2) {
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

  // Smooth orthogonal winding stream connecting terrace spring -> koi pond
  const streamCoords: Array<[number, number]> = [
    [13, 11], [14, 11], [14, 12], [15, 12], [15, 13], [16, 13], [16, 14],
  ];
  for (const [x, y] of streamCoords) {
    const t = tiles[tileIndex(size, x, y)];
    if (t) {
      t.ground = 'water';
      t.elev = 0;
      t.path = 'none';
    }
  }

  // Remove isolated single-tile water specks inside land (keeps coastline designed)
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

  // Winding stone shrine path & sandy approach (kept dry except under bridge)
  const stoneCoords: Array<[number, number]> = [
    [9, 10], [9, 11], [10, 11], [10, 12], [11, 12], [11, 13], [12, 13],
    [12, 14], [12, 15], [13, 15], [14, 15], [14, 16], [14, 17], [14, 18],
    [14, 19], [14, 20], [15, 15], [15, 16], [16, 16],
  ];
  for (const [x, y] of stoneCoords) {
    const t = tiles[tileIndex(size, x, y)];
    if (t && t.ground !== 'water') t.path = 'stone';
  }

  // Rice paddies near bottom-left
  for (let y = 17; y <= 20; y++) {
    for (let x = 8; x <= 10; x++) {
      const t = tiles[tileIndex(size, x, y)];
      if (t && t.ground === 'grass') {
        t.elev = 1;
        t.path = 'paddy';
      }
    }
  }

  // Dirt garden path around tea house
  for (const [x, y] of [[15, 10], [16, 10], [17, 10], [16, 11]] as const) {
    const t = tiles[tileIndex(size, x, y)];
    if (t && t.ground === 'grass') t.path = 'dirt';
  }

  const objects: PlacedObject[] = [
    // Landmark buildings (every building rests cleanly on solid land)
    { uid: nextUid(), id: 'shrine', tx: 8, ty: 7, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'torii', tx: 10, ty: 12, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'house', tx: 16, ty: 8, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'kura', tx: 11, ty: 16, variant: 0, facing: 1 },
    { uid: nextUid(), id: 'watermill', tx: 13, ty: 13, variant: 0, facing: 0 },
    // Sakura grove
    { uid: nextUid(), id: 'sakura', tx: 6, ty: 7, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'sakura', tx: 12, ty: 7, variant: 1, facing: 0 },
    { uid: nextUid(), id: 'sakura', tx: 12, ty: 10, variant: 2, facing: 0 },
    { uid: nextUid(), id: 'sakura', tx: 18, ty: 10, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'sakura', tx: 10, ty: 14, variant: 1, facing: 0 },
    { uid: nextUid(), id: 'sakura', tx: 19, ty: 18, variant: 2, facing: 0 },
    // Maple, Pine, Bamboo
    { uid: nextUid(), id: 'maple', tx: 6, ty: 12, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'maple', tx: 16, ty: 19, variant: 1, facing: 0 },
    { uid: nextUid(), id: 'pine', tx: 7, ty: 10, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'pine', tx: 14, ty: 6, variant: 1, facing: 0 },
    { uid: nextUid(), id: 'pine', tx: 6, ty: 15, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'bamboo', tx: 7, ty: 18, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'bamboo', tx: 7, ty: 19, variant: 1, facing: 0 },
    // Details & lights (bridge sits squarely across the stream at 15,13)
    { uid: nextUid(), id: 'stone_lantern', tx: 11, ty: 11, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'stone_lantern', tx: 13, ty: 14, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'paper_lantern', tx: 15, ty: 14, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'lantern_string', tx: 14, ty: 17, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'banner', tx: 9, ty: 12, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'banner', tx: 12, ty: 12, variant: 1, facing: 0 },
    { uid: nextUid(), id: 'well', tx: 17, ty: 11, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'bench', tx: 16, ty: 17, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'bridge', tx: 15, ty: 13, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'rock', tx: 17, ty: 12, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'rock', tx: 20, ty: 15, variant: 2, facing: 0 },
    { uid: nextUid(), id: 'bush', tx: 9, ty: 15, variant: 1, facing: 0 },
    { uid: nextUid(), id: 'bush', tx: 19, ty: 12, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'flowers', tx: 13, ty: 16, variant: 0, facing: 0 },
    { uid: nextUid(), id: 'flowers', tx: 15, ty: 18, variant: 1, facing: 0 },
  ];

  return { version: 1, size, tiles, objects };
}

export function cloneWorld(w: WorldState): WorldState {
  return {
    version: 1,
    size: w.size,
    tiles: w.tiles.map((t) => ({ ...t })),
    objects: w.objects.map((o) => ({ ...o })),
  };
}

export function loadWorld(): WorldState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialWorld();
    const parsed = JSON.parse(raw) as WorldState;
    if (
      parsed &&
      parsed.version === 1 &&
      parsed.size === WORLD_SIZE &&
      Array.isArray(parsed.tiles) &&
      Array.isArray(parsed.objects)
    ) {
      return parsed;
    }
  } catch {
    // ignore corrupt save
  }
  return createInitialWorld();
}

export function saveWorld(world: WorldState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(world));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSavedWorld() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
