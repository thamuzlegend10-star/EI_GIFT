import {
  RAMPS,
  type Season,
  type TimeOfDay,
  type Weather,
  bayerThreshold,
  getGrassRamp,
  getPaddyColor,
  getTimeGrade,
} from './palette';
import { ITEM_MAP, type SpriteCanvas, getSprite } from './sprites';
import {
  PADDY_BOUNDS,
  type PlacedObject,
  type TileData,
  type WorldState,
  createInitialWorld,
  tileIndex,
} from './world';

export const TILE_W = 32;
export const TILE_H = 16;
export const ELEV_H = 8;

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'petal' | 'firefly' | 'rain' | 'snow' | 'butterfly' | 'smoke' | 'splash';
  color: string;
  phase: number;
  depth: number;
  settled?: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  color: string;
}

interface Koi {
  x: number;
  y: number;
  ang: number;
  speed: number;
  body: string;
  spot: string;
  phase: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

interface WaterLantern {
  tx: number;
  ty: number;
  phase: number;
}

interface LilyPad {
  tx: number;
  ty: number;
  bloom: boolean;
  phase: number;
}

interface DrizzleDrop {
  u: number;
  v: number;
  speed: number;
  near: boolean;
}

interface Bird {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  phase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface PaddyClump {
  wx: number;
  wy: number;
  tx: number;
  ty: number;
  phase: number;
  tall: number;
}

interface CachedObj {
  wx: number;
  wy: number;
  tx: number;
  ty: number;
  isWatermill: boolean;
  frames: SpriteCanvas[];
}

interface StaticLight {
  lx: number;
  ly: number;
  gy: number;
  r: number;
  br: number;
}

function hashP(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

export interface IslandEngineOptions {
  ambient?: boolean;
  time?: TimeOfDay;
  season?: Season;
  weather?: Weather;
}

export class IslandEngine {
  private displayCanvas: HTMLCanvasElement;
  private displayCtx: CanvasRenderingContext2D;
  private buffer: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private skyCanvas: HTMLCanvasElement;
  private terrainCanvas: HTMLCanvasElement;
  private lightCanvas: HTMLCanvasElement;
  private sunbeamCanvas: HTMLCanvasElement;
  private cloudCanvas: HTMLCanvasElement;
  private glowSprite: HTMLCanvasElement;
  private bounceSprite: HTMLCanvasElement;

  private terrainOriginX = 0;
  private terrainOriginY = 0;
  private terrainDirty = true;
  private skyDirty = true;

  private world: WorldState;
  private sortedObjects: PlacedObject[];
  private stars: Array<[number, number, number]> = [];
  private shimmerTiles: Array<[number, number, number, number, boolean]> = [];
  private pondTiles: Array<[number, number, number, number]> = [];
  private grassTufts: Array<[number, number, number, number, string]> = [];
  private paddyClumps: PaddyClump[] = [];
  private cachedObjects: CachedObj[] = [];
  private staticLights: StaticLight[] = [];

  private zoom = 3; // integer 2..5
  private isPortrait = false;
  private horizonY = 75;
  private camX = 0;
  private camY = 0;
  private timeOfDay: TimeOfDay = 'noon';
  private season: Season = 'spring';
  private weather: Weather = 'clear';
  private ambient: boolean;

  private pointerDown = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private kois: Koi[] = [];
  private waterLanterns: WaterLantern[] = [];
  private lilyPads: LilyPad[] = [];
  private drizzle: DrizzleDrop[] = [];
  private birds: Bird[] = [];
  private shootingStar: ShootingStar | null = null;
  private smokeTimer = 0;
  private nextLightning = 7;
  private flashAlpha = 0;
  private nextStar = 4.5;

  private rafId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private resizeTimers: number[] = [];
  private lastTs = 0;
  private elapsed = 0;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, opts: IslandEngineOptions = {}) {
    this.ambient = Boolean(opts.ambient);
    if (opts.time) this.timeOfDay = opts.time;
    if (opts.season) this.season = opts.season;
    if (opts.weather) this.weather = opts.weather;
    this.displayCanvas = canvas;
    this.displayCtx = canvas.getContext('2d', { alpha: false })!;
    this.displayCtx.imageSmoothingEnabled = false;

    this.buffer = document.createElement('canvas');
    this.ctx = this.buffer.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingEnabled = false;

    this.skyCanvas = document.createElement('canvas');
    this.terrainCanvas = document.createElement('canvas');
    this.lightCanvas = document.createElement('canvas');
    this.sunbeamCanvas = document.createElement('canvas');
    this.cloudCanvas = this.buildCloudPattern();
    this.glowSprite = this.buildRadialGlow(56, [
      [0, 'rgba(255, 226, 152, 0.44)'],
      [0.36, 'rgba(255, 184, 96, 0.2)'],
      [0.72, 'rgba(232, 128, 66, 0.05)'],
      [1, 'rgba(232, 128, 66, 0)'],
    ]);
    this.bounceSprite = this.buildRadialGlow(48, [
      [0, 'rgba(255, 200, 118, 0.28)'],
      [0.5, 'rgba(240, 152, 82, 0.1)'],
      [1, 'rgba(240, 152, 82, 0)'],
    ]);

    this.world = createInitialWorld();
    this.sortedObjects = [...this.world.objects].sort(
      (a, b) => a.tx + a.ty - (b.tx + b.ty) || a.tx - b.tx
    );

    this.terrainOriginX = (this.world.size * TILE_W) / 2;
    this.terrainOriginY = 48;
    this.terrainCanvas.width = this.world.size * TILE_W;
    this.terrainCanvas.height = this.world.size * TILE_H + 96;

    for (let i = 0; i < 54; i++) {
      const sx = ((i * 73 + 19) % 100) / 100;
      const sy = ((i * 41 + 7) % 100) / 100;
      this.stars.push([sx, sy, i % 6 === 0 ? 2 : 1]);
    }

    // Frame the full curated shrine/stream/bridge/paddy diorama right away
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    this.zoom = this.ambient ? (w >= 1400 && h >= 840 ? 3 : 2) : w < 640 ? 2 : 3;
    this.camX = 0;
    this.camY = (this.world.size * TILE_H) / 2 - 18;

    this.initAmbientLife();
    this.resize();
    this.bindEvents();

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private buildRadialGlow(size: number, stops: Array<[number, string]>): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    for (const [pos, col] of stops) grad.addColorStop(pos, col);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  private buildCloudPattern(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 120;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        const v =
          Math.sin(x * 0.08 + Math.cos(y * 0.09) * 1.4) *
          Math.cos(y * 0.075 - Math.sin(x * 0.05));
        const i = (y * c.width + x) * 4;
        if (v > 0.24 && bayerThreshold(x, y) < (v - 0.24) * 1.35) {
          img.data[i] = 16;
          img.data[i + 1] = 22;
          img.data[i + 2] = 46;
          img.data[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  private initAmbientLife() {
    this.kois = [
      { x: 17.8, y: 15.0, ang: 0.4, speed: 0.44, body: '#E85A3C', spot: '#FAF0DC', phase: 0.2, cx: 18.2, cy: 15.2, rx: 1.2, ry: 0.95 },
      { x: 18.6, y: 15.5, ang: 2.3, speed: 0.35, body: '#FAF0DC', spot: '#E85A3C', phase: 1.7, cx: 18.2, cy: 15.2, rx: 1.2, ry: 0.95 },
      { x: 17.5, y: 15.6, ang: -1.1, speed: 0.4, body: '#F0A848', spot: '#FFF8E2', phase: 3.1, cx: 18.2, cy: 15.2, rx: 1.2, ry: 0.95 },
      { x: 18.9, y: 14.9, ang: 1.5, speed: 0.31, body: '#D94436', spot: '#FAF0DC', phase: 4.5, cx: 18.2, cy: 15.2, rx: 1.2, ry: 0.95 },
      { x: 18.3, y: 15.2, ang: -2.4, speed: 0.38, body: '#FFF4DC', spot: '#F0A848', phase: 5.2, cx: 18.2, cy: 15.2, rx: 1.2, ry: 0.95 },
      // Southern lantern pond koi
      { x: 24.0, y: 28.4, ang: 0.6, speed: 0.36, body: '#E85A3C', spot: '#FAF0DC', phase: 0.9, cx: 24.5, cy: 28.5, rx: 1.75, ry: 1.3 },
      { x: 25.1, y: 28.8, ang: 2.5, speed: 0.32, body: '#FFF4DC', spot: '#E85A3C', phase: 2.6, cx: 24.5, cy: 28.5, rx: 1.75, ry: 1.3 },
      { x: 24.4, y: 27.9, ang: -1.4, speed: 0.4, body: '#F0A848', spot: '#FFF8E2', phase: 4.1, cx: 24.5, cy: 28.5, rx: 1.75, ry: 1.3 },
    ];
    this.waterLanterns = [
      { tx: 17.6, ty: 15.1, phase: 0.3 },
      { tx: 18.8, ty: 15.6, phase: 2.1 },
      { tx: 23.7, ty: 28.1, phase: 1.2 },
      { tx: 24.8, ty: 28.8, phase: 3.4 },
      { tx: 25.4, ty: 27.9, phase: 5.0 },
    ];
    this.lilyPads = [
      { tx: 17.4, ty: 15.7, bloom: true, phase: 0.4 },
      { tx: 18.9, ty: 14.7, bloom: false, phase: 1.8 },
      { tx: 18.1, ty: 15.9, bloom: true, phase: 3.2 },
      { tx: 23.4, ty: 29.0, bloom: true, phase: 0.9 },
      { tx: 24.6, ty: 27.6, bloom: false, phase: 2.4 },
      { tx: 25.8, ty: 28.9, bloom: true, phase: 4.0 },
      { tx: 23.9, ty: 28.4, bloom: false, phase: 5.1 },
    ];
    this.birds = Array.from({ length: 5 }, (_, i) => ({
      x: -180 + i * 90,
      y: 65 + i * 24,
      z: 62 + (i % 2) * 16,
      vx: 14 + (i % 3) * 3.5,
      vy: 3.5 + (i % 2) * 2,
      phase: i * 1.3,
    }));
    // Soft normalized screen-space drizzle (spans full viewport on both mobile & laptop)
    this.drizzle = Array.from({ length: 42 }, (_, i) => {
      const near = i % 3 === 0;
      return {
        u: ((i * 61 + 17) % 100) / 100,
        v: ((i * 37 + 9) % 100) / 100,
        speed: near ? 0.56 + (i % 4) * 0.05 : 0.34 + (i % 3) * 0.04,
        near,
      };
    });
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleFullscreenResize);
    document.addEventListener('fullscreenchange', this.handleFullscreenResize);
    if (!this.ambient) {
      window.visualViewport?.addEventListener('resize', this.handleResize);
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.displayCanvas);
    }
    if (this.ambient) return;
    window.addEventListener('keydown', this.handleKey);
    this.displayCanvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.displayCanvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  destroy() {
    this.destroyed = true;
    window.cancelAnimationFrame(this.rafId);
    for (const id of this.resizeTimers) window.clearTimeout(id);
    this.resizeTimers = [];
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleFullscreenResize);
    document.removeEventListener('fullscreenchange', this.handleFullscreenResize);
    if (!this.ambient) {
      window.visualViewport?.removeEventListener('resize', this.handleResize);
    }
    if (this.ambient) return;
    window.removeEventListener('keydown', this.handleKey);
    this.displayCanvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.displayCanvas.removeEventListener('wheel', this.handleWheel);
  }

  private handleResize = () => this.resize(false);

  // Fullscreen exit can settle asynchronously and blank Chromium 2D buffers.
  private handleFullscreenResize = () => {
    this.resize(true);
    for (const delay of [120, 360]) {
      this.resizeTimers.push(
        window.setTimeout(() => {
          if (!this.destroyed) this.resize(true);
        }, delay)
      );
    }
  };

  resize(force = false) {
    const rawW = this.displayCanvas.clientWidth || window.innerWidth;
    const rawH = this.displayCanvas.clientHeight || window.innerHeight;
    const w = Math.round(rawW);
    const h = Math.round(rawH);
    if (w <= 0 || h <= 0) return;

    // Ignore mobile URL-bar height jitter during scroll so the background ratio never jumps
    if (
      !force &&
      this.ambient &&
      this.displayCanvas.width === w &&
      this.displayCanvas.height > 0 &&
      Math.abs(this.displayCanvas.height - h) <= 120
    ) {
      return;
    }

    const nextPortrait = this.ambient && h > w;
    const nextZoom = this.ambient ? (nextPortrait ? 1 : w >= 1400 && h >= 840 ? 3 : 2) : this.zoom;
    const dpr = nextPortrait ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const dispW = Math.round(w * dpr);
    const dispH = Math.round(h * dpr);
    // On portrait phones, fit full ~452px width and extend the terraced cape down to the bottom edge
    const nextBw = nextPortrait
      ? 452
      : Math.max(120, Math.ceil(w / nextZoom) + 2);
    const nextBh = nextPortrait
      ? Math.max(320, Math.min(1120, Math.round(452 * (h / w))))
      : Math.max(80, Math.ceil(h / nextZoom) + 2);
    const changed =
      this.displayCanvas.width !== dispW ||
      this.displayCanvas.height !== dispH ||
      this.isPortrait !== nextPortrait ||
      this.zoom !== nextZoom ||
      this.buffer.width !== nextBw ||
      this.buffer.height !== nextBh;

    if (changed || force) {
      this.isPortrait = nextPortrait;
      this.zoom = nextZoom;
      if (this.displayCanvas.width !== dispW) this.displayCanvas.width = dispW;
      if (this.displayCanvas.height !== dispH) this.displayCanvas.height = dispH;
      this.displayCtx.imageSmoothingEnabled = false;
      if (this.buffer.width !== nextBw || this.buffer.height !== nextBh) {
        this.buffer.width = nextBw;
        this.buffer.height = nextBh;
        this.skyDirty = true;
      }
      this.ctx.imageSmoothingEnabled = false;
      if (this.ambient) {
        if (this.isPortrait) {
          this.camX = -4;
          this.camY = 258;
        } else {
          this.camX = this.buffer.width < 320 ? 18 : -18;
          this.camY = this.buffer.height < 260 ? 158 : this.buffer.height > 380 ? 166 : 172;
        }
        const oy = Math.floor(this.buffer.height / 2) - Math.floor(this.camY);
        const targetHorizon = this.isPortrait
          ? Math.max(96, Math.min(Math.round(this.buffer.height * 0.38), oy + 52))
          : Math.round(this.buffer.height * 0.25);
        if (this.horizonY !== targetHorizon) {
          this.horizonY = targetHorizon;
          this.skyDirty = true;
        }
      } else {
        this.horizonY = Math.round(this.buffer.height * 0.25);
      }
      this.lastTs = performance.now();
      this.renderWorld();
      this.blitToScreen();
    }
  }

  private handleKey = (e: KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') {
      this.zoom = Math.min(5, this.zoom + 1);
      this.resize();
    }
    if (e.key === '-' || e.key === '_') {
      this.zoom = Math.max(2, this.zoom - 1);
      this.resize();
    }
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    const next = Math.max(2, Math.min(5, this.zoom + (e.deltaY < 0 ? 1 : -1)));
    if (next !== this.zoom) {
      this.zoom = next;
      this.resize();
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDown = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.pointerDown) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.camX = Math.max(-220, Math.min(220, this.camX - dx / this.zoom));
    this.camY = Math.max(96, Math.min(340, this.camY - dy / this.zoom));
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerUp = () => {
    this.pointerDown = false;
  };

  private tileToWorld(tx: number, ty: number, elev = 0): [number, number] {
    return [(tx - ty) * (TILE_W / 2), (tx + ty) * (TILE_H / 2) - elev * ELEV_H];
  }

  private updateAmbient(dt: number) {
    const isRain = this.weather === 'rain';
    const isSnow = this.weather === 'snow' || this.season === 'winter';
    const isWindy = this.weather === 'windy';
    const wind = isWindy ? 32 : isRain ? -24 : 11;

    // Gentle farmhouse chimney smoke puffs
    this.smokeTimer += dt;
    if (this.smokeTimer > (isWindy ? 0.28 : 0.44)) {
      this.smokeTimer = 0;
      const size = this.world.size;
      for (const obj of this.sortedObjects) {
        if (obj.id !== 'house') continue;
        const tile = this.world.tiles[tileIndex(size, obj.tx, obj.ty)];
        if (!tile) continue;
        const [wx, wy] = this.tileToWorld(obj.tx, obj.ty, tile.elev);
        this.particles.push({
          x: wx + (obj.facing % 2 === 1 ? -14 : 14),
          y: wy - 33,
          z: 0,
          vx: (isWindy ? 15 : 4) + (Math.random() - 0.5) * 3,
          vy: -14 - Math.random() * 5,
          vz: 0,
          life: 0,
          maxLife: 2.8 + Math.random() * 0.8,
          kind: 'smoke',
          color: '#EAE5DF',
          phase: Math.random() * Math.PI * 2,
          depth: 1,
        });
      }
    }

    // Occasional night & dusk shooting star
    if ((this.timeOfDay === 'night' || this.timeOfDay === 'dusk') && !isRain) {
      if (this.shootingStar) {
        this.shootingStar.life += dt;
        this.shootingStar.x += this.shootingStar.vx * dt;
        this.shootingStar.y += this.shootingStar.vy * dt;
        if (this.shootingStar.life >= this.shootingStar.maxLife) this.shootingStar = null;
      } else {
        this.nextStar -= dt;
        if (this.nextStar <= 0) {
          this.nextStar = 5 + Math.random() * 6;
          this.shootingStar = {
            x: 0.08 + Math.random() * 0.48,
            y: 0.03 + Math.random() * 0.09,
            vx: 0.34,
            vy: 0.1,
            life: 0,
            maxLife: 0.85,
          };
        }
      }
    } else {
      this.shootingStar = null;
    }

    // Distant lightning glow during heavy rain
    if (isRain) {
      this.nextLightning -= dt;
      if (this.nextLightning <= 0) {
        this.nextLightning = 6 + Math.random() * 11;
        this.flashAlpha = 0.22;
      }
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.15);
    } else {
      this.flashAlpha = 0;
    }

    const isMobile = this.isPortrait || this.buffer.width < 320;
    const spawnSpanX = this.isPortrait ? this.buffer.width + 20 : isMobile ? this.buffer.width + 60 : 460;
    const maxP = isRain ? (isMobile ? 95 : 190) : isSnow ? (isMobile ? 80 : 155) : isMobile ? 64 : 96;
    if (this.particles.length < maxP) {
      // Multi-depth sakura petals / autumn maple leaves spawned across visible viewport
      if ((this.season === 'spring' || this.season === 'autumn') && !isRain) {
        if (Math.random() < (isWindy ? 0.88 : 0.62)) {
          const depth = Math.random() < 0.32 ? 0 : Math.random() < 0.75 ? 1 : 2;
          this.particles.push({
            x: (Math.random() - 0.5) * spawnSpanX + this.camX - (isWindy ? 75 : 0),
            y: this.isPortrait
              ? 80 + Math.random() * 620
              : this.camY - 120 + Math.random() * 230,
            z: 50 + Math.random() * 34,
            vx: wind + Math.random() * 9,
            vy: 5 + Math.random() * 6,
            vz: -(8.5 + depth * 2.4 + Math.random() * 4.5),
            life: 0,
            maxLife: 7.0,
            kind: 'petal',
            color:
              this.season === 'spring'
                ? RAMPS.sakura[depth === 2 ? 4 : 3]
                : RAMPS.maple[depth === 2 ? 4 : 3],
            phase: Math.random() * Math.PI * 2,
            depth,
          });
        }
      }

      // Spring/summer daytime butterflies
      if (
        (this.season === 'spring' || this.season === 'summer') &&
        (this.timeOfDay === 'noon' || this.timeOfDay === 'dawn') &&
        !isRain &&
        Math.random() < 0.035
      ) {
        this.particles.push({
          x: (Math.random() - 0.5) * 200,
          y: 120 + Math.random() * 140,
          z: 9 + Math.random() * 16,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 10,
          vz: 0,
          life: 0,
          maxLife: 4.8,
          kind: 'butterfly',
          color: Math.random() > 0.5 ? RAMPS.paper[1] : RAMPS.sakura[3],
          phase: Math.random() * 6,
          depth: 1,
        });
      }

      // Golden glowing fireflies at dusk & night (covering full hillside on portrait mobile)
      if ((this.timeOfDay === 'night' || this.timeOfDay === 'dusk') && !isRain) {
        if (Math.random() < 0.48) {
          this.particles.push({
            x: this.camX + (Math.random() - 0.5) * (this.isPortrait ? 410 : isMobile ? 210 : 320),
            y: this.isPortrait ? 110 + Math.random() * 580 : 110 + Math.random() * 240,
            z: 6 + Math.random() * 24,
            vx: (Math.random() - 0.5) * 9,
            vy: (Math.random() - 0.5) * 5,
            vz: 1.5,
            life: 0,
            maxLife: 4.8,
            kind: 'firefly',
            color: '#FFE999',
            phase: Math.random() * Math.PI * 2,
            depth: 2,
          });
        }
      }

      // Layered diagonal rain streaks + splashes + pond/paddy ripples
      if (isRain) {
        for (let k = 0; k < 5; k++) {
          const depth = k % 3;
          this.particles.push({
            x: this.camX + (Math.random() - 0.5) * 480 + 40,
            y: this.camY - 140 + Math.random() * 250,
            z: 64 + Math.random() * 32,
            vx: -36 - depth * 12,
            vy: 30 + depth * 10,
            vz: -(135 + depth * 35),
            life: 0,
            maxLife: 0.72,
            kind: 'rain',
            color: depth === 2 ? '#E2F6FA' : depth === 1 ? '#B8E0E8' : '#7BA8BC',
            phase: depth,
            depth,
          });
        }
        if (this.ripples.length < 32 && Math.random() < 0.65) {
          const inPaddy = Math.random() < 0.35;
          const rx = inPaddy ? 7.3 + Math.random() * 3.4 : 16.8 + Math.random() * 2.8;
          const ry = inPaddy ? 17.3 + Math.random() * 3.4 : 13.8 + Math.random() * 2.8;
          const [wx, wy] = this.tileToWorld(rx, ry, inPaddy ? 1 : 0);
          this.ripples.push({
            x: wx,
            y: wy + 7,
            age: 0,
            maxAge: 0.72 + Math.random() * 0.32,
            color: '#D8F2EC',
          });
        }
      }

      // Multi-depth snowfall with sparkling crystals
      if (isSnow) {
        for (let k = 0; k < 3; k++) {
          if (Math.random() > 0.6) continue;
          const depth = Math.random() < 0.4 ? 0 : Math.random() < 0.8 ? 1 : 2;
          this.particles.push({
            x: this.camX + (Math.random() - 0.5) * 460 - 20,
            y: this.camY - 140 + Math.random() * 250,
            z: 66 + Math.random() * 24,
            vx: 5 + depth * 4 + (isWindy ? 14 : 0),
            vy: 6 + depth * 3,
            vz: -(10 + depth * 5 + Math.random() * 4),
            life: 0,
            maxLife: 5.8,
            kind: 'snow',
            color: depth === 2 ? '#FFFFFF' : depth === 1 ? RAMPS.snow[2] : RAMPS.snow[1],
            phase: Math.random() * Math.PI * 2,
            depth,
          });
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.kind === 'rain' && p.z <= 0) {
        if (this.particles.length < maxP + 18) {
          this.particles.push({
            x: p.x,
            y: p.y,
            z: 1,
            vx: (Math.random() - 0.5) * 16,
            vy: (Math.random() - 0.5) * 4,
            vz: 14,
            life: 0,
            maxLife: 0.16,
            kind: 'splash',
            color: '#E2F6FA',
            phase: 0,
            depth: p.depth,
          });
        }
        const last = this.particles.pop()!;
        if (i < this.particles.length) this.particles[i] = last;
        continue;
      }
      // Petals settle gently on the ground for ~1s before fading
      if (p.kind === 'petal' && p.z <= 0) {
        p.z = 0;
        p.settled = (p.settled ?? 0) + dt;
        if (p.settled > 1.1) {
          const last = this.particles.pop()!;
          if (i < this.particles.length) this.particles[i] = last;
        }
        continue;
      }
      if (p.life >= p.maxLife || (p.kind !== 'smoke' && p.kind !== 'butterfly' && p.z < 0)) {
        const last = this.particles.pop()!;
        if (i < this.particles.length) this.particles[i] = last;
        continue;
      }
      if (p.kind === 'butterfly') {
        p.vx += Math.sin(this.elapsed * 4 + p.phase) * 26 * dt;
        p.vy += Math.cos(this.elapsed * 3.1 + p.phase) * 13 * dt;
        p.z += Math.sin(this.elapsed * 5 + p.phase) * 7 * dt;
      } else if (p.kind === 'smoke') {
        p.x += (p.vx + Math.sin(this.elapsed * 1.5 + p.phase) * 5) * dt;
        p.y += p.vy * dt;
      } else {
        p.x +=
          p.vx * dt +
          (p.kind === 'petal' || p.kind === 'snow'
            ? Math.sin(this.elapsed * (p.kind === 'snow' ? 1.8 : 2.6) + p.phase) *
              (p.depth === 2 ? 0.52 : 0.25)
            : 0);
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.kind === 'splash') p.vz -= 52 * dt;
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].age += dt;
      if (this.ripples[i].age >= this.ripples[i].maxAge) {
        const last = this.ripples.pop()!;
        if (i < this.ripples.length) this.ripples[i] = last;
      }
    }

    // Smooth steering koi animation across both upper and lower ponds
    for (const k of this.kois) {
      k.ang += Math.sin(this.elapsed * 0.95 + k.phase) * dt * 0.72;
      const nx = k.x + Math.cos(k.ang) * k.speed * dt;
      const ny = k.y + Math.sin(k.ang) * k.speed * dt;
      if (Math.hypot((nx - k.cx) / k.rx, (ny - k.cy) / k.ry) < 1.38) {
        k.x = nx;
        k.y = ny;
      } else {
        k.ang += Math.PI * 0.58;
      }
      if (Math.random() < 0.015 && this.ripples.length < 36) {
        const [kx, ky] = this.tileToWorld(k.x, k.y, 0);
        this.ripples.push({ x: kx, y: ky + 7, age: 0, maxAge: 1.0, color: RAMPS.water[4] });
      }
    }

    // Gentle background drizzle (zero allocation, wraps cleanly across screen)
    if (!isRain && !isSnow) {
      const dropCount = isMobile ? 28 : this.drizzle.length;
      for (let i = 0; i < dropCount; i++) {
        const d = this.drizzle[i];
        d.u -= d.speed * 0.14 * dt;
        d.v += d.speed * dt;
        if (d.v > 1.03) {
          d.v -= 1.06;
          d.u = Math.random();
        }
        if (d.u < -0.03) d.u += 1.06;
      }
      if (this.ripples.length < 36 && Math.random() < 0.18) {
        const pick = Math.random();
        const rx = pick < 0.4 ? 17.0 + Math.random() * 2.6 : pick < 0.8 ? 23.0 + Math.random() * 3.0 : 7.4 + Math.random() * 3.2;
        const ry = pick < 0.4 ? 14.0 + Math.random() * 2.6 : pick < 0.8 ? 27.3 + Math.random() * 2.4 : 17.4 + Math.random() * 3.0;
        const [wx, wy] = this.tileToWorld(rx, ry, pick >= 0.8 ? 1 : 0);
        this.ripples.push({ x: wx, y: wy + 7, age: 0, maxAge: 0.9, color: '#D8ECF2' });
      }
    }

    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x > 260) {
        b.x = -260;
        b.y = 75 + Math.random() * 145;
      }
    }
  }

