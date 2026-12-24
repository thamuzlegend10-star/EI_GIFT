import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CloudSun,
  Eraser,
  Hammer,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { type Season, type TimeOfDay, type Weather } from './palette';
import { ITEM_DEFS, type ItemCategory, getSprite } from './sprites';
import { IslandEngine } from './IslandEngine';
import { islandAudio } from './audio';

const CATEGORIES: Array<{ id: ItemCategory; label: string }> = [
  { id: 'nature', label: 'Nature' },
  { id: 'buildings', label: 'Buildings' },
  { id: 'decor', label: 'Decor' },
  { id: 'lights', label: 'Lights' },
  { id: 'paths', label: 'Paths' },
  { id: 'terrain', label: 'Terrain' },
];

function SpriteThumb({ id, season }: { id: string; season: Season }) {
  const url = useMemo(() => {
    const def = ITEM_DEFS.find((d) => d.id === id);
    if (!def || def.kind !== 'prop') return null;
    const sp = getSprite(id, season, false, 0, 0, 0);
    return sp.canvas.toDataURL();
  }, [id, season]);

  if (!url) {
    const swatch: Record<string, string> = {
      path_stone: 'bg-[#949099]',
      path_dirt: 'bg-[#9C744E]',
      path_gravel: 'bg-[#B0ACB0]',
      path_clear: 'bg-[#336243] border border-dashed border-[#A3C866]/50',
      paddy: 'bg-[#417F66]',
      ter_raise: 'bg-[#8B5941]',
      ter_lower: 'bg-[#623D32]',
      ter_water: 'bg-[#33969F]',
      ter_sand: 'bg-[#E9CB92]',
      ter_grass: 'bg-[#4E864A]',
    };
    return (
      <span
        className={`w-7 h-7 rounded-md block ${swatch[id] ?? 'bg-[#4E864A]'}`}
      />
    );
  }

  return (
    <img
      src={url}
      alt={id}
      className="w-10 h-10 object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

interface IslandViewProps {
  onBack: () => void;
}

export function IslandView({ onBack }: IslandViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IslandEngine | null>(null);

  const [panel, setPanel] = useState<'none' | 'build' | 'env'>('none');
  const [category, setCategory] = useState<ItemCategory>('nature');
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [eraser, setEraser] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [zoom, setZoom] = useState(3);
  const [time, setTime] = useState<TimeOfDay>('noon');
  const [season, setSeason] = useState<Season>('spring');
  const [weather, setWeather] = useState<Weather>('clear');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new IslandEngine(canvas, {
      onHistoryChange: (u, r) => {
        setCanUndo(u);
        setCanRedo(r);
      },
    });
    engineRef.current = engine;
    setZoom(engine.getZoom());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTool(null);
        setEraser(false);
        setPanel('none');
        engine.setTool(null);
        engine.setEraser(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const pickTool = (id: string) => {
    const next = activeTool === id ? null : id;
    setActiveTool(next);
    setEraser(false);
    engineRef.current?.setTool(next);
    islandAudio.playUi();
  };

  const toggleEraser = () => {
    const next = !eraser;
    setEraser(next);
    setActiveTool(null);
    engineRef.current?.setEraser(next);
    islandAudio.playUi();
  };

  const changeZoom = (delta: number) => {
    const next = Math.max(2, Math.min(5, zoom + delta));
    setZoom(next);
    engineRef.current?.setZoom(next);
  };

  const filteredItems = ITEM_DEFS.filter((i) => i.category === category);

  return (
    <div className="fixed inset-0 z-50 bg-[#164454] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Top-left back button */}
      <button
        type="button"
        onClick={onBack}
        className="fixed top-4 left-4 z-30 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#10241D]/72 backdrop-blur-md border border-[#A8E0BE]/25 text-[#EAF7EE] text-xs font-medium hover:bg-[#163329]/85 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Gift</span>
      </button>

      {/* Top-right integer zoom pill */}
      <div className="fixed top-4 right-4 z-30 inline-flex items-center gap-1 px-2 py-1.5 rounded-full bg-[#10241D]/72 backdrop-blur-md border border-[#A8E0BE]/25 text-[#EAF7EE]">
        <button
          type="button"
          onClick={() => changeZoom(-1)}
          aria-label="Zoom out"
          className="p-1 hover:text-[#FFEBB8] cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="text-[11px] font-medium px-1.5 tabular-nums">
          {zoom}×
        </span>
        <button
          type="button"
          onClick={() => changeZoom(1)}
          aria-label="Zoom in"
          className="p-1 hover:text-[#FFEBB8] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hint line */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none whitespace-nowrap px-3.5 py-1 rounded-full bg-[#0E1E19]/60 backdrop-blur-sm text-[10px] sm:text-[11px] text-[#DFF3E6]/90">
        {eraser
          ? 'Click object or path to erase · Esc cancel'
          : activeTool
          ? 'Click to place · R rotate · V variant · Esc cancel'
          : 'Drag to pan · Scroll to zoom · Build to decorate'}
      </div>

      {/* Build inventory drawer */}
      {panel === 'build' && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,620px)] rounded-2xl bg-[#10241D]/82 backdrop-blur-md border border-[#A8E0BE]/25 p-3 sm:p-4 text-[#EAF7EE] shadow-2xl">
          <div className="flex items-center justify-between mb-3 gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-3 py-1 rounded-full text-[11px] whitespace-nowrap transition-colors cursor-pointer ${
                    category === c.id
                      ? 'bg-[#E3A857] text-[#120D0A] font-semibold'
                      : 'bg-[#1D3B30]/70 text-[#CFE6D8] hover:bg-[#274F40]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPanel('none')}
              aria-label="Close build panel"
              className="p-1 text-[#CFE6D8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-44 overflow-y-auto">
            {filteredItems.map((item) => {
              const selected = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => pickTool(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#E3A857]/25 border-[#E3A857] text-white'
                      : 'bg-[#183329]/65 border-transparent hover:border-[#A8E0BE]/35 text-[#DCEFE3]'
                  }`}
                >
                  <SpriteThumb id={item.id} season={season} />
                  <span className="text-[10px] leading-tight text-center">
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Time / Weather / Season panel */}
      {panel === 'env' && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,420px)] rounded-2xl bg-[#10241D]/84 backdrop-blur-md border border-[#A8E0BE]/25 p-4 text-[#EAF7EE] shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide">Atmosphere</span>
            <button
              type="button"
              onClick={() => setPanel('none')}
              aria-label="Close atmosphere panel"
              className="p-1 text-[#CFE6D8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-[11px]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="w-16 text-[#A9CEB8]">Time</span>
              {(['dawn', 'noon', 'dusk', 'night'] as TimeOfDay[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTime(t);
                    engineRef.current?.setTimeOfDay(t);
                  }}
                  className={`px-2.5 py-1 rounded-full capitalize cursor-pointer ${
                    time === t
                      ? 'bg-[#E3A857] text-[#120D0A] font-semibold'
                      : 'bg-[#1D3B30]/75 text-[#DCEFE3]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="w-16 text-[#A9CEB8]">Season</span>
              {(['spring', 'summer', 'autumn', 'winter'] as Season[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSeason(s);
                    engineRef.current?.setSeason(s);
                  }}
                  className={`px-2.5 py-1 rounded-full capitalize cursor-pointer ${
                    season === s
                      ? 'bg-[#E3A857] text-[#120D0A] font-semibold'
                      : 'bg-[#1D3B30]/75 text-[#DCEFE3]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="w-16 text-[#A9CEB8]">Weather</span>
              {(['clear', 'windy', 'rain', 'snow'] as Weather[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    setWeather(w);
                    engineRef.current?.setWeather(w);
                  }}
                  className={`px-2.5 py-1 rounded-full capitalize cursor-pointer ${
                    weather === w
                      ? 'bg-[#E3A857] text-[#120D0A] font-semibold'
                      : 'bg-[#1D3B30]/75 text-[#DCEFE3]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#A8E0BE]/15 flex justify-end">
            <button
              type="button"
              onClick={() => engineRef.current?.resetWorld()}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#E6B8A8] hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Island
            </button>
          </div>
        </div>
      )}

      {/* Glassy rounded dark-green bottom toolbar */}
      <nav
        aria-label="Island toolbar"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-full bg-[#10241D]/76 backdrop-blur-md border border-[#A8E0BE]/28 text-[#EAF7EE] shadow-[0_14px_38px_-12px_rgba(0,0,0,0.6)]"
      >
        <button
          type="button"
          onClick={() => setPanel(panel === 'build' ? 'none' : 'build')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs cursor-pointer transition-colors ${
            panel === 'build'
              ? 'bg-[#E3A857] text-[#120D0A] font-semibold'
              : 'hover:bg-[#1E3F33]'
          }`}
          title="Build"
        >
          <Hammer className="w-4 h-4" />
          <span className="hidden sm:inline">Build</span>
        </button>

        <button
          type="button"
          onClick={() => setPanel(panel === 'env' ? 'none' : 'env')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs cursor-pointer transition-colors ${
            panel === 'env'
              ? 'bg-[#E3A857] text-[#120D0A] font-semibold'
              : 'hover:bg-[#1E3F33]'
          }`}
          title="Time / Weather / Season"
        >
          <CloudSun className="w-4 h-4" />
          <span className="hidden sm:inline">Sky</span>
        </button>

        <button
          type="button"
          onClick={() => setSoundOn(islandAudio.toggle())}
          className={`p-2 rounded-full cursor-pointer transition-colors ${
            soundOn ? 'bg-[#9DB08C]/30 text-[#FFEBB8]' : 'hover:bg-[#1E3F33]'
          }`}
          title="Ambience & sound"
        >
          {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={toggleEraser}
          className={`p-2 rounded-full cursor-pointer transition-colors ${
            eraser ? 'bg-[#D97F70] text-[#120D0A]' : 'hover:bg-[#1E3F33]'
          }`}
          title="Eraser"
        >
          <Eraser className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.undo()}
          disabled={!canUndo}
          className="p-2 rounded-full hover:bg-[#1E3F33] disabled:opacity-35 cursor-pointer disabled:cursor-default"
          title="Undo"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.redo()}
          disabled={!canRedo}
          className="p-2 rounded-full hover:bg-[#1E3F33] disabled:opacity-35 cursor-pointer disabled:cursor-default"
          title="Redo"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.captureScreenshot()}
          className="p-2 rounded-full hover:bg-[#1E3F33] cursor-pointer"
          title="Screenshot"
        >
          <Camera className="w-4 h-4" />
        </button>
      </nav>
    </div>
  );
}
