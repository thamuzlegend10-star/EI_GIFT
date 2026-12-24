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
  private cloudCanvas: HTMLCanvasElement;
  private glowSprite: HTMLCanvasElement;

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

    this.cloudCanvas = this.buildCloudPattern();
    this.glowSprite = this.buildDitherGlow();

    this.callbacks = callbacks;
    this.world = loadWorld();

    // Center camera on the shrine/pond heart of the island
    this.camX = 0;
    this.camY = (this.world.size * TILE_H) / 2 - 10;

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
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const half = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - half, y - half) / half;
        if (d < 1 && bayerThreshold(x, y) < (1 - d) * (1 - d) * 0.85) {
          const i = (y * size + x) * 4;
          img.data[i] = 255;
          img.data[i + 1] = 210;
          img.data[i + 2] = 128;
          img.data[i + 3] = 140;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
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
    this.buffer.width = Math.max(120, Math.ceil(w / this.zoom) + 2);
    this.buffer.height = Math.max(80, Math.ceil(h / this.zoom) + 2);
    this.ctx.imageSmoothingEnabled = false;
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
    this.timeOfDay = t;
    islandAudio.playUi();
  }

  setSeason(s: Season) {
    this.season = s;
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
    this.scheduleSave();
    this.notifyHistory();
    islandAudio.playErase();
  }

  redo() {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(cloneWorld(this.world));
    this.world = next;
    this.scheduleSave();
    this.notifyHistory();
    islandAudio.playPlace();
  }

  resetWorld() {
    this.pushUndo();
    this.world = createInitialWorld();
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
      this.camX -= dx / this.zoom;
      this.camY -= dy / this.zoom;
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
        this.spawnDust(tx, ty, tile.elev);
        this.scheduleSave();
        this.notifyHistory();
        islandAudio.playErase();
      } else if (tile.path !== 'none') {
        this.pushUndo();
        tile.path = 'none';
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
    this.world.objects.push({
      uid: nextUid(),
      id: def.id,
      tx,
      ty,
      variant: this.variant % def.variants,
      facing: def.hasFacings ? this.facing : 0,
      popTimer: 0.22,
    });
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
        this.particles.splice(i, 1);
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
      if (Math.hypot((nx - 18.2) / 1.2, (ny - 14.5) / 0.95) < 1.55) {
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

  private drawDiamond(
    wx: number,
    wy: number,
    color: string
  ) {
    const c = this.ctx;
    c.fillStyle = color;
    const x = Math.round(wx);
    const y = Math.round(wy);
    for (let dy = 0; dy < TILE_H; dy++) {
      const half = dy < TILE_H / 2 ? (dy + 1) * 2 : (TILE_H - dy) * 2;
      c.fillRect(x - half, y + dy, half * 2, 1);
    }
  }

  private drawTileSides(wx: number, wy: number, h: number, leftCol: string, rightCol: string) {
    const c = this.ctx;
    const x = Math.round(wx);
    const y = Math.round(wy);
    const sh = Math.round(h);
    if (sh <= 0) return;

    // Left cliff face
    c.fillStyle = leftCol;
    for (let dx = -TILE_W / 2; dx < 0; dx++) {
      const topY = y + TILE_H / 2 + Math.floor(((dx + TILE_W / 2) * (TILE_H / 2)) / (TILE_W / 2));
      c.fillRect(x + dx, topY, 1, sh);
    }
    // Right cliff face
    c.fillStyle = rightCol;
    for (let dx = 0; dx < TILE_W / 2; dx++) {
      const topY = y + TILE_H - Math.floor((dx * (TILE_H / 2)) / (TILE_W / 2));
      c.fillRect(x + dx, topY, 1, sh);
    }
  }

  private renderWorld() {
    const c = this.ctx;
    const bw = this.buffer.width;
    const bh = this.buffer.height;
    const grade = getTimeGrade(this.timeOfDay);
    const grass = getGrassRamp(this.season);

    // Sky / deep ocean backdrop
    c.fillStyle = RAMPS.water[0];
    c.fillRect(0, 0, bw, bh);

    // Soft distant horizon gradient
    const skyH = Math.floor(bh * 0.28);
    for (let y = 0; y < skyH; y++) {
      if (bayerThreshold(0, y) > y / skyH) {
        c.fillStyle = grade.skyTop;
        c.fillRect(0, y, bw, 1);
      }
    }

    // Whole-pixel camera offset
    const camXi = Math.round(this.camX);
    const camYi = Math.round(this.camY);
    const ox = Math.floor(bw / 2) - camXi;
    const oy = Math.floor(bh / 2) - camYi;

    c.save();
    c.translate(ox, oy);

    const size = this.world.size;
    const shimmerFrame = Math.floor(this.elapsed * 3) % 4;
    const windPhase = this.elapsed * (this.weather === 'windy' ? 4.2 : 1.9);

    // Render terrain back-to-front
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const t: TileData = this.world.tiles[tileIndex(size, x, y)];
        const [wx, wy] = this.tileToWorld(x, y, t.elev);

        if (t.ground === 'water') {
          // Animated turquoise depth bands
          const isPond = Math.hypot((x - 18.2) / 1.4, (y - 14.5) / 1.1) < 2.6;
          const adjLand =
            (x > 0 && this.world.tiles[tileIndex(size, x - 1, y)].ground !== 'water') ||
            (x < size - 1 && this.world.tiles[tileIndex(size, x + 1, y)].ground !== 'water') ||
            (y > 0 && this.world.tiles[tileIndex(size, x, y - 1)].ground !== 'water') ||
            (y < size - 1 && this.world.tiles[tileIndex(size, x, y + 1)].ground !== 'water');

          const col = isPond
            ? RAMPS.water[2]
            : adjLand
            ? RAMPS.water[2]
            : (x + y + shimmerFrame) % 7 === 0
            ? RAMPS.water[2]
            : RAMPS.water[1];
          this.drawDiamond(wx, wy, col);

          // Animated lapping shoreline foam
          if (adjLand) {
            const lap = (shimmerFrame + x + y) % 3 === 0;
            c.fillStyle = RAMPS.water[4];
            if (lap) {
              c.fillRect(Math.round(wx - 5), Math.round(wy + 6), 4, 1);
              c.fillRect(Math.round(wx + 2), Math.round(wy + 9), 5, 1);
            }
          }
          continue;
        }

        // Earth cliff sides under raised terrace edges
        const sideH = t.elev * ELEV_H + 6;
        const leftCol = t.ground === 'sand' ? RAMPS.sand[0] : RAMPS.earth[2];
        const rightCol = t.ground === 'sand' ? '#846041' : RAMPS.earth[1];
        this.drawTileSides(wx, wy, sideH, leftCol, rightCol);

        // Top tile surface with large-scale subtle variation
        let topCol =
          t.ground === 'sand'
            ? t.seed > 0.5
              ? RAMPS.sand[2]
              : RAMPS.sand[1]
            : t.seed > 0.68
            ? grass[3]
            : t.seed > 0.25
            ? grass[2]
            : grass[1];

        if (t.path === 'stone') {
          topCol = t.seed > 0.5 ? RAMPS.stone[2] : RAMPS.stone[3];
        } else if (t.path === 'dirt') {
          topCol = RAMPS.sand[0];
        } else if (t.path === 'gravel') {
          topCol = RAMPS.stone[2];
        } else if (t.path === 'paddy') {
          topCol = getPaddyColor(this.season, 0);
        }

        this.drawDiamond(wx, wy, topCol);

        // Stone path joints or rice paddy stalks
        if (t.path === 'stone') {
          c.fillStyle = RAMPS.stone[1];
          c.fillRect(Math.round(wx - 3), Math.round(wy + 6), 1, 3);
          c.fillRect(Math.round(wx + 4), Math.round(wy + 8), 2, 1);
        } else if (t.path === 'paddy') {
          const sway = Math.round(Math.sin(windPhase + x * 0.6) * 0.6);
          c.fillStyle = getPaddyColor(this.season, 2);
          for (const px of [-6, -2, 2, 6]) {
            c.fillRect(Math.round(wx + px + sway), Math.round(wy + 5), 1, 3);
            c.fillRect(Math.round(wx + px - 1), Math.round(wy + 9), 1, 3);
          }
        } else if (t.ground === 'grass' && t.path === 'none' && t.seed > 0.72) {
          // Windy grass tufts
          const sway = Math.sin(windPhase + x * 0.5 + y * 0.4) > 0.2 ? 1 : 0;
          c.fillStyle = grass[4];
          c.fillRect(Math.round(wx + sway), Math.round(wy + 6), 1, 2);
          c.fillRect(Math.round(wx + 2), Math.round(wy + 8), 1, 2);
        }
      }
    }

    // Swimming koi inside translucent pond
    for (const k of this.kois) {
      const [kx, ky] = this.tileToWorld(k.x, k.y, 0);
      c.fillStyle = k.color;
      c.fillRect(Math.round(kx), Math.round(ky + 7), 3, 2);
      c.fillStyle = RAMPS.water[4];
      if (Math.sin(this.elapsed * 4 + k.x) > 0.4) {
        c.fillRect(Math.round(kx - 1), Math.round(ky + 8), 1, 1);
      }
    }

    // Depth-sorted objects (sort by tile-space front corner x + y)
    const sorted = [...this.world.objects].sort(
      (a, b) => a.tx + a.ty - (b.tx + b.ty) || a.tx - b.tx
    );

    const lightsToDraw: Array<[number, number, number]> = [];

    for (const obj of sorted) {
      const tile = this.world.tiles[tileIndex(size, obj.tx, obj.ty)];
      if (!tile) continue;
      const def = ITEM_MAP[obj.id];
      const [wx, wy] = this.tileToWorld(obj.tx, obj.ty, tile.elev);

      // Local wind-wave frame pick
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
      if (obj.popTimer && obj.popTimer > 0) {
        obj.popTimer = Math.max(0, obj.popTimer - 0.016);
        popOffset = -Math.round(Math.sin((obj.popTimer / 0.22) * Math.PI) * 4);
      }

      const drawX = Math.round(wx - sp.anchorX);
      const drawY = Math.round(wy + TILE_H / 2 - sp.anchorY + popOffset);
      c.drawImage(sp.canvas, drawX, drawY);

      if (grade.lightsOn && def?.emitsLight) {
        lightsToDraw.push([wx, wy - 4, def.lightRadius ?? 20]);
      }
    }

    // Ghost placement preview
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
        this.drawDiamond(wx, wy, valid ? '#5BD47A' : '#E05252');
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

    // Pooled particles
    for (const p of this.particles) {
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

    // Flying birds with 2-frame wing flaps + ground shadows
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

    // Drifting dithered cloud shadows (multiply blend, snapped to whole pixels)
    if (grade.cloudAlpha > 0) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = grade.cloudAlpha;
      const cxOff = Math.round(this.elapsed * 6) % this.cloudCanvas.width;
      const cyOff = Math.round(this.elapsed * 2) % this.cloudCanvas.height;
      for (let y = -this.cloudCanvas.height; y < bh + this.cloudCanvas.height; y += this.cloudCanvas.height) {
        for (let x = -this.cloudCanvas.width; x < bw + this.cloudCanvas.width; x += this.cloudCanvas.width) {
          c.drawImage(this.cloudCanvas, x + cxOff, y + cyOff);
        }
      }
      c.restore();
    }

    // Time-of-day atmospheric color grade
    if (grade.ambientDark > 0) {
      c.fillStyle =
        this.timeOfDay === 'night'
          ? `rgba(14, 22, 48, ${grade.ambientDark})`
          : this.timeOfDay === 'dusk'
          ? `rgba(92, 44, 58, ${grade.ambientDark})`
          : `rgba(110, 72, 92, ${grade.ambientDark})`;
      c.fillRect(0, 0, bw, bh);
    }

    // Warm dithered lantern & window glow halos
    if (lightsToDraw.length > 0) {
      c.save();
      c.translate(ox, oy);
      c.globalCompositeOperation = 'lighter';
      for (const [lx, ly, r] of lightsToDraw) {
        const s = r * 2;
        c.drawImage(this.glowSprite, Math.round(lx - r), Math.round(ly - r), s, s);
      }
      c.restore();
    }
  }

  private blitToScreen() {
    const dw = this.displayCanvas.width;
    const dh = this.displayCanvas.height;
    this.displayCtx.imageSmoothingEnabled = false;
    this.displayCtx.drawImage(
      this.buffer,
      0,
      0,
      this.buffer.width,
      this.buffer.height,
      0,
      0,
      this.buffer.width * this.zoom,
      this.buffer.height * this.zoom
    );
    // Keep unused dimensions lint-clean
    if (dw < 0 || dh < 0) return;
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