  private drawDiamondTo(c: CanvasRenderingContext2D, wx: number, wy: number, color: string) {
    c.fillStyle = color;
    const x = Math.round(wx);
    const y = Math.round(wy);
    for (let dy = 0; dy < TILE_H; dy++) {
      const half = dy < TILE_H / 2 ? (dy + 1) * 2 : (TILE_H - dy) * 2;
      c.fillRect(x - half, y + dy, half * 2, 1);
    }
  }

  private drawTileSideFaces(
    c: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    leftH: number,
    rightH: number,
    leftCol: string,
    rightCol: string,
    lipCol: string,
    strataL: string,
    strataR: string,
    baseContact: string
  ) {
    const x = Math.round(wx);
    const y = Math.round(wy);

    if (leftH > 0) {
      for (let dx = -TILE_W / 2; dx < 0; dx++) {
        const topY = y + TILE_H / 2 + Math.floor(((dx + TILE_W / 2) * (TILE_H / 2)) / (TILE_W / 2));
        c.fillStyle = leftCol;
        c.fillRect(x + dx, topY, 1, leftH);
        if (leftH >= 7) {
          c.fillStyle = strataL;
          c.fillRect(x + dx, topY + 4, 1, 2);
        }
        c.fillStyle = lipCol;
        c.fillRect(x + dx, topY, 1, Math.min(2, leftH));
        c.fillStyle = baseContact;
        c.fillRect(x + dx, topY + leftH - 1, 1, 1);
      }
    }
    if (rightH > 0) {
      for (let dx = 0; dx < TILE_W / 2; dx++) {
        const topY = y + TILE_H - Math.floor((dx * (TILE_H / 2)) / (TILE_W / 2));
        c.fillStyle = rightCol;
        c.fillRect(x + dx, topY, 1, rightH);
        if (rightH >= 7) {
          c.fillStyle = strataR;
          c.fillRect(x + dx, topY + 4, 1, 2);
        }
        c.fillStyle = lipCol;
        c.fillRect(x + dx, topY, 1, 1);
        c.fillStyle = baseContact;
        c.fillRect(x + dx, topY + rightH - 1, 1, 1);
      }
    }
  }

