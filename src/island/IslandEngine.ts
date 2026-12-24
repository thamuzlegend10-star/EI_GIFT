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
import { ITEM_MAP, getSprite } from './sprites';
import {
  type TileData,
  type WorldState,
  clearSavedWorld,
  cloneWorld,
  createInitialWorld,
  loadWorld,
  nextUid,
  saveWorld,
  tileIndex,
} from './world';
import { islandAudio } from './audio';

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
  kind: 'petal' | 'dust' | 'firefly' | 'rain' | 'snow' | 'butterfly' | 'smoke' | 'splash';
  color: string;
  phase: number;
  depth: number; // 0 = far, 1 = mid, 2 = near
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface Koi {
  x: number;
  y: number;
  ang: number;
  speed: number;
  color: string;
}

interface Bird {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  phase: number;
}

export interface IslandEngineCallbacks {
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
}

export class IslandEngine {
  private displayCanvas: HTMLCanvasElement;
  private displayCtx: CanvasRenderingContext2D;
  private buffer: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private skyCanvas: HTMLCanvasElement;
  private terrainCanvas: HTMLCanvasElement;
  private lightCanvas: HTMLCanvasElement;
  private cloudCanvas: HTMLCanvasElement;
  private glowSprite: HTMLCanvasElement;
  private terrainOriginX = 0;
  private terrainOriginY = 0;
  private terrainDirty = true;
  private skyDirty = true;
  private objectsDirty = true;
  private sortedObjects: WorldState['objects'] = [];
  private popEnds = new Map<string, number>();
  private stars: Array<[number, number, number]> = [];
  private shimmerTiles: Array<[number, number, number, number, boolean]> = [];
  private animTiles: Array<[number, number, number, number, 'paddy' | 'grass', string]> = [];
  private lightsBuf: Array<[number, number, number]> = [];

  private world: WorldState;
  private undoStack: WorldState[] = [];
  private redoStack: WorldState[] = [];
  private callbacks: IslandEngineCallbacks;

  private zoom = 3; // integer 2..5
  private camX = 0; // art pixels
  private camY = 0;
  private timeOfDay: TimeOfDay = 'noon';
  private season: Season = 'spring';
  private weather: Weather = 'clear';

  private activeTool: string | null = null;
  private eraser = false;
  private variant = 0;
  private facing = 0;

