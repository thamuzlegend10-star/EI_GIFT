import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CloudSun,
  Minus,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { type Season, type TimeOfDay, type Weather } from './palette';
import { IslandEngine } from './IslandEngine';
import { islandAudio } from './audio';

interface ScenePreset {
  id: string;
  label: string;
  time: TimeOfDay;
  season: Season;
  weather: Weather;
}

const PRESETS: ScenePreset[] = [
  { id: 'spring_day', label: 'Sakura Day', time: 'noon', season: 'spring', weather: 'clear' },
  { id: 'golden_dusk', label: 'Golden Dusk', time: 'dusk', season: 'autumn', weather: 'windy' },
  { id: 'rainy_eve', label: 'Rainy Eve', time: 'dawn', season: 'summer', weather: 'rain' },
  { id: 'snow_night', label: 'Snowy Night', time: 'night', season: 'winter', weather: 'snow' },
];

interface IslandViewProps {
  onBack: () => void;
}

export function IslandView({ onBack }: IslandViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IslandEngine | null>(null);

  const [showPanel, setShowPanel] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [zoom, setZoom] = useState(3);
  const [time, setTime] = useState<TimeOfDay>('noon');
  const [season, setSeason] = useState<Season>('spring');
  const [weather, setWeather] = useState<Weather>('clear');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new IslandEngine(canvas);
    engineRef.current = engine;
    setZoom(engine.getZoom());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPanel(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const applyPreset = (p: ScenePreset) => {
    setTime(p.time);
    setSeason(p.season);
    setWeather(p.weather);
    engineRef.current?.setScene(p.time, p.season, p.weather);
  };

  const changeZoom = (delta: number) => {
    const next = Math.max(2, Math.min(5, zoom + delta));
    setZoom(next);
    engineRef.current?.setZoom(next);
  };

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

      {/* Atmosphere & Scene Controls Drawer (no editing/building tools) */}
      {showPanel && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,420px)] rounded-2xl bg-[#10241D]/84 backdrop-blur-md border border-[#A8E0BE]/25 p-4 text-[#EAF7EE] shadow-2xl space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-[#E3A857]" />
              Scene & Weather
            </span>
            <button
              type="button"
              onClick={() => setShowPanel(false)}
              aria-label="Close scene panel"
              className="p-1 text-[#CFE6D8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((p) => {
              const active = time === p.time && season === p.season && weather === p.weather;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E3A857]/25 border-[#E3A857] text-[#FFEBB8] font-semibold'
                      : 'bg-[#183329]/70 border-transparent hover:border-[#A8E0BE]/30 text-[#DCEFE3]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#A8E0BE]/15 text-[11px]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="w-14 text-[#A9CEB8]">Time</span>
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
              <span className="w-14 text-[#A9CEB8]">Season</span>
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
              <span className="w-14 text-[#A9CEB8]">Weather</span>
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
        </div>
      )}

      {/* Minimal glassy rounded dark-green bottom bar (Scene · Weather · Sound · Screenshot) */}
      <nav
        aria-label="Island atmosphere toolbar"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-full bg-[#10241D]/76 backdrop-blur-md border border-[#A8E0BE]/28 text-[#EAF7EE] shadow-[0_14px_38px_-12px_rgba(0,0,0,0.6)]"
      >
        <button
          type="button"
          onClick={() => setShowPanel((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs cursor-pointer transition-colors ${
            showPanel
              ? 'bg-[#E3A857] text-[#120D0A] font-semibold'
              : 'hover:bg-[#1E3F33]'
          }`}
          title="Scene & weather"
        >
          <CloudSun className="w-4 h-4" />
          <span>Scene</span>
        </button>

        <button
          type="button"
          onClick={() => setSoundOn(islandAudio.toggle())}
          className={`p-2 rounded-full cursor-pointer transition-colors ${
            soundOn ? 'bg-[#9DB08C]/30 text-[#FFEBB8]' : 'hover:bg-[#1E3F33]'
          }`}
          title="Ambience & chimes"
        >
          {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.captureScreenshot()}
          className="p-2 rounded-full hover:bg-[#1E3F33] cursor-pointer"
          title="Save screenshot"
        >
          <Camera className="w-4 h-4" />
        </button>
      </nav>
    </div>
  );
}