  private bakeSkyAndLight() {
    const bw = this.buffer.width;
    const bh = this.buffer.height;
    const grade = getTimeGrade(this.timeOfDay);

    this.skyCanvas.width = bw;
    this.skyCanvas.height = bh;
    const c = this.skyCanvas.getContext('2d', { alpha: false })!;
    c.imageSmoothingEnabled = false;

    const horizonY = this.horizonY;
    const gradBandH = Math.min(horizonY, this.isPortrait ? 320 : horizonY);
    const gradStartY = horizonY - gradBandH;

    // 1. Multi-stop 4x4 Bayer-dithered sky gradient (solid zenith band above on tall portrait screens)
    const stops = [grade.skyTop, grade.skyMid, grade.skyBottom, grade.horizonBand];
    if (gradStartY > 0) {
      c.fillStyle = grade.skyTop;
      c.fillRect(0, 0, bw, gradStartY);
    }
    for (let y = gradStartY; y < horizonY; y++) {
      const t = ((y - gradStartY) / Math.max(1, gradBandH - 1)) * (stops.length - 1);
      const idx = Math.min(stops.length - 2, Math.floor(t));
      const frac = t - idx;
      for (let x = 0; x < bw; x++) {
        c.fillStyle = bayerThreshold(x, y) < frac ? stops[idx + 1] : stops[idx];
        c.fillRect(x, y, 1, 1);
      }
    }

    // 2. Pixel sun or crescent moon with radial Bayer-dithered halo
    const sunX = Math.round(bw * grade.sunFracX);
    const sunY = this.isPortrait
      ? Math.max(32, horizonY - Math.round(gradBandH * 0.24))
      : Math.round(bh * grade.sunFracY);
    const sunR = this.timeOfDay === 'noon' ? 9 : 11;
    const haloR = sunR * 3;
    for (let y = Math.max(0, sunY - haloR); y < Math.min(horizonY, sunY + haloR); y++) {
      for (let x = Math.max(0, sunX - haloR); x < Math.min(bw, sunX + haloR); x++) {
        const d = Math.hypot(x - sunX, y - sunY);
        if (d <= sunR) {
          if (grade.crescent && Math.hypot(x - (sunX - 4), y - (sunY - 1)) <= sunR - 1) continue;
          c.fillStyle = grade.sunColor;
          c.fillRect(x, y, 1, 1);
        } else if (d <= haloR) {
          const f = 1 - (d - sunR) / (haloR - sunR);
          if (bayerThreshold(x, y) < f * f * 0.65) {
            c.fillStyle = grade.sunHalo;
            c.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    // 3. Soft horizon clouds
    const cloudCol = this.timeOfDay === 'night' ? '#2A3F68' : grade.horizonBand;
    for (const [cxF, cyF, rw, rh] of [
      [0.34, 0.13, 18, 4],
      [0.64, 0.16, 22, 5],
      [0.86, 0.1, 14, 3],
    ] as const) {
      const cx = Math.round(bw * cxF);
      const cy = this.isPortrait
        ? Math.max(24, horizonY - Math.round((0.29 - cyF) * 420))
        : Math.round(bh * cyF);
      c.fillStyle = cloudCol;
      for (let dy = -rh; dy <= rh; dy++) {
        const span = Math.round(rw * Math.sqrt(Math.max(0, 1 - (dy / (rh + 0.5)) ** 2)));
        c.fillRect(cx - span, cy + dy, span * 2, 1);
      }
    }

    // 4. Distant Japanese archipelago mountain silhouette
    c.fillStyle = grade.horizonMountain;
    for (let x = 0; x < bw; x++) {
      const ridge =
        Math.abs(Math.sin(x * 0.021 + 0.7)) * 8 +
        Math.abs(Math.sin(x * 0.053 + 2.1)) * 4 +
        1;
      const h = Math.round(ridge);
      c.fillRect(x, horizonY - h, 1, h);
    }

    // 5. Seamless ocean base fade below horizon
    const oceanFadeH = Math.min(140, Math.round(bh * 0.14));
    for (let y = horizonY; y < bh; y++) {
      const d = y - horizonY;
      if (d < oceanFadeH) {
        const frac = d / oceanFadeH;
        const cTop = this.timeOfDay === 'night' ? grade.horizonMountain : RAMPS.water[1];
        for (let x = 0; x < bw; x++) {
          c.fillStyle = bayerThreshold(x, y) < frac ? grade.oceanDeep : cTop;
          c.fillRect(x, y, 1, 1);
        }
      } else {
        c.fillStyle = grade.oceanDeep;
        c.fillRect(0, y, bw, 1);
      }
    }

    // 6. Sun/moon shimmer reflection path on the distant sea
    for (let dy = 2; dy < Math.min(28, bh - horizonY); dy += 2) {
      const spread = 6 + Math.floor(dy * 0.55);
      const y = horizonY + dy;
      c.fillStyle = dy < 10 ? grade.sunColor : grade.sunHalo;
      for (let x = sunX - spread; x <= sunX + spread; x += 3) {
        if ((x + dy) % 5 < 2) c.fillRect(x, y, 2, 1);
      }
    }

    // 7. Diagonal light wash, soft atmospheric horizon mist & cinematic vignette
    this.lightCanvas.width = bw;
    this.lightCanvas.height = bh;
    const lc = this.lightCanvas.getContext('2d')!;
    const grad = lc.createLinearGradient(0, 0, bw, bh);
    grad.addColorStop(0, grade.sunWash);
    grad.addColorStop(0.45, 'rgba(255,255,255,0)');
    grad.addColorStop(1, grade.shadowWash);
    lc.globalAlpha = Math.max(grade.sunWashAlpha, grade.shadowWashAlpha);
    lc.fillStyle = grad;
    lc.fillRect(0, 0, bw, bh);

    // Horizon mist band
    lc.globalAlpha = this.weather === 'rain' ? 0.24 : this.weather === 'snow' ? 0.22 : 0.11;
    const mist = lc.createLinearGradient(0, horizonY - 12, 0, horizonY + 28);
    mist.addColorStop(0, 'rgba(255,255,255,0)');
    mist.addColorStop(0.48, this.weather === 'rain' ? '#95AEC2' : this.weather === 'snow' ? '#DCE6F2' : grade.horizonBand);
    mist.addColorStop(1, 'rgba(255,255,255,0)');
    lc.fillStyle = mist;
    lc.fillRect(0, horizonY - 12, bw, 40);

    // Cinematic radial vignette framing the diorama
    const vig = lc.createRadialGradient(
      bw / 2,
      bh * 0.52,
      Math.min(bw, bh) * 0.32,
      bw / 2,
      bh * 0.52,
      Math.hypot(bw, bh) * 0.58
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, this.timeOfDay === 'night' ? 'rgba(4,7,18,0.48)' : 'rgba(12,18,28,0.24)');
    lc.globalAlpha = 1;
    lc.fillStyle = vig;
    lc.fillRect(0, 0, bw, bh);

    // Pre-baked soft volumetric sunbeams (drawn in one pass with source-over)
    this.sunbeamCanvas.width = bw + 80;
    this.sunbeamCanvas.height = bh;
    const sc = this.sunbeamCanvas.getContext('2d')!;
    sc.clearRect(0, 0, this.sunbeamCanvas.width, bh);
    if (this.weather !== 'rain' && this.weather !== 'snow' && this.season !== 'winter' && this.timeOfDay !== 'night') {
      const baseAlpha = this.timeOfDay === 'dusk' ? 0.075 : this.timeOfDay === 'dawn' ? 0.065 : 0.045;
      const sx = Math.round(bw * grade.sunFracX) + 40;
      const beamTop = this.isPortrait ? Math.max(0, horizonY - 260) : 0;
      const beamBot = this.isPortrait ? Math.min(bh, horizonY + 340) : bh;
      const bGrad = sc.createLinearGradient(0, beamTop, 0, beamBot);
      bGrad.addColorStop(0, 'rgba(255,220,170,0)');
      bGrad.addColorStop(0.32, grade.sunColor);
      bGrad.addColorStop(0.75, grade.sunColor);
      bGrad.addColorStop(1, 'rgba(255,220,170,0)');
      sc.fillStyle = bGrad;
      sc.globalAlpha = this.isPortrait ? baseAlpha * 0.65 : baseAlpha;
      for (const [off, w] of [
        [-28, 22],
        [36, 30],
        [108, 24],
      ] as const) {
        sc.beginPath();
        sc.moveTo(sx + off, beamTop);
        sc.lineTo(sx + off + w, beamTop);
        sc.lineTo(sx + off + w + 130, beamBot);
        sc.lineTo(sx + off + 88, beamBot);
        sc.closePath();
        sc.fill();
      }
      sc.globalAlpha = 1;
    }

    this.skyDirty = false;
  }

  private bakeTerrain() {
    const size = this.world.size;
    const c = this.terrainCanvas.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, this.terrainCanvas.width, this.terrainCanvas.height);

    const isSnow = this.season === 'winter' || this.weather === 'snow';
    const isRain = this.weather === 'rain';
    const grass = getGrassRamp(isSnow ? 'winter' : this.season);

    const waterDist = new Int16Array(size * size);
    const queue: number[] = [];
    for (let i = 0; i < size * size; i++) {
      if (this.world.tiles[i].ground !== 'water') {
        waterDist[i] = 0;
        queue.push(i);
      } else {
        waterDist[i] = 99;
      }
    }
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const cx = cur % size;
      const cy = (cur / size) | 0;
      const nd = waterDist[cur] + 1;
      if (nd > 5) continue;
      for (const [nx, ny] of [
        [cx - 1, cy],
        [cx + 1, cy],
        [cx, cy - 1],
        [cx, cy + 1],
      ] as const) {
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const ni = tileIndex(size, nx, ny);
        if (waterDist[ni] > nd) {
          waterDist[ni] = nd;
          queue.push(ni);
        }
      }
    }

    this.shimmerTiles = [];
    this.pondTiles = [];
    this.grassTufts = [];
    this.paddyClumps = [];

    c.save();
    c.translate(this.terrainOriginX, this.terrainOriginY);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = tileIndex(size, x, y);
        const t: TileData = this.world.tiles[idx];
        const [wx, wy] = this.tileToWorld(x, y, t.elev);

        if (t.ground === 'water') {
          const d = waterDist[idx];
          const isPond =
            Math.hypot((x - 18.2) / 1.35, (y - 15.2) / 1.15) < 2.5 ||
            Math.hypot((x - 24.5) / 1.9, (y - 28.5) / 1.45) < 2.2;
          if (d >= 4 && !isPond) continue;

          // Deep refractive pond/stream bed tinted by shore depth
          const col = d === 1 ? RAMPS.water[2] : RAMPS.water[1];

          if (d >= 2 && !isPond) {
            const density = d === 2 ? 0.78 : 0.34;
            c.fillStyle = col;
            const ix = Math.round(wx);
            const iy = Math.round(wy);
            for (let dy = 0; dy < TILE_H; dy++) {
              const half = dy < TILE_H / 2 ? (dy + 1) * 2 : (TILE_H - dy) * 2;
              for (let dx = -half; dx < half; dx++) {
                if (bayerThreshold(ix + dx, iy + dy) < density) {
                  c.fillRect(ix + dx, iy + dy, 1, 1);
                }
              }
            }
          } else {
            this.drawDiamondTo(c, wx, wy, col);
          }

          if (isPond || (x === 15 && y >= 10 && y <= 14)) {
            this.pondTiles.push([x, y, wx, wy]);
          }
          if (d === 1 || (d <= 2 && (x + y) % 2 === 0)) {
            this.shimmerTiles.push([x, y, wx, wy, d === 1]);
          }
          continue;
        }

        // Neighbor-aware cliff heights with earth strata & overhanging rims
        const fl = y + 1 < size ? this.world.tiles[tileIndex(size, x, y + 1)] : null;
        const fr = x + 1 < size ? this.world.tiles[tileIndex(size, x + 1, y)] : null;
        const leftElev = fl ? fl.elev : 0;
        const rightElev = fr ? fr.elev : 0;
        const leftDrop = t.elev > leftElev ? (t.elev - leftElev) * ELEV_H + (leftElev === 0 ? 2 : 0) : 0;
        const rightDrop = t.elev > rightElev ? (t.elev - rightElev) * ELEV_H + (rightElev === 0 ? 2 : 0) : 0;

        this.drawTileSideFaces(
          c,
          wx,
          wy,
          leftDrop,
          rightDrop,
          t.ground === 'sand' ? RAMPS.sand[1] : RAMPS.earth[2],
          t.ground === 'sand' ? RAMPS.sand[0] : RAMPS.earth[1],
          t.ground === 'sand' ? (isSnow ? RAMPS.snow[2] : RAMPS.sand[2]) : isSnow ? RAMPS.snow[2] : grass[1],
          t.ground === 'sand' ? RAMPS.sand[0] : RAMPS.earth[1],
          t.ground === 'sand' ? '#805D3F' : RAMPS.earth[0],
          t.elev === 1 && (leftElev === 0 || rightElev === 0) ? RAMPS.water[0] : RAMPS.earth[0]
        );

        // Continuous world-space organic meadow (zero diamond tile grid!)
        if (t.ground === 'grass' && t.path === 'none') {
          const ix = Math.round(wx);
          const iy = Math.round(wy);
          for (let dy = 0; dy < TILE_H; dy++) {
            const half = dy < TILE_H / 2 ? (dy + 1) * 2 : (TILE_H - dy) * 2;
            const py = iy + dy;
            for (let dx = -half; dx < half; dx++) {
              const px = ix + dx;
              const n =
                Math.sin(px * 0.042 + Math.cos(py * 0.055) * 1.4) *
                  Math.cos(py * 0.068 - Math.sin(px * 0.036) * 1.1) +
                Math.sin((px + py) * 0.025) * 0.35;
              const val = n + bayerThreshold(px, py) * 0.28 - 0.14;
              c.fillStyle = val > 0.42 ? grass[3] : val < -0.46 ? grass[1] : grass[2];
              c.fillRect(px, py, 1, 1);
            }
          }
        } else if (t.path === 'paddy') {
          // --- REDESIGNED FLOODED TERRACED RICE PADDY (bund dikes + sky-mirroring water + organic rice rows) ---
          const waterCol =
            isSnow
              ? '#8DA4BC'
              : this.timeOfDay === 'dawn'
              ? '#7C8598'
              : this.timeOfDay === 'dusk'
              ? '#746880'
              : this.timeOfDay === 'night'
              ? '#1C3552'
              : getPaddyColor(this.season, 0);

          this.drawDiamondTo(c, wx, wy, waterCol);

          // Sky-reflection sheen & instanced organic rice clusters (bund dikes drawn in pass 2)
          const ix = Math.round(wx);
          const iy = Math.round(wy);
          c.fillStyle = isSnow ? RAMPS.snow[2] : this.timeOfDay === 'dusk' ? '#C48A7C' : '#6FAEC2';
          c.globalAlpha = 0.26;
          for (let dy = 3; dy < TILE_H - 3; dy += 4) {
            const half = dy < TILE_H / 2 ? dy * 2 - 2 : (TILE_H - dy) * 2 - 2;
            if (half > 2) c.fillRect(ix - half + 2, iy + dy, half * 2 - 4, 1);
          }
          c.globalAlpha = 1;

          // Instanced organic rice plant clusters offset irregularly (never stiff grid!)
          for (let ci = 0; ci < 7; ci++) {
            const h1 = hashP(x * 13 + ci * 7, y * 17 + ci * 5);
            const h2 = hashP(y * 19 + ci * 11, x * 23 + ci * 3);
            const ox = (h1 - 0.5) * 18;
            const oy = (h2 - 0.5) * 8;
            if (Math.abs(ox) / 14 + Math.abs(oy) / 7 <= 0.85) {
              this.paddyClumps.push({
                wx: wx + ox,
                wy: wy + 7 + oy,
                tx: x,
                ty: y,
                phase: h1 * Math.PI * 2,
                tall: h2 > 0.5 ? 5 : 4,
              });
            }
          }
        } else {
          const topCol =
            t.ground === 'sand'
              ? isSnow ? RAMPS.snow[2] : RAMPS.sand[2]
              : t.path === 'stone'
              ? RAMPS.stone[2]
              : RAMPS.sand[0];
          this.drawDiamondTo(c, wx, wy, topCol);

          if (t.ground === 'sand') {
            const ix = Math.round(wx);
            const iy = Math.round(wy);
            c.fillStyle = isSnow ? RAMPS.snow[1] : RAMPS.sand[1];
            for (let dy = 0; dy < TILE_H; dy++) {
              const half = dy < TILE_H / 2 ? (dy + 1) * 2 : (TILE_H - dy) * 2;
              const py = iy + dy;
              for (let dx = -half; dx < half; dx++) {
                const px = ix + dx;
                if (Math.sin(px * 0.09) * Math.cos(py * 0.11) + bayerThreshold(px, py) * 0.2 > 0.48) {
                  c.fillRect(px, py, 1, 1);
                }
              }
            }
          }
        }

        // Raised cliff sunlit rim highlight
        if (leftElev < t.elev) {
          c.fillStyle = t.ground === 'sand' ? '#F5DEB0' : isSnow ? RAMPS.snow[2] : grass[4];
          for (let dx = -TILE_W / 2 + 2; dx < 0; dx += 2) {
            const ey = wy + TILE_H / 2 + Math.floor(((dx + TILE_W / 2) * (TILE_H / 2)) / (TILE_W / 2)) - 1;
            c.fillRect(Math.round(wx + dx), Math.round(ey), 2, 1);
          }
        }

        // Instanced PBR stone pavers, puddles, pebbles & wild meadow dots
        if (t.path === 'stone') {
          c.fillStyle = RAMPS.stone[1];
          c.fillRect(Math.round(wx - 4), Math.round(wy + 5), 2, 1);
          c.fillRect(Math.round(wx + 2), Math.round(wy + 8), 3, 1);
          c.fillRect(Math.round(wx - 1), Math.round(wy + 11), 2, 1);
          c.fillStyle = isSnow ? RAMPS.snow[2] : RAMPS.stone[3];
          c.fillRect(Math.round(wx - 5), Math.round(wy + 4), 2, 1);
          c.fillRect(Math.round(wx + 3), Math.round(wy + 7), 2, 1);
          if (isRain && t.seed > 0.58) {
            c.fillStyle = RAMPS.water[2];
            c.fillRect(Math.round(wx - 3), Math.round(wy + 8), 6, 2);
            c.fillStyle = '#D4EFF5';
            c.fillRect(Math.round(wx - 2), Math.round(wy + 8), 2, 1);
          }
        } else if (t.ground === 'sand' && t.seed > 0.72) {
          c.fillStyle = RAMPS.sand[0];
          c.fillRect(Math.round(wx - 3), Math.round(wy + 7), 1, 1);
          c.fillRect(Math.round(wx + 4), Math.round(wy + 9), 1, 1);
          c.fillStyle = '#F7E7C8';
          c.fillRect(Math.round(wx + 1), Math.round(wy + 6), 1, 1);
        } else if (t.ground === 'grass' && t.path === 'none') {
          if (isRain && t.seed > 0.85) {
            c.fillStyle = RAMPS.water[1];
            c.fillRect(Math.round(wx - 4), Math.round(wy + 7), 6, 3);
            c.fillStyle = RAMPS.water[3];
            c.fillRect(Math.round(wx - 2), Math.round(wy + 8), 2, 1);
          } else if (t.seed > 0.7) {
            this.grassTufts.push([x, y, wx, wy, isSnow ? RAMPS.snow[2] : grass[4]]);
          } else if (!isSnow && t.seed < 0.09) {
            c.fillStyle =
              this.season === 'spring'
                ? RAMPS.sakura[3]
                : this.season === 'autumn'
                ? RAMPS.maple[3]
                : RAMPS.paper[1];
            c.fillRect(Math.round(wx - 2), Math.round(wy + 7), 1, 1);
            c.fillRect(Math.round(wx + 3), Math.round(wy + 9), 1, 1);
          }
        }

        // Subtle Ambient Occlusion strip along base of taller northern terraces
        const bl = y > 0 ? this.world.tiles[tileIndex(size, x, y - 1)] : null;
        if (bl && bl.elev > t.elev) {
          c.fillStyle = 'rgba(18, 24, 44, 0.28)';
          c.fillRect(Math.round(wx - 9), Math.round(wy + 1), 18, 3);
        }
      }
    }

    // Pass 2: Crisp 2:1 isometric rice paddy bund dikes, sluice gate & scarecrow mound
    const bundTop = isSnow ? RAMPS.snow[2] : grass[3];
    const bundSide = isSnow ? RAMPS.snow[1] : RAMPS.earth[2];
    const bundAO = '#1B2D2A';
    const drawBundEdge = (x0: number, y0: number, x1: number, y1: number, withAO: boolean) => {
      for (let s = 0; s <= 16; s++) {
        const px = Math.round(x0 + ((x1 - x0) * s) / 16);
        const py = Math.round(y0 + ((y1 - y0) * s) / 16);
        if (withAO) {
          c.fillStyle = bundAO;
          c.fillRect(px, py + 1, 2, 1);
        }
        c.fillStyle = bundSide;
        c.fillRect(px, py - 1, 2, 2);
        c.fillStyle = bundTop;
        c.fillRect(px, py - 2, 2, 1);
      }
    };
    for (let y = PADDY_BOUNDS.y0; y <= PADDY_BOUNDS.y1; y++) {
      for (let x = PADDY_BOUNDS.x0; x <= PADDY_BOUNDS.x1; x++) {
        const [wx, wy] = this.tileToWorld(x, y, 1);
        const ix = Math.round(wx);
        const iy = Math.round(wy);
        if (x === PADDY_BOUNDS.x0) drawBundEdge(ix, iy, ix - 16, iy + 8, true);
        if (y === PADDY_BOUNDS.y0) drawBundEdge(ix, iy, ix + 16, iy + 8, true);
        if (y === PADDY_BOUNDS.y1) drawBundEdge(ix - 16, iy + 8, ix, iy + 16, false);
        if (x === PADDY_BOUNDS.x1) drawBundEdge(ix + 16, iy + 8, ix, iy + 16, false);
        if (y === 18) drawBundEdge(ix - 16, iy + 8, ix, iy + 16, true);
        if (x === 8 && y <= 18) drawBundEdge(ix + 16, iy + 8, ix, iy + 16, true);
        if (x === 9 && y === 18) {
          c.fillStyle = bundAO;
          c.fillRect(ix - 4, iy + 9, 9, 2);
          c.fillStyle = bundSide;
          c.fillRect(ix - 4, iy + 7, 8, 2);
          c.fillStyle = bundTop;
          c.fillRect(ix - 3, iy + 6, 6, 2);
        }
        if (x === PADDY_BOUNDS.x1 && y === 18) {
          c.fillStyle = RAMPS.wood[1];
          c.fillRect(ix + 7, iy + 8, 4, 5);
          c.fillStyle = RAMPS.water[4];
          c.fillRect(ix + 8, iy + 11, 2, 2);
        }
      }
    }

    // Charming pond lily pads + lotus blooms
    for (const [lx, ly, bloom] of [
      [17.6, 15.0, true],
      [19.0, 15.5, false],
      [18.3, 16.0, true],
      [17.2, 15.8, false],
    ] as const) {
      const [px, py] = this.tileToWorld(lx, ly, 0);
      c.fillStyle = isSnow ? RAMPS.pine[0] : RAMPS.grass[1];
      c.fillRect(Math.round(px - 2), Math.round(py + 6), 5, 3);
      c.fillStyle = isSnow ? RAMPS.snow[2] : RAMPS.grass[3];
      c.fillRect(Math.round(px - 1), Math.round(py + 6), 3, 2);
      c.fillStyle = RAMPS.water[1];
      c.fillRect(Math.round(px + 2), Math.round(py + 7), 1, 1);
      if (bloom && !isSnow) {
        c.fillStyle = RAMPS.sakura[3];
        c.fillRect(Math.round(px), Math.round(py + 5), 2, 2);
        c.fillStyle = RAMPS.paper[2];
        c.fillRect(Math.round(px), Math.round(py + 5), 1, 1);
      }
    }

    // Pre-bake static object soft shadows + cache sprite frames & light pools once
    const grade = getTimeGrade(this.timeOfDay);
    const shOffX = this.timeOfDay === 'dawn' ? 6 : this.timeOfDay === 'dusk' ? 7 : this.timeOfDay === 'night' ? 3 : 4;
    const shOffY = this.timeOfDay === 'noon' ? 1 : 2;
    c.fillStyle = this.timeOfDay === 'night' ? 'rgba(6, 10, 24, 0.36)' : 'rgba(18, 28, 44, 0.24)';

    this.cachedObjects = [];
    this.staticLights = [];
    for (let i = 0; i < this.sortedObjects.length; i++) {
      const obj = this.sortedObjects[i];
      const def = ITEM_MAP[obj.id];
      const tile = this.world.tiles[tileIndex(size, obj.tx, obj.ty)];
      if (!tile) continue;
      const [wx, wy] = this.tileToWorld(obj.tx, obj.ty, tile.elev);

      if (def && def.shadowRx > 0) {
        c.beginPath();
        c.ellipse(wx + shOffX, wy + TILE_H / 2 + shOffY, def.shadowRx, def.shadowRy, 0, 0, Math.PI * 2);
        c.fill();
      }

      const frameCount = obj.id === 'watermill' ? 8 : def && def.frames > 1 ? 4 : 1;
      const frames: SpriteCanvas[] = new Array(frameCount);
      for (let f = 0; f < frameCount; f++) {
        frames[f] = getSprite(obj.id, this.season, grade.lightsOn, obj.variant, obj.facing, f, isSnow, isRain);
      }
      this.cachedObjects.push({
        wx,
        wy,
        tx: obj.tx,
        ty: obj.ty,
        isWatermill: obj.id === 'watermill',
        frames,
      });

      if (grade.lightsOn && def?.emitsLight) {
        this.staticLights.push({
          lx: wx + (def.lightOffsetX ?? 0) * (obj.facing % 2 === 1 ? -1 : 1),
          ly: wy + (def.lightOffsetY ?? -6),
          gy: wy + TILE_H / 2,
          r: def.lightRadius ?? 20,
          br: def.groundBounce ?? 12,
        });
      }
    }

    c.restore();
    this.terrainDirty = false;
  }