  private hoverTile: [number, number] | null = null;
  private dragging = false;
  private pointerDown = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private saveTimer = 0;

  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private shootingStar: ShootingStar | null = null;
  private smokeTimer = 0;
  private nextLightning = 7;
  private flashAlpha = 0;
  private nextStar = 4.5;
  private kois: Koi[] = [];
  private birds: Bird[] = [];
  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, callbacks: IslandEngineCallbacks) {
    this.displayCanvas = canvas;
    this.displayCtx = canvas.getContext('2d', { alpha: false })!;
    this.displayCtx.imageSmoothingEnabled = false;

    this.buffer = document.createElement('canvas');
    this.ctx = this.buffer.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingEnabled = false;

    this.skyCanvas = document.createElement('canvas');
    this.terrainCanvas = document.createElement('canvas');
    this.lightCanvas = document.createElement('canvas');

    this.cloudCanvas = this.buildCloudPattern();
    this.glowSprite = this.buildDitherGlow();

    this.callbacks = callbacks;
    this.world = loadWorld();
    this.terrainOriginX = (this.world.size * TILE_W) / 2;
    this.terrainOriginY = 48;
    this.terrainCanvas.width = this.world.size * TILE_W;
    this.terrainCanvas.height = this.world.size * TILE_H + 96;

    // Deterministic pixel star positions (normalized 0..1)
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 73 + 19) % 100) / 100;
      const sy = ((i * 41 + 7) % 100) / 100;
      this.stars.push([sx, sy, i % 5 === 0 ? 2 : 1]);
    }

    // Center camera slightly higher so sky + horizon + full island frame beautifully
    this.camX = 0;
    this.camY = (this.world.size * TILE_H) / 2 - 22;

    this.initAmbientLife();
    this.resize();
    this.bindEvents();

    this.lastTs = performance.now();
    this.loop(this.lastTs);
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
        if (v > 0.25 && bayerThreshold(x, y) < (v - 0.25) * 1.3) {
          img.data[i] = 18;
          img.data[i + 1] = 22;
          img.data[i + 2] = 44;
          img.data[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  private buildDitherGlow(): HTMLCanvasElement {
    const size = 48;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      1,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(255, 224, 150, 0.42)');
    grad.addColorStop(0.35, 'rgba(255, 186, 98, 0.2)');
    grad.addColorStop(0.7, 'rgba(235, 130, 68, 0.06)');
    grad.addColorStop(1, 'rgba(235, 130, 68, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  private initAmbientLife() {
    this.kois = [
      { x: 18.0, y: 15.0, ang: 0.4, speed: 0.45, color: '#E85A3C' },
      { x: 18.6, y: 15.5, ang: 2.3, speed: 0.36, color: '#FAF0DC' },
      { x: 17.6, y: 15.4, ang: -1.1, speed: 0.42, color: '#F0A848' },
      { x: 18.8, y: 14.9, ang: 1.5, speed: 0.3, color: '#E85A3C' },
    ];
    this.birds = Array.from({ length: 4 }, (_, i) => ({
      x: 40 + i * 28,
      y: 70 + i * 18,
      z: 65 + (i % 2) * 14,
      vx: 14 + (i % 3) * 3,
      vy: 4 + (i % 2) * 2,
      phase: i * 1.4,
    }));
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKey);
    this.displayCanvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.displayCanvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  destroy() {
    this.destroyed = true;
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKey);
    this.displayCanvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.displayCanvas.removeEventListener('wheel', this.handleWheel);
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
  }

  private handleResize = () => this.resize();

  resize() {
    const w = this.displayCanvas.clientWidth || window.innerWidth;
    const h = this.displayCanvas.clientHeight || window.innerHeight;
    this.displayCanvas.width = w;
    this.displayCanvas.height = h;
    this.displayCtx.imageSmoothingEnabled = false;
    // +2 art-pixel margin enables smooth sub-pixel remainder on the final blit
    this.buffer.width = Math.max(120, Math.ceil(w / this.zoom) + 2);
    this.buffer.height = Math.max(80, Math.ceil(h / this.zoom) + 2);
    this.ctx.imageSmoothingEnabled = false;
    this.skyDirty = true;
  }

  // Public setters driven by React UI (no game-loop React re-renders)
  setTool(toolId: string | null) {
    this.activeTool = toolId;
    if (toolId) this.eraser = false;
    this.variant = 0;
  }

  setEraser(on: boolean) {
    this.eraser = on;
    if (on) this.activeTool = null;
  }

  rotate() {
    this.facing = (this.facing + 1) % 2;
    islandAudio.playUi();
  }

  cycleVariant() {
    const def = this.activeTool ? ITEM_MAP[this.activeTool] : null;
    if (def && def.variants > 1) {
      this.variant = (this.variant + 1) % def.variants;
    } else {
      this.variant = (this.variant + 1) % 3;
    }
    islandAudio.playUi();
  }

  setZoom(next: number) {
    const clamped = Math.max(2, Math.min(5, Math.round(next)));
    if (clamped === this.zoom) return;
    this.zoom = clamped;
    this.resize();
  }

  getZoom(): number {
    return this.zoom;
  }

  setTimeOfDay(t: TimeOfDay) {
    if (this.timeOfDay === t) return;
    this.timeOfDay = t;
    this.skyDirty = true;
    islandAudio.playUi();
  }

  setSeason(s: Season) {
    if (this.season === s) return;
    this.season = s;
    this.terrainDirty = true;
    islandAudio.playUi();
  }

  setWeather(w: Weather) {
    if (this.weather === w) return;
    const prevSnow = this.weather === 'snow';
    const prevRain = this.weather === 'rain';
    this.weather = w;
    if (prevSnow !== (w === 'snow') || prevRain !== (w === 'rain')) {
      this.terrainDirty = true;
    }
    this.skyDirty = true;
    islandAudio.playUi();
  }

  undo() {
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push(cloneWorld(this.world));
    this.world = prev;
    this.terrainDirty = true;
    this.objectsDirty = true;
    this.scheduleSave();
    this.notifyHistory();
    islandAudio.playErase();
  }

  redo() {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(cloneWorld(this.world));
    this.world = next;
    this.terrainDirty = true;
    this.objectsDirty = true;
    this.scheduleSave();
    this.notifyHistory();
    islandAudio.playPlace();
  }

  resetWorld() {
    this.pushUndo();
    this.world = createInitialWorld();
    this.terrainDirty = true;
    this.objectsDirty = true;
    clearSavedWorld();
    this.notifyHistory();
    islandAudio.playUi();
  }

  captureScreenshot() {
    const url = this.displayCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ei-gift-island-${Date.now()}.png`;
    a.click();
    islandAudio.playUi();
  }

  private pushUndo() {
    this.undoStack.push(cloneWorld(this.world));
    if (this.undoStack.length > 40) this.undoStack.shift();
    this.redoStack = [];
  }

  private notifyHistory() {
    this.callbacks.onHistoryChange(
      this.undoStack.length > 0,
      this.redoStack.length > 0
    );
  }

  private scheduleSave() {
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => saveWorld(this.world), 400);
  }

  private handleKey = (e: KeyboardEvent) => {
    if (e.key === 'r' || e.key === 'R') this.rotate();
    if (e.key === 'v' || e.key === 'V') this.cycleVariant();
    if (e.key === '+' || e.key === '=') this.setZoom(this.zoom + 1);
    if (e.key === '-' || e.key === '_') this.setZoom(this.zoom - 1);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) this.redo();
      else this.undo();
    }
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) this.setZoom(this.zoom + 1);
    else this.setZoom(this.zoom - 1);
  };

  private screenToArt(clientX: number, clientY: number): [number, number] {
    const rect = this.displayCanvas.getBoundingClientRect();
    const sx = (clientX - rect.left) / this.zoom;
    const sy = (clientY - rect.top) / this.zoom;
    const ox = this.buffer.width / 2;
    const oy = this.buffer.height / 2;
    return [sx - ox + this.camX, sy - oy + this.camY];
  }

  private tileToWorld(tx: number, ty: number, elev = 0): [number, number] {
    const wx = (tx - ty) * (TILE_W / 2);
    const wy = (tx + ty) * (TILE_H / 2) - elev * ELEV_H;
    return [wx, wy];
  }

  private pickTile(clientX: number, clientY: number): [number, number] | null {
    const [ax, ay] = this.screenToArt(clientX, clientY);
    const size = this.world.size;
    // Iterate front-to-back so raised tiles intercept clicks accurately
    for (let y = size - 1; y >= 0; y--) {
      for (let x = size - 1; x >= 0; x--) {
        const t = this.world.tiles[tileIndex(size, x, y)];
        const [wx, wy] = this.tileToWorld(x, y, t.elev);
        const dx = Math.abs(ax - wx);
        const dy = Math.abs(ay - (wy + TILE_H / 2));
        if (dx / (TILE_W / 2) + dy / (TILE_H / 2) <= 1.05) {
          return [x, y];
        }
      }
    }
    return null;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDown = true;
    this.dragging = false;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.hoverTile = this.pickTile(e.clientX, e.clientY);
  };

  private handlePointerMove = (e: PointerEvent) => {
    this.hoverTile = this.pickTile(e.clientX, e.clientY);
    if (!this.pointerDown) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    if (Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY) > 5) {
      this.dragging = true;
    }
    if (this.dragging) {
      this.camX = Math.max(-240, Math.min(240, this.camX - dx / this.zoom));
      this.camY = Math.max(96, Math.min(340, this.camY - dy / this.zoom));
    }
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const wasClick = this.pointerDown && !this.dragging;
    this.pointerDown = false;
    this.dragging = false;
    if (!wasClick) return;
    const tile = this.pickTile(e.clientX, e.clientY);
    if (!tile) return;
    this.applyAction(tile[0], tile[1]);
  };

  private canPlace(tx: number, ty: number, toolId: string): boolean {
    const t = this.world.tiles[tileIndex(this.world.size, tx, ty)];
    if (!t) return false;
    if (toolId === 'bridge') return t.ground === 'water';
    const def = ITEM_MAP[toolId];
    if (!def) return false;
    if (def.kind === 'terrain') return true;
    if (def.kind === 'path') return t.ground !== 'water';
    return t.ground !== 'water';
  }

  private applyAction(tx: number, ty: number) {
    const size = this.world.size;
    const idx = tileIndex(size, tx, ty);
    const tile = this.world.tiles[idx];
    if (!tile) return;

    if (this.eraser) {
      const hitIdx = this.world.objects.findIndex(
        (o) => o.tx === tx && o.ty === ty
      );
      if (hitIdx >= 0) {
        this.pushUndo();
        this.world.objects.splice(hitIdx, 1);
        this.objectsDirty = true;
        this.spawnDust(tx, ty, tile.elev);
        this.scheduleSave();
        this.notifyHistory();
        islandAudio.playErase();
      } else if (tile.path !== 'none') {
        this.pushUndo();
        tile.path = 'none';
        this.terrainDirty = true;
        this.scheduleSave();
        this.notifyHistory();
        islandAudio.playErase();
      }
      return;
    }

    if (!this.activeTool) return;
    const def = ITEM_MAP[this.activeTool];
    if (!def) return;

    if (def.kind === 'terrain') {
      this.pushUndo();
      if (def.id === 'ter_raise') {
        tile.ground = tile.ground === 'water' ? 'grass' : tile.ground;
        tile.elev = Math.min(4, tile.elev + 1);
      } else if (def.id === 'ter_lower') {
        tile.elev = Math.max(0, tile.elev - 1);
        if (tile.elev === 0) {
          tile.ground = 'water';
          tile.path = 'none';
        }
      } else if (def.id === 'ter_water') {
        tile.ground = 'water';
        tile.elev = 0;
        tile.path = 'none';
      } else if (def.id === 'ter_sand') {
        tile.ground = 'sand';
        tile.elev = Math.max(1, tile.elev);
      } else if (def.id === 'ter_grass') {
        tile.ground = 'grass';
        tile.elev = Math.max(1, tile.elev);
      }
      this.terrainDirty = true;
      this.spawnDust(tx, ty, tile.elev);
      this.scheduleSave();
      this.notifyHistory();
      islandAudio.playPlace();
      return;
    }

    if (def.kind === 'path') {
      if (tile.ground === 'water') return;
      this.pushUndo();
      tile.path =
        def.id === 'path_stone'
          ? 'stone'
          : def.id === 'path_dirt'
          ? 'dirt'
          : def.id === 'path_gravel'
          ? 'gravel'
          : def.id === 'paddy'
          ? 'paddy'
          : 'none';
      this.terrainDirty = true;
      this.spawnDust(tx, ty, tile.elev);
      this.scheduleSave();
      this.notifyHistory();
      islandAudio.playPlace();
      return;
    }

    if (!this.canPlace(tx, ty, def.id)) return;
    this.pushUndo();
    // Replace any existing object on the exact same tile
    this.world.objects = this.world.objects.filter(
      (o) => !(o.tx === tx && o.ty === ty)
    );
    const uid = nextUid();
    this.world.objects.push({
      uid,
      id: def.id,
      tx,
      ty,
      variant: this.variant % def.variants,
      facing: def.hasFacings ? this.facing : 0,
    });
    this.popEnds.set(uid, this.elapsed + 0.22);
    this.objectsDirty = true;
    this.spawnDust(tx, ty, tile.elev);
    this.scheduleSave();
    this.notifyHistory();
    islandAudio.playPlace();
  }

  private spawnDust(tx: number, ty: number, elev: number) {
    const [wx, wy] = this.tileToWorld(tx, ty, elev);
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: wx + (Math.random() - 0.5) * 14,
        y: wy + TILE_H / 2 + (Math.random() - 0.5) * 6,
        z: 1,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 8,
        vz: 14 + Math.random() * 14,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        kind: 'dust',
        color: '#EDE4D3',
        phase: Math.random() * 6,
        depth: 1,
      });
    }
  }

  private updateParticles(dt: number) {
    const isRain = this.weather === 'rain';
    const isSnow = this.weather === 'snow' || this.season === 'winter';
    const isWindy = this.weather === 'windy';
    const wind = isWindy ? 30 : isRain ? -24 : 11;

    // Gentle tea house chimney smoke puffs
    this.smokeTimer += dt;
    if (this.smokeTimer > (isWindy ? 0.3 : 0.48)) {
      this.smokeTimer = 0;
      const size = this.world.size;
      for (let i = 0; i < this.sortedObjects.length; i++) {
        const obj = this.sortedObjects[i];
        if (obj.id !== 'house') continue;
        const tile = this.world.tiles[tileIndex(size, obj.tx, obj.ty)];
        if (!tile) continue;
        const [wx, wy] = this.tileToWorld(obj.tx, obj.ty, tile.elev);
        const cxOff = obj.facing % 2 === 1 ? -14 : 14;
        this.particles.push({
          x: wx + cxOff,
          y: wy - 33,
          z: 0,
          vx: (isWindy ? 14 : 4) + (Math.random() - 0.5) * 3,
          vy: -14 - Math.random() * 5,
          vz: 0,
          life: 0,
          maxLife: 2.6 + Math.random() * 0.8,
          kind: 'smoke',
          color: '#E8E3DC',
          phase: Math.random() * Math.PI * 2,
          depth: 1,
        });
      }
    }

    // Occasional night shooting star
    if (this.timeOfDay === 'night' && !isRain) {
      if (this.shootingStar) {
        this.shootingStar.life += dt;
        this.shootingStar.x += this.shootingStar.vx * dt;
        this.shootingStar.y += this.shootingStar.vy * dt;
        if (this.shootingStar.life >= this.shootingStar.maxLife) {
          this.shootingStar = null;
        }
      } else {
        this.nextStar -= dt;
        if (this.nextStar <= 0) {
          this.nextStar = 6 + Math.random() * 8;
          this.shootingStar = {
            x: 0.1 + Math.random() * 0.45,
            y: 0.03 + Math.random() * 0.08,
            vx: 0.34,
            vy: 0.11,
            life: 0,
            maxLife: 0.85,
          };
        }
      }
    } else {
      this.shootingStar = null;
    }

    // Soft distant sheet lightning during heavy rainstorms
    if (isRain) {
      this.nextLightning -= dt;
      if (this.nextLightning <= 0) {
        this.nextLightning = 6 + Math.random() * 11;
        this.flashAlpha = 0.24;
      }
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.1);
    } else {
      this.flashAlpha = 0;
    }

    // Ambient spawns (capped for rock-solid 60 FPS)
    const maxParticles = isRain ? 185 : isSnow ? 150 : 95;
    if (this.particles.length < maxParticles) {
      // Falling sakura petals or autumn maple leaves
      if ((this.season === 'spring' || this.season === 'autumn') && !isRain) {
        if (Math.random() < (isWindy ? 0.8 : 0.34)) {
          const depth = Math.random() < 0.35 ? 0 : Math.random() < 0.78 ? 1 : 2;
          this.particles.push({
            x: (Math.random() - 0.5) * 440 + this.camX - (isWindy ? 70 : 0),
            y: this.camY - 125 + Math.random() * 240,
            z: 52 + Math.random() * 34,
            vx: wind + Math.random() * 10,
            vy: 5 + Math.random() * 6,
            vz: -(9 + depth * 2.5 + Math.random() * 5),
            life: 0,
            maxLife: 6.0,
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

      // Delicate butterflies fluttering during clear spring/summer days
      if (
        (this.season === 'spring' || this.season === 'summer') &&
        (this.timeOfDay === 'noon' || this.timeOfDay === 'dawn') &&
        !isRain &&
        Math.random() < 0.03
      ) {
        this.particles.push({
          x: (Math.random() - 0.5) * 200,
          y: 120 + Math.random() * 140,
          z: 8 + Math.random() * 16,
          vx: (Math.random() - 0.5) * 22,
          vy: (Math.random() - 0.5) * 10,
          vz: 0,
          life: 0,
          maxLife: 4.5,
          kind: 'butterfly',
          color: Math.random() > 0.5 ? RAMPS.paper[1] : RAMPS.sakura[3],
          phase: Math.random() * 6,
          depth: 1,
        });
      }

      // Warm glowing fireflies at dusk/night
      if ((this.timeOfDay === 'night' || this.timeOfDay === 'dusk') && !isRain) {
        if (Math.random() < 0.22) {
          this.particles.push({
            x: (Math.random() - 0.5) * 260,
            y: 110 + Math.random() * 190,
            z: 6 + Math.random() * 22,
            vx: (Math.random() - 0.5) * 9,
            vy: (Math.random() - 0.5) * 5,
            vz: 1.5,
            life: 0,
            maxLife: 4.5,
            kind: 'firefly',
            color: '#FFE999',
            phase: Math.random() * Math.PI * 2,
            depth: 2,
          });
        }
      }

      // Layered cinematic diagonal rain streaks + splashes + pond ripples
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
        // Extra puddle/pond concentric ripples
        if (this.ripples.length < 28 && Math.random() < 0.55) {
          const rx = 16.8 + Math.random() * 2.8;
          const ry = 13.8 + Math.random() * 2.8;
          const [wx, wy] = this.tileToWorld(rx, ry, 0);
          this.ripples.push({
            x: wx,
            y: wy + 7,
            age: 0,
            maxAge: 0.75 + Math.random() * 0.35,
            color: '#D8F2EC',
          });
        }
      }

      // Multi-depth drifting snowflakes (far dust, medium swaying, foreground crystals)
      if (isSnow) {
        for (let k = 0; k < 3; k++) {
          if (Math.random() > 0.58) continue;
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

    // Update particles (swap-pop for O(1) removal)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.kind === 'rain' && p.z <= 0) {
        // Spawn crisp 2-pixel ground/water splash crown on impact
        if (this.particles.length < maxParticles + 20) {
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
      if (p.life >= p.maxLife || (p.kind !== 'smoke' && p.kind !== 'butterfly' && p.z < 0)) {
        const last = this.particles.pop()!;
        if (i < this.particles.length) this.particles[i] = last;
        continue;
      }
      if (p.kind === 'butterfly') {
        p.vx += Math.sin(this.elapsed * 4 + p.phase) * 28 * dt;
        p.vy += Math.cos(this.elapsed * 3.1 + p.phase) * 14 * dt;
        p.z += Math.sin(this.elapsed * 5 + p.phase) * 8 * dt;
      }
      if (p.kind === 'smoke') {
        p.x += (p.vx + Math.sin(this.elapsed * 1.5 + p.phase) * 5) * dt;
        p.y += p.vy * dt;
      } else {
        p.x +=
          p.vx * dt +
          (p.kind === 'petal' || p.kind === 'snow'
            ? Math.sin(this.elapsed * (p.kind === 'snow' ? 1.8 : 2.5) + p.phase) * (p.depth === 2 ? 0.5 : 0.25)
            : 0);
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.kind === 'dust' || p.kind === 'splash') p.vz -= 52 * dt;
      }
    }

    // Update concentric pond ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].age += dt;
      if (this.ripples[i].age >= this.ripples[i].maxAge) {
        const last = this.ripples.pop()!;
        if (i < this.ripples.length) this.ripples[i] = last;
      }
    }

    // Gentle koi swimming inside the pond + subtle trail ripples
    for (const k of this.kois) {
      k.ang += Math.sin(this.elapsed * 0.9 + k.speed * 10) * dt * 0.6;
      const nx = k.x + Math.cos(k.ang) * k.speed * dt;
      const ny = k.y + Math.sin(k.ang) * k.speed * dt;
      if (Math.hypot((nx - 18.2) / 1.2, (ny - 15.2) / 0.95) < 1.45) {
        k.x = nx;
        k.y = ny;
      } else {
        k.ang += Math.PI * 0.65;
      }
      if (Math.random() < 0.014 && this.ripples.length < 28) {
        const [kx, ky] = this.tileToWorld(k.x, k.y, 0);
        this.ripples.push({
          x: kx,
          y: ky + 7,
          age: 0,
          maxAge: 0.95,
          color: RAMPS.water[4],
        });
      }
    }

    // Birds drifting across the sky
    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x > 260) {
        b.x = -260;
        b.y = 80 + Math.random() * 140;
      }
    }
  }

  private drawDiamondTo(
    c: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    color: string
  ) {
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
        // Subtle horizontal earth strata band
        if (leftH >= 7) {
          c.fillStyle = strataL;
          c.fillRect(x + dx, topY + 4, 1, 2);
        }
        // Grass/sand overhanging lip
        c.fillStyle = lipCol;
        c.fillRect(x + dx, topY, 1, Math.min(2, leftH));
        // Darker contact line where cliff meets lower tile/water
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

  /** Pre-bake Bayer-dithered sky gradient, sun/crescent moon, horizon mountains & diagonal light wash */
  private bakeSkyAndLight() {
    const bw = this.buffer.width;
    const bh = this.buffer.height;
    const grade = getTimeGrade(this.timeOfDay);

    this.skyCanvas.width = bw;
    this.skyCanvas.height = bh;
    const c = this.skyCanvas.getContext('2d', { alpha: false })!;
    c.imageSmoothingEnabled = false;

    const horizonY = Math.round(bh * 0.25);

    // 1. Multi-stop 4x4 Bayer-dithered sky gradient
    const stops = [grade.skyTop, grade.skyMid, grade.skyBottom, grade.horizonBand];
    for (let y = 0; y < horizonY; y++) {
      const t = (y / Math.max(1, horizonY - 1)) * (stops.length - 1);
      const idx = Math.min(stops.length - 2, Math.floor(t));
      const frac = t - idx;
      for (let x = 0; x < bw; x++) {
        c.fillStyle = bayerThreshold(x, y) < frac ? stops[idx + 1] : stops[idx];
        c.fillRect(x, y, 1, 1);
      }
    }

    // 2. Crisp pixel sun or crescent moon with Bayer-dithered halo
    const sunX = Math.round(bw * grade.sunFracX);
    const sunY = Math.round(bh * grade.sunFracY);
    const sunR = this.timeOfDay === 'noon' ? 9 : 11;
    const haloR = sunR * 3;
    for (let y = Math.max(0, sunY - haloR); y < Math.min(horizonY, sunY + haloR); y++) {
      for (let x = Math.max(0, sunX - haloR); x < Math.min(bw, sunX + haloR); x++) {
        const d = Math.hypot(x - sunX, y - sunY);
        if (d <= sunR) {
          if (grade.crescent && Math.hypot(x - (sunX - 4), y - (sunY - 1)) <= sunR - 1) {
            continue;
          }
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

    // 3. Soft pixel-art distant clouds drifting above the horizon
    const cloudCol = this.timeOfDay === 'night' ? '#2A3F68' : grade.horizonBand;
    for (const [cxF, cyF, rw, rh] of [
      [0.34, 0.13, 18, 4],
      [0.64, 0.16, 22, 5],
      [0.86, 0.1, 14, 3],
    ] as const) {
      const cx = Math.round(bw * cxF);
      const cy = Math.round(bh * cyF);
      c.fillStyle = cloudCol;
      for (let dy = -rh; dy <= rh; dy++) {
        const span = Math.round(rw * Math.sqrt(Math.max(0, 1 - (dy / (rh + 0.5)) ** 2)));
        c.fillRect(cx - span, cy + dy, span * 2, 1);
      }
    }

    // 4. Distant Japanese archipelago mountain silhouette along horizon
    c.fillStyle = grade.horizonMountain;
    for (let x = 0; x < bw; x++) {
      const ridge =
        Math.abs(Math.sin(x * 0.021 + 0.7)) * 8 +
        Math.abs(Math.sin(x * 0.053 + 2.1)) * 4 +
        1;
      const h = Math.round(ridge);
      c.fillRect(x, horizonY - h, 1, h);
    }

    // 5. Seamless ocean base gradient below horizon (horizonBand -> oceanDeep)
    const oceanFadeH = Math.round(bh * 0.14);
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

    // 6. Sun/moon shimmer reflection path on the distant ocean
    for (let dy = 2; dy < Math.min(28, bh - horizonY); dy += 2) {
      const spread = 6 + Math.floor(dy * 0.55);
      const y = horizonY + dy;
      c.fillStyle = dy < 10 ? grade.sunColor : grade.sunHalo;
      for (let x = sunX - spread; x <= sunX + spread; x += 3) {
        if ((x + dy) % 5 < 2) c.fillRect(x, y, 2, 1);
      }
    }

    // 7. Pre-bake diagonal light wash + subtle crepuscular sunbeams + cinematic vignette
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

    // Subtle slanting sunbeams on clear dawn/noon/dusk skies
    if (this.weather !== 'rain' && this.weather !== 'snow' && this.timeOfDay !== 'night') {
      lc.save();
      lc.fillStyle = grade.sunColor;
      lc.globalAlpha = this.timeOfDay === 'dusk' ? 0.065 : this.timeOfDay === 'dawn' ? 0.055 : 0.04;
      for (const offset of [-30, 28, 92]) {
        lc.beginPath();
        lc.moveTo(sunX + offset, 0);
        lc.lineTo(sunX + offset + 22, 0);
        lc.lineTo(sunX + offset + 135, bh);
        lc.lineTo(sunX + offset + 95, bh);
        lc.closePath();
        lc.fill();
      }
      lc.restore();
    }

    // Soft atmospheric mist band right above/below the distant horizon
    lc.globalAlpha = this.weather === 'rain' ? 0.24 : this.weather === 'snow' ? 0.22 : 0.1;
    const mist = lc.createLinearGradient(0, horizonY - 12, 0, horizonY + 26);
    mist.addColorStop(0, 'rgba(255,255,255,0)');
    mist.addColorStop(0.48, this.weather === 'rain' ? '#95AEC2' : this.weather === 'snow' ? '#DCE6F2' : grade.horizonBand);
    mist.addColorStop(1, 'rgba(255,255,255,0)');
    lc.fillStyle = mist;
    lc.fillRect(0, horizonY - 12, bw, 38);

    // Cinematic subtle dark radial vignette framing the diorama
    const vig = lc.createRadialGradient(
      bw / 2,
      bh * 0.52,
      Math.min(bw, bh) * 0.34,
      bw / 2,
      bh * 0.52,
      Math.hypot(bw, bh) * 0.56
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, this.timeOfDay === 'night' ? 'rgba(4,7,18,0.42)' : 'rgba(12,18,28,0.22)');
    lc.globalAlpha = 1;
    lc.fillStyle = vig;
    lc.fillRect(0, 0, bw, bh);

    this.skyDirty = false;
  }

  /** Pre-bake static terrain, terraced cliffs, strata, AO contact edges & Bayer-dithered ocean bands */
  private bakeTerrain() {
    const size = this.world.size;
    const c = this.terrainCanvas.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, this.terrainCanvas.width, this.terrainCanvas.height);

    const isSnow = this.season === 'winter' || this.weather === 'snow';
    const isRain = this.weather === 'rain';
    const grass = getGrassRamp(isSnow ? 'winter' : this.season);

    // Compute exact BFS distance from land for every water tile -> seamless depth bands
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
    this.animTiles = [];

    c.save();
    c.translate(this.terrainOriginX, this.terrainOriginY);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = tileIndex(size, x, y);
        const t: TileData = this.world.tiles[idx];
        const [wx, wy] = this.tileToWorld(x, y, t.elev);

        if (t.ground === 'water') {
          const d = waterDist[idx];
          const isPond = Math.hypot((x - 18.2) / 1.35, (y - 15.2) / 1.15) < 2.5;
          if (d >= 4 && !isPond) continue; // blends invisibly into oceanDeep sky backdrop

          // Solid teal inside the koi pond; Bayer-dithered fade only on outer ocean
          const col =
            d === 1
              ? RAMPS.water[2]
              : RAMPS.water[1];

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

          if (d === 1 || (d <= 2 && (x + y) % 2 === 0)) {
            this.shimmerTiles.push([x, y, wx, wy, d === 1]);
          }
          continue;
        }

        // Neighbor-aware cliff heights (no floating skirts!)
        const fl = y + 1 < size ? this.world.tiles[tileIndex(size, x, y + 1)] : null;
        const fr = x + 1 < size ? this.world.tiles[tileIndex(size, x + 1, y)] : null;
        const leftElev = fl ? fl.elev : 0;
        const rightElev = fr ? fr.elev : 0;
        const leftDrop = t.elev > leftElev ? (t.elev - leftElev) * ELEV_H + (leftElev === 0 ? 2 : 0) : 0;
        const rightDrop = t.elev > rightElev ? (t.elev - rightElev) * ELEV_H + (rightElev === 0 ? 2 : 0) : 0;

        const leftCol = t.ground === 'sand' ? RAMPS.sand[1] : RAMPS.earth[2];
        const rightCol = t.ground === 'sand' ? RAMPS.sand[0] : RAMPS.earth[1];
        const strataL = t.ground === 'sand' ? RAMPS.sand[0] : RAMPS.earth[1];
        const strataR = t.ground === 'sand' ? '#805D3F' : RAMPS.earth[0];
        const lipCol =
          t.ground === 'sand'
            ? isSnow ? RAMPS.snow[2] : RAMPS.sand[2]
            : isSnow
            ? RAMPS.snow[2]
            : grass[1];
        const baseContact = t.elev === 1 && (leftElev === 0 || rightElev === 0)
          ? RAMPS.water[0]
          : RAMPS.earth[0];

        this.drawTileSideFaces(
          c,
          wx,
          wy,
          leftDrop,
          rightDrop,
          leftCol,
          rightCol,
          lipCol,
          strataL,
          strataR,
          baseContact
        );

        // Top tile surface: continuous pixel-space meadow (zero diamond tile seams!)
        if (t.ground === 'grass' && t.path === 'none') {
          const ix = Math.round(wx);
          const iy = Math.round(wy);
          for (let dy = 0; dy < TILE_H; dy++) {
            const half = dy < TILE_H / 2 ? (dy + 1) * 2 : (TILE_H - dy) * 2;
            const py = iy + dy;
            for (let dx = -half; dx < half; dx++) {
              const px = ix + dx;
              // Smooth world-space organic meadow contour (continuous across tile seams!)
              const n =
                Math.sin(px * 0.042 + Math.cos(py * 0.055) * 1.4) *
                Math.cos(py * 0.068 - Math.sin(px * 0.036) * 1.1) +
                Math.sin((px + py) * 0.025) * 0.35;
              const dith = bayerThreshold(px, py) * 0.28 - 0.14;
              const val = n + dith;
              c.fillStyle =
                val > 0.42
                  ? grass[3]
                  : val < -0.46
                  ? grass[1]
                  : grass[2];
              c.fillRect(px, py, 1, 1);
            }
          }
        } else {
          let topCol =
            t.ground === 'sand'
              ? isSnow ? RAMPS.snow[2] : RAMPS.sand[2]
              : t.path === 'stone'
              ? RAMPS.stone[2]
              : t.path === 'dirt'
              ? RAMPS.sand[0]
              : t.path === 'gravel'
              ? RAMPS.stone[2]
              : getPaddyColor(isSnow ? 'winter' : this.season, 0);
          this.drawDiamondTo(c, wx, wy, topCol);

          // Soft pixel-space texture variation inside sand so beach edges look natural
          if (t.ground === 'sand') {
            const ix = Math.round(wx);
            const iy = Math.round(wy);
            c.fillStyle = isSnow ? RAMPS.snow[1] : RAMPS.sand[1];
            for (let dy = 0; dy < TILE_H; dy++) {
              const half = dy < TILE_H / 2 ? (dy + 1) * 2 : (TILE_H - dy) * 2;
              const py = iy + dy;
              for (let dx = -half; dx < half; dx++) {
                const px = ix + dx;
                const n = Math.sin(px * 0.09) * Math.cos(py * 0.11);
                if (n + bayerThreshold(px, py) * 0.2 > 0.48) {
                  c.fillRect(px, py, 1, 1);
                }
              }
            }
          }
        }

        // Subtle sunlit rim highlight on raised cliff top-left edge
        if (leftElev < t.elev) {
          c.fillStyle = t.ground === 'sand' ? '#F5DEB0' : grass[4];
          for (let dx = -TILE_W / 2 + 2; dx < 0; dx += 2) {
            const ey = wy + TILE_H / 2 + Math.floor(((dx + TILE_W / 2) * (TILE_H / 2)) / (TILE_W / 2)) - 1;
            c.fillRect(Math.round(wx + dx), Math.round(ey), 2, 1);
          }
        }

        // Stone path joints, wet rain puddles, sand pebbles, moss & blossoms
        if (t.path === 'stone') {
          c.fillStyle = RAMPS.stone[1];
          c.fillRect(Math.round(wx - 4), Math.round(wy + 5), 2, 1);
          c.fillRect(Math.round(wx + 2), Math.round(wy + 8), 3, 1);
          c.fillRect(Math.round(wx - 1), Math.round(wy + 11), 2, 1);
          c.fillStyle = isSnow ? RAMPS.snow[2] : RAMPS.stone[3];
          c.fillRect(Math.round(wx - 5), Math.round(wy + 4), 2, 1);
          c.fillRect(Math.round(wx + 3), Math.round(wy + 7), 2, 1);
          if (isRain && t.seed > 0.62) {
            c.fillStyle = RAMPS.water[2];
            c.fillRect(Math.round(wx - 3), Math.round(wy + 8), 5, 2);
            c.fillStyle = RAMPS.water[3];
            c.fillRect(Math.round(wx - 2), Math.round(wy + 8), 2, 1);
          }
        } else if (t.ground === 'sand' && t.seed > 0.72) {
          c.fillStyle = RAMPS.sand[0];
          c.fillRect(Math.round(wx - 3), Math.round(wy + 7), 1, 1);
          c.fillRect(Math.round(wx + 4), Math.round(wy + 9), 1, 1);
          c.fillStyle = '#F7E7C8';
          c.fillRect(Math.round(wx + 1), Math.round(wy + 6), 1, 1);
        } else if (t.path === 'paddy') {
          this.animTiles.push([x, y, wx, wy, 'paddy', getPaddyColor(isSnow ? 'winter' : this.season, 2)]);
        } else if (t.ground === 'grass' && t.path === 'none') {
          if (isRain && t.seed > 0.85) {
            c.fillStyle = RAMPS.water[1];
            c.fillRect(Math.round(wx - 4), Math.round(wy + 7), 6, 3);
            c.fillStyle = RAMPS.water[3];
            c.fillRect(Math.round(wx - 2), Math.round(wy + 8), 2, 1);
          } else if (t.seed > 0.72) {
            this.animTiles.push([x, y, wx, wy, 'grass', isSnow ? RAMPS.snow[2] : grass[4]]);
          } else if (!isSnow && t.seed < 0.08) {
            // Tiny wild daisy / sakura petal accent dots on open meadow
            c.fillStyle = this.season === 'spring' ? RAMPS.sakura[3] : this.season === 'autumn' ? RAMPS.maple[3] : RAMPS.paper[1];
            c.fillRect(Math.round(wx - 2), Math.round(wy + 7), 1, 1);
            c.fillRect(Math.round(wx + 3), Math.round(wy + 9), 1, 1);
          }
        }

        // Subtle AO strip where a taller terrace stands directly behind-left
        const bl = y > 0 ? this.world.tiles[tileIndex(size, x, y - 1)] : null;
        if (bl && bl.elev > t.elev) {
          c.fillStyle = 'rgba(22, 26, 44, 0.22)';
          c.fillRect(Math.round(wx - 8), Math.round(wy + 2), 16, 2);
        }
      }
    }

    // Paint charming lily pads + lotus blooms in the koi pond
    const lotusCoords: Array<[number, number, boolean]> = [
      [17.6, 15.0, true],
      [19.0, 15.5, false],
      [18.3, 16.0, true],
      [17.2, 15.8, false],
    ];
    for (const [lx, ly, bloom] of lotusCoords) {
      const [px, py] = this.tileToWorld(lx, ly, 0);
      c.fillStyle = isSnow ? RAMPS.pine[0] : RAMPS.grass[1];
      c.fillRect(Math.round(px - 2), Math.round(py + 6), 5, 3);
      c.fillStyle = isSnow ? RAMPS.snow[2] : RAMPS.grass[3];
      c.fillRect(Math.round(px - 1), Math.round(py + 6), 3, 2);
      // Leaf notch
      c.fillStyle = RAMPS.water[1];
      c.fillRect(Math.round(px + 2), Math.round(py + 7), 1, 1);
      if (bloom && !isSnow) {
        c.fillStyle = RAMPS.sakura[3];
        c.fillRect(Math.round(px), Math.round(py + 5), 2, 2);
        c.fillStyle = RAMPS.paper[2];
        c.fillRect(Math.round(px), Math.round(py + 5), 1, 1);
      }
    }

    c.restore();
    this.terrainDirty = false;
  }

  private renderWorld() {
    if (this.skyDirty) this.bakeSkyAndLight();
    if (this.terrainDirty) this.bakeTerrain();
    if (this.objectsDirty) {
      this.sortedObjects = [...this.world.objects].sort(
        (a, b) => a.tx + a.ty - (b.tx + b.ty) || a.tx - b.tx
      );
      this.objectsDirty = false;
    }

    const c = this.ctx;
    const bw = this.buffer.width;
    const bh = this.buffer.height;
    const grade = getTimeGrade(this.timeOfDay);

    // 1. Pre-baked sky, sun/moon, horizon mountains, and seamless deep ocean
    c.drawImage(this.skyCanvas, 0, 0);

    // Subtle twinkling stars + night shooting star
    if (grade.stars && this.weather !== 'rain') {
      const starMaxY = Math.round(bh * 0.2);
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

    // Whole-pixel camera offset (fractional remainder applied in blitToScreen!)
    const camXi = Math.floor(this.camX);
    const camYi = Math.floor(this.camY);
    const ox = Math.floor(bw / 2) - camXi;
    const oy = Math.floor(bh / 2) - camYi;

    c.save();
    c.translate(ox, oy);

    // 2. Single drawImage for all 784 static terrain tiles, cliffs, strata & depth bands!
    c.drawImage(this.terrainCanvas, -this.terrainOriginX, -this.terrainOriginY);

    const shimmerFrame = Math.floor(this.elapsed * 3) % 4;
    const windPhase = this.elapsed * (this.weather === 'windy' ? 4.2 : 1.9);

    // 3. Lightweight animated water shimmer & lapping shoreline foam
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

    // 4. Swaying rice paddy stalks & windy grass tufts
    for (let i = 0; i < this.animTiles.length; i++) {
      const [x, y, wx, wy, kind, col] = this.animTiles[i];
      c.fillStyle = col;
      if (kind === 'paddy') {
        const sway = Math.round(Math.sin(windPhase + x * 0.6) * 0.6);
        for (const px of [-6, -2, 2, 6]) {
          c.fillRect(Math.round(wx + px + sway), Math.round(wy + 5), 1, 3);
          c.fillRect(Math.round(wx + px - 1), Math.round(wy + 9), 1, 3);
        }
      } else {
        // Curved 3-blade grass tuft with subtle dark root dot (never stiff straight sticks)
        const sway = Math.sin(windPhase + x * 0.5 + y * 0.4) > 0.25 ? 1 : 0;
        const gx = Math.round(wx);
        const gy = Math.round(wy + 8);
        c.fillStyle = 'rgba(20, 42, 34, 0.35)';
        c.fillRect(gx - 1, gy + 1, 4, 1);
        c.fillStyle = col;
        c.fillRect(gx - 1, gy, 1, 1);
        c.fillRect(gx - 2 + sway, gy - 1, 1, 1);
        c.fillRect(gx + 1, gy, 1, 1);
        c.fillRect(gx + 1 + sway, gy - 2, 1, 2);
        c.fillRect(gx + 3, gy, 1, 1);
      }
    }

    // 5. Swimming koi inside the pond + expanding rain/koi ripples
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

    for (const k of this.kois) {
      const [kx, ky] = this.tileToWorld(k.x, k.y, 0);
      const dx = Math.round(Math.cos(k.ang));
      const dy = Math.round(Math.sin(k.ang));
      const wag = Math.sin(this.elapsed * 9 + k.speed * 20) > 0 ? 1 : -1;
      // Koi shadow + directional head/body + animated wagging tail
      c.fillStyle = 'rgba(10, 28, 36, 0.45)';
      c.fillRect(Math.round(kx), Math.round(ky + 8), 3, 2);
      c.fillStyle = k.color;
      c.fillRect(Math.round(kx), Math.round(ky + 7), 3, 2);
      c.fillStyle = k.color === '#FAF0DC' ? '#E85A3C' : '#FAF0DC';
      c.fillRect(Math.round(kx + dx), Math.round(ky + 7), 1, 1);
      c.fillStyle = k.color;
      c.fillRect(Math.round(kx - dx * 2), Math.round(ky + 7 + (dy === 0 ? wag : 0)), 1, 1);
    }

    // 6. Depth-sorted objects (cached array, no per-frame sort!)
    const size = this.world.size;
    const isSnow = this.season === 'winter' || this.weather === 'snow';
    const lights = this.lightsBuf;
    lights.length = 0;

    for (let i = 0; i < this.sortedObjects.length; i++) {
      const obj = this.sortedObjects[i];
      const tile = this.world.tiles[tileIndex(size, obj.tx, obj.ty)];
      if (!tile) continue;
      const def = ITEM_MAP[obj.id];
      const [wx, wy] = this.tileToWorld(obj.tx, obj.ty, tile.elev);

      const frame =
        obj.id === 'watermill'
          ? Math.floor(this.elapsed * 6) % 8
          : def && def.frames > 1
          ? Math.floor((windPhase + obj.tx * 0.45 + obj.ty * 0.35) * 1.4) & 3
          : 0;

      const sp = getSprite(
        obj.id,
        this.season,
        grade.lightsOn,
        obj.variant,
        obj.facing,
        frame,
        isSnow
      );

      let popOffset = 0;
      const popEnd = this.popEnds.get(obj.uid);
      if (popEnd !== undefined) {
        const rem = popEnd - this.elapsed;
        if (rem <= 0) this.popEnds.delete(obj.uid);
        else popOffset = -Math.round(Math.sin((rem / 0.22) * Math.PI) * 4);
      }

      c.drawImage(
        sp.canvas,
        Math.round(wx - sp.anchorX),
        Math.round(wy + TILE_H / 2 - sp.anchorY + popOffset)
      );

      if (grade.lightsOn && def?.emitsLight) {
        const lx = wx + (def.lightOffsetX ?? 0) * (obj.facing % 2 === 1 ? -1 : 1);
        const ly = wy + (def.lightOffsetY ?? -6);
        lights.push([lx, ly, def.lightRadius ?? 20]);
      }
    }

    // 7. Ghost placement preview
    if (this.hoverTile && (this.activeTool || this.eraser)) {
      const [hx, hy] = this.hoverTile;
      const tile = this.world.tiles[tileIndex(size, hx, hy)];
      if (tile) {
        const [wx, wy] = this.tileToWorld(hx, hy, tile.elev);
        const valid = this.eraser
          ? true
          : this.activeTool
          ? this.canPlace(hx, hy, this.activeTool)
          : false;
        c.globalAlpha = 0.55;
        this.drawDiamondTo(c, wx, wy, valid ? '#5BD47A' : '#E05252');
        c.globalAlpha = 1;

        if (!this.eraser && this.activeTool) {
          const def = ITEM_MAP[this.activeTool];
          if (def && def.kind === 'prop') {
            const sp = getSprite(
              def.id,
              this.season,
              grade.lightsOn,
              this.variant % def.variants,
              def.hasFacings ? this.facing : 0,
              0,
              isSnow
            );
            c.globalAlpha = 0.65;
            c.drawImage(
              sp.canvas,
              Math.round(wx - sp.anchorX),
              Math.round(wy + TILE_H / 2 - sp.anchorY)
            );
            c.globalAlpha = 1;
          }
        }
      }
    }

    // 8. Detailed multi-depth particles (rain streaks, splashes, snow crystals, smoke, butterflies, fireflies)
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const px = Math.round(p.x);
      const py = Math.round(p.y - p.z);
      c.fillStyle = p.color;
      if (p.kind === 'rain') {
        const len = 4 + p.depth * 2;
        c.globalAlpha = p.depth === 0 ? 0.35 : p.depth === 1 ? 0.65 : 0.9;
        for (let s = 0; s < len; s++) {
          c.fillRect(px - (s >> 1), py + s, 1, 1);
        }
        c.globalAlpha = 1;
      } else if (p.kind === 'splash') {
        c.globalAlpha = 1 - p.life / p.maxLife;
        c.fillRect(px, py, 1, 1);
        c.globalAlpha = 1;
      } else if (p.kind === 'snow') {
        c.globalAlpha = p.depth === 0 ? 0.45 : p.depth === 1 ? 0.78 : 1;
        if (p.depth === 2) {
          // Crisp star-crystal snowflake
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
      } else if (p.kind === 'petal') {
        const spin = Math.floor(this.elapsed * 6 + p.phase) % 4;
        c.fillRect(px, py, spin % 2 === 0 ? 2 : 1, spin < 2 ? 1 : 2);
      } else {
        c.globalAlpha = 1 - p.life / p.maxLife;
        c.fillRect(px, py, 2, 2);
        c.globalAlpha = 1;
      }
    }

    // 9. Flying birds with 2-frame wing flaps + ground shadows
    const flap = Math.floor(this.elapsed * 6) % 2;
    for (const b of this.birds) {
      const bx = Math.round(b.x);
      const by = Math.round(b.y - b.z);
      c.fillStyle = 'rgba(20,24,38,0.28)';
      c.fillRect(bx, Math.round(b.y), 3, 1);
      c.fillStyle = '#F7F1E8';
      c.fillRect(bx, by, 2, 1);
      c.fillRect(bx - 1, by + (flap ? -1 : 1), 1, 1);
      c.fillRect(bx + 2, by + (flap ? -1 : 1), 1, 1);
    }

    c.restore();

    // 10. Drifting dithered cloud shadows over the island/ocean (below horizon)
    if (grade.cloudAlpha > 0) {
      c.save();
      c.beginPath();
      const hy = Math.round(bh * 0.25);
      c.rect(0, hy, bw, bh - hy);
      c.clip();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = grade.cloudAlpha;
      const cxOff = Math.round(this.elapsed * 5) % this.cloudCanvas.width;
      const cyOff = Math.round(this.elapsed * 2) % this.cloudCanvas.height;
      for (let y = hy - this.cloudCanvas.height; y < bh + this.cloudCanvas.height; y += this.cloudCanvas.height) {
        for (let x = -this.cloudCanvas.width; x < bw + this.cloudCanvas.width; x += this.cloudCanvas.width) {
          c.drawImage(this.cloudCanvas, x + cxOff, y + cyOff);
        }
      }
      c.restore();
    }

    // 11. Hue-shifted multiply shadow grade + weather overcast/rain tint
    if (grade.multiplyAlpha > 0) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = grade.multiplyAlpha;
      c.fillStyle = grade.multiplyColor;
      c.fillRect(0, 0, bw, bh);
      c.restore();
    }
    if (this.weather === 'rain') {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = 0.24;
      c.fillStyle = '#5E7C94';
      c.fillRect(0, 0, bw, bh);
      c.restore();
    }

    // 12. Directional top-left sunlit -> bottom-right shadow wash + rays + vignette
    c.drawImage(this.lightCanvas, 0, 0);

    // 12b. Soft distant lightning flash during rainstorms
    if (this.flashAlpha > 0.01) {
      c.fillStyle = `rgba(220, 240, 255, ${this.flashAlpha})`;
      c.fillRect(0, 0, bw, bh);
    }

    // 13. Warm gently flickering lantern & window glow halos
    if (lights.length > 0) {
      c.save();
      c.translate(ox, oy);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lights.length; i++) {
        const [lx, ly, r] = lights[i];
        const flicker = 0.92 + 0.08 * Math.sin(this.elapsed * 4.7 + i * 2.1);
        const s = r * 2;
        c.globalAlpha = flicker;
        c.drawImage(this.glowSprite, Math.round(lx - r), Math.round(ly - r), s, s);
      }
      c.globalAlpha = 1;
      c.restore();
    }
  }

  private blitToScreen() {
    // Apply camera sub-pixel remainder only on the final integer-scaled blit
    const fracX = this.camX - Math.floor(this.camX);
    const fracY = this.camY - Math.floor(this.camY);
    this.displayCtx.imageSmoothingEnabled = false;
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
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.elapsed += dt;
      this.updateParticles(dt);
      this.renderWorld();
      this.blitToScreen();
    } else {
      this.lastTs = ts;
    }
    this.rafId = window.requestAnimationFrame(this.loop);
  };
}
