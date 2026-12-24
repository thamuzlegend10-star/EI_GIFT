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
  kind: 'petal' | 'dust' | 'firefly' | 'rain' | 'snow' | 'butterfly';
  color: string;
  phase: number;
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
      { x: 18.0, y: 14.2, ang: 0.4, speed: 0.45, color: '#E85A3C' },
      { x: 18.6, y: 14.9, ang: 2.3, speed: 0.36, color: '#FAF0DC' },
      { x: 17.6, y: 14.8, ang: -1.1, speed: 0.42, color: '#F0A848' },
      { x: 18.9, y: 14.1, ang: 1.5, speed: 0.3, color: '#E85A3C' },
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
    this.weather = w;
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
      });
    }
  }

  private updateParticles(dt: number) {
    const wind = this.weather === 'windy' ? 28 : 11;
    // Ambient spawns
    if (this.particles.length < 75) {
      if (this.season === 'spring' || this.season === 'autumn') {
        if (Math.random() < (this.weather === 'windy' ? 0.65 : 0.28)) {
          this.particles.push({
            x: (Math.random() - 0.5) * 440 + this.camX,
            y: this.camY - 120 + Math.random() * 240,
            z: 50 + Math.random() * 30,
            vx: wind + Math.random() * 8,
            vy: 6 + Math.random() * 6,
            vz: -11 - Math.random() * 6,
            life: 0,
            maxLife: 5.5,
            kind: 'petal',
            color: this.season === 'spring' ? RAMPS.sakura[3] : RAMPS.maple[3],
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
      if (this.timeOfDay === 'night' || this.timeOfDay === 'dusk') {
        if (Math.random() < 0.16) {
          this.particles.push({
            x: (Math.random() - 0.5) * 320,
            y: 120 + Math.random() * 200,
            z: 6 + Math.random() * 22,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 5,
            vz: 2,
            life: 0,
            maxLife: 4.0,
            kind: 'firefly',
            color: '#FFE999',
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
      if (this.weather === 'rain') {
        for (let k = 0; k < 2; k++) {
          this.particles.push({
            x: this.camX + (Math.random() - 0.5) * 420,
            y: this.camY - 160 + Math.random() * 260,
            z: 70,
            vx: -18,
            vy: 42,
            vz: -120,
            life: 0,
            maxLife: 0.7,
            kind: 'rain',
            color: '#B8E0E8',
            phase: 0,
          });
        }
      }
      if (this.weather === 'snow' || this.season === 'winter') {
        if (Math.random() < 0.4) {
          this.particles.push({
            x: this.camX + (Math.random() - 0.5) * 420,
            y: this.camY - 150 + Math.random() * 240,
            z: 68,
            vx: 6,
            vy: 10,
            vz: -16,
            life: 0,
            maxLife: 4.2,
            kind: 'snow',
            color: RAMPS.snow[2],
            phase: Math.random() * 6,
          });
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife || p.z < 0) {
        const last = this.particles.pop()!;
        if (i < this.particles.length) this.particles[i] = last;
        continue;
      }
      p.x += p.vx * dt + (p.kind === 'petal' || p.kind === 'snow' ? Math.sin(this.elapsed * 2 + p.phase) * 0.25 : 0);
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.kind === 'dust') p.vz -= 42 * dt;
    }

    // Koi gentle swimming inside the pond bounds
    for (const k of this.kois) {
      k.ang += Math.sin(this.elapsed * 0.9 + k.speed * 10) * dt * 0.6;
      const nx = k.x + Math.cos(k.ang) * k.speed * dt;
      const ny = k.y + Math.sin(k.ang) * k.speed * dt;
      if (Math.hypot((nx - 18.0) / 1.2, (ny - 14.5) / 0.95) < 1.5) {
        k.x = nx;
        k.y = ny;
      } else {
        k.ang += Math.PI * 0.65;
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

    // 7. Pre-bake diagonal top-left -> bottom-right light wash canvas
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
    lc.globalAlpha = 1;

    this.skyDirty = false;
  }

  /** Pre-bake static terrain, terraced cliffs, strata, AO contact edges & Bayer-dithered ocean bands */
  private bakeTerrain() {
    const size = this.world.size;
    const c = this.terrainCanvas.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, this.terrainCanvas.width, this.terrainCanvas.height);

    const grass = getGrassRamp(this.season);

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
          const isPond = Math.hypot((x - 18.0) / 1.4, (y - 14.5) / 1.2) < 2.6;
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
            ? RAMPS.sand[2]
            : this.season === 'winter'
            ? RAMPS.snow[1]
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

        // Top tile surface using smooth meadow clusters (zero diamond checkerboard!)
        const meadow =
          Math.sin(x * 0.55 + Math.cos(y * 0.45) * 1.1) *
          Math.cos(y * 0.5 - Math.sin(x * 0.4) * 0.8);
        let topCol =
          t.ground === 'sand'
            ? meadow > 0.25
              ? RAMPS.sand[1]
              : RAMPS.sand[2]
            : meadow > 0.36
            ? grass[3]
            : grass[2];

        if (t.path === 'stone') {
          topCol = RAMPS.stone[2];
        } else if (t.path === 'dirt') {
          topCol = RAMPS.sand[0];
        } else if (t.path === 'gravel') {
          topCol = RAMPS.stone[2];
        } else if (t.path === 'paddy') {
          topCol = getPaddyColor(this.season, 0);
        }

        this.drawDiamondTo(c, wx, wy, topCol);

        // Subtle organic micro-variation pixels inside grass so seams disappear
        if (t.ground === 'grass' && t.path === 'none') {
          if (t.seed > 0.55) {
            c.fillStyle = meadow > 0.36 ? grass[2] : grass[3];
            c.fillRect(Math.round(wx - 6 + ((t.seed * 13) | 0) % 10), Math.round(wy + 6), 3, 2);
          }
          if (t.seed < 0.28) {
            c.fillStyle = grass[1];
            c.fillRect(Math.round(wx + 2), Math.round(wy + 9), 3, 1);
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

        // Stone path joints or sand pebbles
        if (t.path === 'stone') {
          c.fillStyle = RAMPS.stone[1];
          c.fillRect(Math.round(wx - 4), Math.round(wy + 5), 2, 1);
          c.fillRect(Math.round(wx + 2), Math.round(wy + 8), 3, 1);
          c.fillRect(Math.round(wx - 1), Math.round(wy + 11), 2, 1);
        } else if (t.ground === 'sand' && t.seed > 0.78) {
          c.fillStyle = RAMPS.sand[0];
          c.fillRect(Math.round(wx - 3), Math.round(wy + 7), 1, 1);
          c.fillRect(Math.round(wx + 4), Math.round(wy + 9), 1, 1);
        } else if (t.path === 'paddy') {
          this.animTiles.push([x, y, wx, wy, 'paddy', getPaddyColor(this.season, 2)]);
        } else if (t.ground === 'grass' && t.path === 'none' && t.seed > 0.72) {
          this.animTiles.push([x, y, wx, wy, 'grass', grass[4]]);
        }

        // Subtle AO strip where a taller terrace stands directly behind-left
        const bl = y > 0 ? this.world.tiles[tileIndex(size, x, y - 1)] : null;
        if (bl && bl.elev > t.elev) {
          c.fillStyle = 'rgba(22, 26, 44, 0.22)';
          c.fillRect(Math.round(wx - 8), Math.round(wy + 2), 16, 2);
        }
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

    // Subtle twinkling stars at dawn/dusk/night
    if (grade.stars) {
      const starMaxY = Math.round(bh * 0.2);
      c.fillStyle = '#FFF9E8';
      for (let i = 0; i < this.stars.length; i++) {
        const [sx, sy, sz] = this.stars[i];
        if (Math.sin(this.elapsed * 2.2 + i * 1.7) > -0.25) {
          c.fillRect(Math.round(sx * bw), Math.round(sy * starMaxY), sz, sz);
        }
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
        const sway = Math.sin(windPhase + x * 0.5 + y * 0.4) > 0.2 ? 1 : 0;
        c.fillRect(Math.round(wx + sway), Math.round(wy + 6), 1, 2);
        c.fillRect(Math.round(wx + 2), Math.round(wy + 8), 1, 2);
      }
    }

    // 5. Swimming koi inside the pond
    for (const k of this.kois) {
      const [kx, ky] = this.tileToWorld(k.x, k.y, 0);
      c.fillStyle = k.color;
      c.fillRect(Math.round(kx), Math.round(ky + 7), 3, 2);
      if (Math.sin(this.elapsed * 4 + k.x) > 0.4) {
        c.fillStyle = RAMPS.water[4];
        c.fillRect(Math.round(kx - 1), Math.round(ky + 8), 1, 1);
      }
    }

    // 6. Depth-sorted objects (cached array, no per-frame sort!)
    const size = this.world.size;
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
        frame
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
              0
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

    // 8. Pooled particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const px = Math.round(p.x);
      const py = Math.round(p.y - p.z);
      c.fillStyle = p.color;
      if (p.kind === 'rain') {
        c.fillRect(px, py, 1, 5);
      } else if (p.kind === 'firefly') {
        if (Math.sin(this.elapsed * 5 + p.phase) > 0) {
          c.fillRect(px, py, 2, 2);
        }
      } else {
        c.fillRect(px, py, p.kind === 'dust' ? 2 : 1, p.kind === 'dust' ? 2 : 1);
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

    // 11. Hue-shifted multiply shadow grade (keeps colors rich, never muddy flat alpha)
    if (grade.multiplyAlpha > 0) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = grade.multiplyAlpha;
      c.fillStyle = grade.multiplyColor;
      c.fillRect(0, 0, bw, bh);
      c.restore();
    }

    // 12. Directional top-left sunlit -> bottom-right shadow gradient wash
    c.drawImage(this.lightCanvas, 0, 0);

    // 13. Warm dithered lantern & window glow halos
    if (lights.length > 0) {
      c.save();
      c.translate(ox, oy);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lights.length; i++) {
        const [lx, ly, r] = lights[i];
        const s = r * 2;
        c.drawImage(this.glowSprite, Math.round(lx - r), Math.round(ly - r), s, s);
      }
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