  private renderWorld() {
    if (this.skyDirty) this.bakeSkyAndLight();
    if (this.terrainDirty) this.bakeTerrain();

    const c = this.ctx;
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    const bw = this.buffer.width;
    const bh = this.buffer.height;
    const grade = getTimeGrade(this.timeOfDay);
    const isSnow = this.season === 'winter' || this.weather === 'snow';
    const isRain = this.weather === 'rain';

    // 1. Pre-baked Bayer sky, sun/moon, horizon mountains, and seamless ocean
    c.drawImage(this.skyCanvas, 0, 0);

    // 2. Twinkling stars & shooting star
    if (grade.stars && !isRain) {
      const starMaxY = Math.max(24, this.horizonY - 16);
      c.fillStyle = '#FFF9E8';
      for (let i = 0; i < this.stars.length; i++) {
        const [sx, sy, sz] = this.stars[i];
        if (Math.sin(this.elapsed * 2.2 + i * 1.7) > -0.25) {
          c.fillRect(Math.round(sx * bw), Math.round(sy * starMaxY), sz, sz);
        }
      }
      if (this.shootingStar) {
        const s = this.shootingStar;
        const hx = Math.round(s.x * bw);
        const hy = Math.round(s.y * bh);
        for (let k = 0; k < 10; k++) {
          c.globalAlpha = (1 - k / 10) * (1 - s.life / s.maxLife);
          c.fillRect(hx - k * 2, hy - Math.round(k * 0.65), k < 2 ? 2 : 1, 1);
        }
        c.globalAlpha = 1;
      }
    }

    // Whole-pixel camera offset
    const ox = Math.floor(bw / 2) - Math.floor(this.camX);
    const oy = Math.floor(bh / 2) - Math.floor(this.camY);

    c.save();
    c.translate(ox, oy);

    // 3. Static baked island terrain (single drawImage!)
    c.drawImage(this.terrainCanvas, -this.terrainOriginX, -this.terrainOriginY);

    const shimmerFrame = Math.floor(this.elapsed * 3) % 4;
    const windPhase = this.elapsed * (this.weather === 'windy' ? 4.4 : 2.1);

    // 4. Animated refractive water caustics in the koi pond & millstream (single alpha state)
    c.fillStyle = this.timeOfDay === 'night' ? '#4F89A6' : RAMPS.water[3];
    c.globalAlpha = 0.34;
    for (let i = 0; i < this.pondTiles.length; i++) {
      const [x, y, wx, wy] = this.pondTiles[i];
      const p1 = Math.sin(this.elapsed * 2.2 + x * 1.1 + y * 0.7);
      const p2 = Math.cos(this.elapsed * 1.7 - x * 0.8 + y * 1.3);
      c.fillRect(Math.round(wx - 5 + p1 * 3), Math.round(wy + 6 + p2 * 2), 4, 1);
      c.fillRect(Math.round(wx + 2 - p2 * 3), Math.round(wy + 9 - p1 * 1.5), 3, 1);
    }
    c.globalAlpha = 1;

    // 5. Animated shoreline lapping foam & open-sea glints
    c.fillStyle = RAMPS.water[4];
    for (let i = 0; i < this.shimmerTiles.length; i++) {
      const [x, y, wx, wy, adjLand] = this.shimmerTiles[i];
      if (adjLand) {
        if ((shimmerFrame + x + y) % 3 === 0) {
          c.fillRect(Math.round(wx - 5), Math.round(wy + 6), 4, 1);
          c.fillRect(Math.round(wx + 2), Math.round(wy + 9), 5, 1);
        }
      } else if ((x + y + shimmerFrame) % 6 === 0) {
        c.fillRect(Math.round(wx - 2), Math.round(wy + 7), 4, 1);
      }
    }

    // 6. Batched waving rice paddy clumps (3 fillStyle passes instead of hundreds)
    const paddyStem = isSnow ? RAMPS.snow[1] : this.season === 'autumn' ? '#C49A3E' : this.season === 'summer' ? '#6EA84B' : '#7CB55A';
    const paddyTip = isSnow ? RAMPS.snow[2] : this.season === 'autumn' ? '#F5CE62' : this.season === 'summer' ? '#A4D168' : '#AEDB78';
    const paddyRoot = isSnow ? '#5B7088' : '#26463B';
    const nPaddy = this.paddyClumps.length;
    c.fillStyle = paddyRoot;
    for (let i = 0; i < nPaddy; i++) {
      const pc = this.paddyClumps[i];
      c.fillRect(Math.round(pc.wx) - 1, Math.round(pc.wy) + 1, 3, 1);
    }
    c.fillStyle = paddyStem;
    for (let i = 0; i < nPaddy; i++) {
      const pc = this.paddyClumps[i];
      const px = Math.round(pc.wx);
      const py = Math.round(pc.wy);
      c.fillRect(px - 1, py - 1, 1, 2);
      c.fillRect(px, py - 2, 1, 3);
      c.fillRect(px + 1, py - 1, 1, 2);
    }
    c.fillStyle = paddyTip;
    const isAutumn = this.season === 'autumn' && !isSnow;
    for (let i = 0; i < nPaddy; i++) {
      const pc = this.paddyClumps[i];
      const gust = Math.sin(windPhase + pc.tx * 0.65 + pc.ty * 0.45 + pc.phase * 0.35);
      const bend = gust > 0.35 ? 2 : gust < -0.55 ? -1 : gust > -0.1 ? 1 : 0;
      const px = Math.round(pc.wx);
      const py = Math.round(pc.wy);
      c.fillRect(px - 1 + bend, py - 3, 1, 2);
      c.fillRect(px + bend, py - pc.tall, 1, 2);
      c.fillRect(px + 1 + bend, py - 2, 1, 1);
      if (isAutumn) c.fillRect(px + bend + 1, py - pc.tall + 1, 1, 1);
    }

    // 7. Batched 3-blade windy meadow grass tufts
    c.fillStyle = 'rgba(20, 42, 34, 0.35)';
    for (let i = 0; i < this.grassTufts.length; i++) {
      const [, , wx, wy] = this.grassTufts[i];
      c.fillRect(Math.round(wx) - 1, Math.round(wy + 9), 4, 1);
    }
    if (this.grassTufts.length > 0) {
      c.fillStyle = this.grassTufts[0][4];
      for (let i = 0; i < this.grassTufts.length; i++) {
        const [x, y, wx, wy] = this.grassTufts[i];
        const sway = Math.sin(windPhase + x * 0.5 + y * 0.4) > 0.25 ? 1 : 0;
        const gx = Math.round(wx);
        const gy = Math.round(wy + 8);
        c.fillRect(gx - 1, gy, 1, 1);
        c.fillRect(gx - 2 + sway, gy - 1, 1, 1);
        c.fillRect(gx + 1, gy, 1, 1);
        c.fillRect(gx + 1 + sway, gy - 2, 1, 2);
        c.fillRect(gx + 3, gy, 1, 1);
      }
    }

    // 8. Expanding pond & paddy ripples
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      const frac = r.age / r.maxAge;
      const rad = Math.round(1 + frac * 5);
      c.fillStyle = r.color;
      c.globalAlpha = (1 - frac) * 0.65;
      const rx = Math.round(r.x);
      const ry = Math.round(r.y);
      c.fillRect(rx - rad, ry, 1, 1);
      c.fillRect(rx + rad, ry, 1, 1);
      if (rad >= 2) {
        c.fillRect(rx - 1, ry - Math.max(1, rad >> 1), 2, 1);
        c.fillRect(rx - 1, ry + Math.max(1, rad >> 1), 2, 1);
      }
    }
    c.globalAlpha = 1;

    // 9. Multi-segment refractive koi animation (shadow offset underneath + wagging tail!)
    for (const k of this.kois) {
      const [kx, ky] = this.tileToWorld(k.x, k.y, 0);
      const dx = Math.cos(k.ang);
      const dy = Math.sin(k.ang) * 0.5;
      const wag = Math.sin(this.elapsed * 9.5 + k.phase) * 0.9;
      // Offset submerged shadow
      c.fillStyle = 'rgba(10, 26, 36, 0.42)';
      c.fillRect(Math.round(kx + 1), Math.round(ky + 9), 4, 2);
      // Tail segment (wags perpendicular to travel)
      c.fillStyle = k.body;
      c.fillRect(Math.round(kx - dx * 3 - dy * wag), Math.round(ky + 7 - dy * 3 + dx * wag * 0.6), 2, 1);
      // Mid torso
      c.fillRect(Math.round(kx - dx), Math.round(ky + 7 - dy), 2, 2);
      // Head + contrast kohaku spot
      c.fillRect(Math.round(kx + dx), Math.round(ky + 7 + dy), 2, 2);
      c.fillStyle = k.spot;
      c.fillRect(Math.round(kx), Math.round(ky + 7), 1, 1);
    }

    // 9b. Pond lily pads & pink lotus blossoms
    for (const lp of this.lilyPads) {
      const [lx, ly] = this.tileToWorld(lp.tx, lp.ty, 0);
      const bob = Math.round(Math.sin(this.elapsed * 1.4 + lp.phase) * 0.55);
      const px = Math.round(lx);
      const py = Math.round(ly + 7 + bob);
      c.fillStyle = '#1E4638';
      c.fillRect(px - 2, py, 5, 2);
      c.fillStyle = '#4B8E5C';
      c.fillRect(px - 2, py - 1, 4, 2);
      c.fillStyle = '#78B572';
      c.fillRect(px - 1, py - 1, 2, 1);
      if (lp.bloom) {
        c.fillStyle = '#F09BB0';
        c.fillRect(px, py - 2, 2, 2);
        c.fillStyle = '#FFE4EC';
        c.fillRect(px, py - 2, 1, 1);
      }
    }

    // 9c. Floating glowing paper water lanterns (toro nagashi) with golden reflections
    if (this.timeOfDay === 'dusk' || this.timeOfDay === 'night') {
      for (const wl of this.waterLanterns) {
        const [lx, ly] = this.tileToWorld(wl.tx, wl.ty, 0);
        const drift = Math.sin(this.elapsed * 0.85 + wl.phase) * 2.2;
        const bob = Math.sin(this.elapsed * 1.8 + wl.phase) * 0.6;
        const px = Math.round(lx + drift);
        const py = Math.round(ly + 6 + bob);
        // Shimmering water reflection streak underneath
        c.fillStyle = 'rgba(245, 186, 114, 0.38)';
        c.fillRect(px - 1, py + 3, 4, 1);
        c.fillStyle = 'rgba(245, 186, 114, 0.2)';
        c.fillRect(px, py + 5, 2, 2);
        // Wooden base + warm glowing paper box
        c.fillStyle = '#4A2E26';
        c.fillRect(px - 1, py + 1, 4, 1);
        c.fillStyle = '#FFE2A0';
        c.fillRect(px, py - 2, 2, 3);
        c.fillStyle = '#FFF9E8';
        c.fillRect(px, py - 1, 1, 1);
      }
    }

    // 10-11. Depth-sorted cached sprites (shadows pre-baked into terrainCanvas!)
    const millFrame = ((Math.floor(this.elapsed * 6) % 8) + 8) % 8;
    for (let i = 0; i < this.cachedObjects.length; i++) {
      const co = this.cachedObjects[i];
      const fc = co.frames.length;
      const idx =
        fc === 1
          ? 0
          : co.isWatermill
          ? millFrame % fc
          : Math.floor((windPhase + co.tx * 0.45 + co.ty * 0.35) * 1.4) & 3;
      const sp = co.frames[idx] ?? co.frames[0];
      c.drawImage(
        sp.canvas,
        Math.round(co.wx - sp.anchorX),
        Math.round(co.wy + TILE_H / 2 - sp.anchorY)
      );
    }

    // 12. Multi-depth particles (petals, smoke, butterflies, rain, splashes, snow, fireflies)
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const px = Math.round(p.x);
      const py = Math.round(p.y - p.z);
      c.fillStyle = p.color;
      if (p.kind === 'rain') {
        const len = 4 + p.depth * 2;
        c.globalAlpha = p.depth === 0 ? 0.35 : p.depth === 1 ? 0.65 : 0.9;
        for (let s = 0; s < len; s++) c.fillRect(px - (s >> 1), py + s, 1, 1);
        c.globalAlpha = 1;
      } else if (p.kind === 'splash') {
        c.globalAlpha = 1 - p.life / p.maxLife;
        c.fillRect(px, py, 1, 1);
        c.globalAlpha = 1;
      } else if (p.kind === 'snow') {
        c.globalAlpha = p.depth === 0 ? 0.45 : p.depth === 1 ? 0.78 : 1;
        if (p.depth === 2) {
          c.fillRect(px - 1, py, 3, 1);
          c.fillRect(px, py - 1, 1, 3);
        } else {
          c.fillRect(px, py, p.depth === 1 ? 2 : 1, p.depth === 1 ? 2 : 1);
        }
        c.globalAlpha = 1;
      } else if (p.kind === 'smoke') {
        const frac = p.life / p.maxLife;
        const sz = frac > 0.5 ? 4 : frac > 0.25 ? 3 : 2;
        c.globalAlpha = (1 - frac) * 0.42;
        c.fillRect(px - (sz >> 1), py, sz, sz - 1);
        c.globalAlpha = 1;
      } else if (p.kind === 'butterfly') {
        const wing = Math.sin(this.elapsed * 14 + p.phase) > 0 ? 1 : 0;
        c.fillRect(px, py, 1, 1);
        c.fillRect(px - 1, py - wing, 1, 1);
        c.fillRect(px + 1, py - wing, 1, 1);
      } else if (p.kind === 'firefly') {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 4.5 + p.phase);
        if (pulse > 0.25) {
          c.globalAlpha = pulse * 0.35;
          c.fillRect(px - 1, py - 1, 4, 4);
          c.globalAlpha = pulse;
          c.fillRect(px, py, 2, 2);
          c.globalAlpha = 1;
        }
      } else {
        const spin = Math.floor(this.elapsed * 6 + p.phase) % 4;
        c.globalAlpha = p.settled ? Math.max(0, 1 - p.settled / 1.1) : 1;
        c.fillRect(px, py, spin % 2 === 0 ? 2 : 1, spin < 2 ? 1 : 2);
        c.globalAlpha = 1;
      }
    }

    // 13. Flying birds with 2-frame wing flaps + ground shadows
    const flap = Math.floor(this.elapsed * 6) % 2;
    for (const b of this.birds) {
      const bx = Math.round(b.x);
      const by = Math.round(b.y - b.z);
      c.fillStyle = 'rgba(20, 24, 38, 0.26)';
      c.fillRect(bx, Math.round(b.y), 3, 1);
      c.fillStyle = '#F7F1E8';
      c.fillRect(bx, by, 2, 1);
      c.fillRect(bx - 1, by + (flap ? -1 : 1), 1, 1);
      c.fillRect(bx + 2, by + (flap ? -1 : 1), 1, 1);
    }

    c.restore();

    // 14. Drifting dithered cloud shadows (source-over skips expensive mobile multiply)
    if (grade.cloudAlpha > 0) {
      const hy = this.horizonY;
      c.save();
      c.beginPath();
      c.rect(0, hy, bw, bh - hy);
      c.clip();
      c.globalAlpha = grade.cloudAlpha * 0.72;
      const cxOff = Math.round(this.elapsed * 5) % this.cloudCanvas.width;
      const cyOff = Math.round(this.elapsed * 2) % this.cloudCanvas.height;
      for (let y = hy - this.cloudCanvas.height; y < bh + this.cloudCanvas.height; y += this.cloudCanvas.height) {
        for (let x = -this.cloudCanvas.width; x < bw + this.cloudCanvas.width; x += this.cloudCanvas.width) {
          c.drawImage(this.cloudCanvas, x + cxOff, y + cyOff);
        }
      }
      c.restore();
    }

    // 15. Pre-baked volumetric sunbeams swaying gently (single drawImage!)
    if (!isRain && !isSnow && this.timeOfDay !== 'night') {
      c.drawImage(this.sunbeamCanvas, Math.round(Math.sin(this.elapsed * 0.35) * 14) - 40, 0);
    }

    // 16. Hue-shifted multiply shadow grade + rain overcast atmosphere
    if (grade.multiplyAlpha > 0) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = grade.multiplyAlpha;
      c.fillStyle = grade.multiplyColor;
      c.fillRect(0, 0, bw, bh);
      c.restore();
    }
    if (isRain) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = 0.24;
      c.fillStyle = '#5E7C94';
      c.fillRect(0, 0, bw, bh);
      c.restore();
    }

    // 17. Pre-baked diagonal wash, mist & cinematic vignette
    c.drawImage(this.lightCanvas, 0, 0);

    // 17a. Light dusk drizzle (2 subtle depth passes so lanterns & sakura stay dominant)
    if (!isRain && !isSnow) {
      const dropCount = this.isPortrait || bw < 320 ? 28 : this.drizzle.length;
      c.fillStyle = '#D8ECF4';
      c.globalAlpha = 0.16;
      for (let i = 0; i < dropCount; i++) {
        const d = this.drizzle[i];
        if (d.near) continue;
        const px = Math.round(d.u * bw);
        const py = Math.round(d.v * bh);
        c.fillRect(px, py, 1, 2);
        c.fillRect(px - 1, py + 2, 1, 1);
      }
      c.globalAlpha = 0.28;
      for (let i = 0; i < dropCount; i++) {
        const d = this.drizzle[i];
        if (!d.near) continue;
        const px = Math.round(d.u * bw);
        const py = Math.round(d.v * bh);
        c.fillRect(px, py, 1, 2);
        c.fillRect(px - 1, py + 2, 1, 2);
        c.fillRect(px - 1, py + 4, 1, 1);
      }
      c.globalAlpha = 1;
    }

    // 17b. Soft distant lightning flash during storms
    if (this.flashAlpha > 0.01) {
      c.fillStyle = `rgba(220, 240, 255, ${this.flashAlpha})`;
      c.fillRect(0, 0, bw, bh);
    }

    // 18. Lantern light + warm ground bounce pools (pre-computed positions)
    if (this.staticLights.length > 0) {
      c.save();
      c.translate(ox, oy);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.staticLights.length; i++) {
        const l = this.staticLights[i];
        c.globalAlpha = 0.91 + 0.09 * Math.sin(this.elapsed * 4.7 + i * 2.1);
        c.drawImage(this.bounceSprite, Math.round(l.lx - l.br * 1.4), Math.round(l.gy - l.br * 0.7), l.br * 2.8, l.br * 1.4);
        c.drawImage(this.glowSprite, Math.round(l.lx - l.r), Math.round(l.ly - l.r), l.r * 2, l.r * 2);
      }
      c.globalAlpha = 1;
      c.restore();
    }
  }

  private blitToScreen() {
    if (this.displayCanvas.width <= 0 || this.displayCanvas.height <= 0) return;
    this.displayCtx.globalAlpha = 1;
    this.displayCtx.globalCompositeOperation = 'source-over';
    this.displayCtx.imageSmoothingEnabled = false;
    if (this.isPortrait) {
      this.displayCtx.drawImage(
        this.buffer,
        0,
        0,
        this.buffer.width,
        this.buffer.height,
        0,
        0,
        this.displayCanvas.width,
        this.displayCanvas.height
      );
      return;
    }
    const fracX = this.camX - Math.floor(this.camX);
    const fracY = this.camY - Math.floor(this.camY);
    this.displayCtx.drawImage(
      this.buffer,
      0,
      0,
      this.buffer.width,
      this.buffer.height,
      -Math.round(fracX * this.zoom),
      -Math.round(fracY * this.zoom),
      this.buffer.width * this.zoom,
      this.buffer.height * this.zoom
    );
  }

  private loop = (ts: number) => {
    if (this.destroyed) return;
    if (!document.hidden) {
      // Clamp dt >= 0 so an earlier queued rAF timestamp after resize never drives elapsed negative
      const dt = Math.max(0, Math.min(0.05, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.elapsed += dt;
      this.updateAmbient(dt);
      this.renderWorld();
      this.blitToScreen();
    } else {
      this.lastTs = ts;
    }
    this.rafId = window.requestAnimationFrame(this.loop);
  };
}
