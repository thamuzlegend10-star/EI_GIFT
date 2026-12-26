import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import confetti from 'canvas-confetti';
import { giftData } from '../data/giftData';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isUnlocked: boolean;
}

function getTimeLeft(targetIso: string): TimeLeft {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const diff = target - now;

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isUnlocked: true };
  }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isUnlocked: false,
  };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// Geometric TenSura-style arcane rune paths (rendered along the outer spell band)
const RUNE_PATHS = [
  'M -3 -5 L 0 5 L 3 -5 M -3 0 L 3 0',
  'M 0 -5 L 0 5 M -3 -2 L 3 2 M -3 2 L 3 -2',
  'M -3 -5 L 3 -5 L -3 5 L 3 5',
  'M 0 -5 L 4 0 L 0 5 L -4 0 Z',
  'M -3 -5 L -3 5 M -3 -1 L 3 -4 M -3 1 L 3 4',
  'M -3 5 L 0 -5 L 3 5 M -2 1 L 2 1',
  'M -3 -4 L 3 -4 M 0 -4 L 0 5 M -2 5 L 2 5',
  'M -3 -5 L 3 0 L -3 5 M 3 -5 L 3 5',
];

interface MagicCircleCountdownProps {
  onUnlocked: () => void;
  onPreview?: () => void;
}

/**
 * Break stages happen directly on the magic circle itself (no cutscene switch):
 * 0: Normal countdown idle
 * 1 (0.0s): Surge — countdown fades, rings pulse & gather mana
 * 2 (1.5s): Farthest ring (-2) unbinds & dissolves
 * 3 (2.4s): Far ring (-1) unbinds & dissolves
 * 4 (3.3s): Outer rune band (1) unbinds & dissolves
 * 5 (4.2s): Octagram star (2) unbinds & dissolves
 * 6 (5.1s): Inner astrolabe (3) fractures with radiant burst & confetti
 * 7 (6.2s): "Happy New Year" & "The seal is broken" emerges in place
 */
type BreakStage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

function CountdownReadout({ onUnlocked }: { onUnlocked: () => void }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    getTimeLeft(giftData.unlockDateIso)
  );
  const onUnlockedRef = useRef(onUnlocked);
  onUnlockedRef.current = onUnlocked;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = getTimeLeft(giftData.unlockDateIso);
      setTimeLeft(next);
      if (next.isUnlocked) {
        window.clearInterval(timer);
        onUnlockedRef.current();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const units = [
    { label: 'Days', value: pad(timeLeft.days) },
    { label: 'Hours', value: pad(timeLeft.hours) },
    { label: 'Minutes', value: pad(timeLeft.minutes) },
    { label: 'Seconds', value: pad(timeLeft.seconds) },
  ];

  return (
    <>
      <p className="font-serif italic text-xs sm:text-base text-[#E2B7C0] mb-2 sm:mb-3 tracking-wide">
        Unlocks in
      </p>

      <div className="grid grid-cols-4 gap-2 sm:gap-4 items-center">
        {units.map((unit) => (
          <div key={unit.label} className="flex flex-col items-center">
            <span className="font-serif text-[26px] sm:text-4xl font-normal tracking-tight text-[#FFFFFF] tabular-nums">
              {unit.value}
            </span>
            <span className="mt-1 text-[8px] sm:text-[10px] uppercase tracking-[0.2em] text-[#F2C97D]">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

export function MagicCircleCountdown({
  onUnlocked,
  onPreview,
}: MagicCircleCountdownProps) {
  const [breakStage, setBreakStage] = useState<BreakStage>(0);
  const bumpControls = useAnimationControls();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const breakingStartedRef = useRef(false);
  const onUnlockedRef = useRef(onUnlocked);
  onUnlockedRef.current = onUnlocked;

  const isBreaking = breakStage > 0;
  const breakStageRef = useRef<BreakStage>(0);
  useEffect(() => {
    breakStageRef.current = breakStage;
  }, [breakStage]);

  const startBreakSequence = () => {
    if (breakingStartedRef.current) return;
    breakingStartedRef.current = true;
    setBreakStage(1);
  };

  // Sequential in-place ring unbinding timeline (runs once when isBreaking turns true)
  useEffect(() => {
    if (!isBreaking) return;

    const timers = [
      window.setTimeout(() => setBreakStage(2), 1500),
      window.setTimeout(() => setBreakStage(3), 2400),
      window.setTimeout(() => setBreakStage(4), 3300),
      window.setTimeout(() => setBreakStage(5), 4200),
      window.setTimeout(() => {
        setBreakStage(6);
        confetti({
          particleCount: 90,
          spread: 110,
          startVelocity: 26,
          gravity: 0.5,
          ticks: 280,
          origin: { y: 0.48 },
          colors: ['#FFE6B3', '#D8B472', '#FCFBF8', '#B08D57'],
        });
      }, 5100),
      window.setTimeout(() => setBreakStage(7), 6200),
      window.setTimeout(() => onUnlockedRef.current(), 8800),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isBreaking]);

  // Trigger a single tactile bump without remounting children
  useEffect(() => {
    if (breakStage >= 1 && breakStage <= 6) {
      bumpControls.start({
        scale: [1, 1.055, 0.99, 1],
        transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
      });
    }
  }, [breakStage, bumpControls]);

  // 60+ FPS lightweight canvas mana particles (3 pre-rendered color sprites)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const makeSprite = (core: string, mid: string, outer: string) => {
      const c = document.createElement('canvas');
      c.width = 24;
      c.height = 24;
      const sctx = c.getContext('2d');
      if (sctx) {
        const grad = sctx.createRadialGradient(12, 12, 1, 12, 12, 12);
        grad.addColorStop(0, core);
        grad.addColorStop(0.28, mid);
        grad.addColorStop(1, outer);
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 24, 24);
      }
      return c;
    };

    const sprites = [
      makeSprite('rgba(255, 242, 206, 1)', 'rgba(245, 204, 122, 0.55)', 'rgba(245, 204, 122, 0)'),
      makeSprite('rgba(255, 224, 236, 1)', 'rgba(232, 140, 165, 0.55)', 'rgba(232, 140, 165, 0)'),
      makeSprite('rgba(214, 250, 255, 1)', 'rgba(116, 214, 235, 0.5)', 'rgba(116, 214, 235, 0)'),
    ];

    let animId = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = window.innerWidth < 640 ? 16 : 28;
    const motes = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: 9 + Math.random() * 13,
      vy: -(0.22 + Math.random() * 0.45),
      phase: Math.random() * Math.PI * 2,
      alpha: 0.32 + Math.random() * 0.55,
      sprite: sprites[idx % sprites.length],
    }));

    const render = (t: number) => {
      if (document.hidden) {
        animId = window.requestAnimationFrame(render);
        return;
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const stage = breakStageRef.current;
      const speedBoost = stage > 0 ? 2.4 : 1;
      const alphaBoost = stage >= 5 ? 1.35 : 1;

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y += m.vy * speedBoost;
        m.x += Math.sin(t * 0.0012 + m.phase) * 0.25;
        if (m.y < -20) {
          m.y = h + 20;
          m.x = Math.random() * w;
        }

        const flicker = 0.72 + 0.28 * Math.sin(t * 0.003 + m.phase);
        ctx.globalAlpha = Math.min(1, m.alpha * flicker * alphaBoost);
        ctx.drawImage(m.sprite, Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
      ctx.globalAlpha = 1;

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
      className="relative min-h-dvh w-full overflow-hidden bg-[#120D0A] text-[#F7EDE2] flex flex-col items-center justify-center px-5 py-8 select-none"
    >
      {/* Floating mana particles canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full z-0"
      />

      {/* Multi-layered chromatic arcane aura (GPU-composited, zero drop-shadow cost) */}
      <motion.div
        aria-hidden="true"
        animate={{
          scale: breakStage >= 6 ? 2.2 : breakStage >= 1 ? 1.3 : 1,
          opacity: breakStage >= 6 ? 0.95 : breakStage >= 1 ? 0.85 : 0.75,
        }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
      >
        {/* Outer violet-cyan celestial aura */}
        <div className="animate-pulse-aura absolute w-[108vw] h-[108vw] max-w-[680px] max-h-[680px] rounded-full bg-[radial-gradient(circle,rgba(130,96,214,0.22)_0%,rgba(94,194,214,0.14)_38%,transparent_72%)]" />
        {/* Static chromatic mana halo (avoids per-frame masked conic re-compositing on mobile) */}
        <div
          className="absolute w-[88vw] h-[88vw] max-w-[520px] max-h-[520px] rounded-full opacity-25"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(245,204,122,0.55), rgba(232,140,165,0.5), rgba(148,112,224,0.5), rgba(110,218,235,0.5), rgba(245,204,122,0.55))',
            maskImage:
              'radial-gradient(circle, transparent 28%, black 52%, transparent 74%)',
            WebkitMaskImage:
              'radial-gradient(circle, transparent 28%, black 52%, transparent 74%)',
          }}
        />
        {/* Inner warm rose-gold core aura */}
        <div className="absolute w-[64vw] h-[64vw] max-w-[380px] max-h-[380px] rounded-full bg-[radial-gradient(circle,rgba(248,208,122,0.28)_0%,rgba(232,140,165,0.14)_48%,transparent_75%)]" />
      </motion.div>

      {/* Top label */}
      <motion.div
        animate={{ opacity: breakStage >= 6 ? 0 : 1 }}
        transition={{ duration: 0.9 }}
        className="relative z-10 text-center mb-4 sm:mb-7"
      >
        <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.34em] text-[#F2C97D]">
          {isBreaking ? 'Unbinding the 2027 Seal…' : 'Sealed Until 2027 · WIB (UTC+7)'}
        </p>
      </motion.div>

      {/* Magic Circle + Countdown Core (bump/shock pulse on each stage break) */}
      <motion.div
        animate={bumpControls}
        className={`relative z-10 flex items-center justify-center w-[min(86vw,380px)] h-[min(86vw,380px)] sm:w-[490px] sm:h-[490px] ${
          breakStage >= 1 && breakStage < 6 ? 'animate-seal-tremor' : ''
        }`}
      >
        {/* FARTHEST OUTER RING (Layer -2): Celestial Indigo-Silver */}
        <motion.div
          animate={
            breakStage >= 2
              ? { scale: 1.38, opacity: 0 }
              : breakStage >= 1
              ? { scale: 1.05, opacity: 1 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          className="gpu-layer pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[155vw] h-[155vw] max-w-[920px] max-h-[920px]"
        >
          <svg
            viewBox="0 0 900 900"
            className="animate-spin-cw-ultra-slow w-full h-full text-[#68C7DB]/26"
            aria-hidden="true"
          >
            <circle
              cx="450"
              cy="450"
              r="438"
              pathLength="360"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <circle
              cx="450"
              cy="450"
              r="412"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.75"
              strokeOpacity="0.65"
            />
            {Array.from({ length: 36 }).map((_, i) => {
              const angle = i * 10;
              return (
                <line
                  key={i}
                  x1="450"
                  y1="14"
                  x2="450"
                  y2="28"
                  stroke="currentColor"
                  strokeWidth="0.9"
                  transform={`rotate(${angle} 450 450)`}
                />
              );
            })}
          </svg>
        </motion.div>

        {/* FAR OUTER RING (Layer -1): Rose-Amethyst — breaks at stage 3 */}
        <motion.div
          animate={
            breakStage >= 3
              ? { scale: 1.38, opacity: 0 }
              : breakStage >= 1
              ? { scale: 1.06, opacity: 1 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          className="gpu-layer pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vw] max-w-[710px] max-h-[710px]"
        >
          <svg
            viewBox="0 0 700 700"
            className="animate-spin-ccw-ultra-slow w-full h-full text-[#C482E0]/34"
            aria-hidden="true"
          >
            <circle
              cx="350"
              cy="350"
              r="340"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle
              cx="350"
              cy="350"
              r="324"
              pathLength="360"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeDasharray="2 4"
            />
            <circle
              cx="350"
              cy="350"
              r="296"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.75"
            />
            <polygon
              points="350,26 420,350 350,674 280,350"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeOpacity="0.35"
            />
            <polygon
              points="350,26 420,350 350,674 280,350"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeOpacity="0.35"
              transform="rotate(60 350 350)"
            />
            <polygon
              points="350,26 420,350 350,674 280,350"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeOpacity="0.35"
              transform="rotate(120 350 350)"
            />
            {Array.from({ length: 16 }).map((_, i) => {
              const angle = i * 22.5;
              return (
                <circle
                  key={i}
                  cx="350"
                  cy="26"
                  r="2.2"
                  fill="currentColor"
                  transform={`rotate(${angle} 350 350)`}
                />
              );
            })}
          </svg>
        </motion.div>

        {/* LAYER 1.5: Concentric Celestial Orbit Ring with Symmetrical Crescent & Star Satellites */}
        <motion.div
          animate={
            breakStage >= 4
              ? { scale: 1.45, opacity: 0 }
              : { scale: 1, opacity: 0.9 }
          }
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          className="gpu-layer pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[104vw] h-[104vw] max-w-[580px] max-h-[580px]"
        >
          <svg
            viewBox="0 0 600 600"
            className="animate-orbit-tilt w-full h-full"
            aria-hidden="true"
          >
            {/* Symmetrical 4-quadrant sweeping orbit arcs (pathLength 360: 60+30 = 90 * 4 = 360) */}
            <circle
              cx="300"
              cy="300"
              r="272"
              pathLength="360"
              fill="none"
              stroke="#7DE6F2"
              strokeWidth="1.2"
              strokeDasharray="60 30"
              strokeOpacity="0.65"
            />
            <circle
              cx="300"
              cy="300"
              r="260"
              pathLength="360"
              fill="none"
              stroke="#F49BB2"
              strokeWidth="0.9"
              strokeDasharray="30 60"
              strokeDashoffset="45"
              strokeOpacity="0.55"
            />
            {/* Crescent Moon satellite (top pole) */}
            <path
              d="M 300 18 A 10 10 0 1 0 310 30 A 7.8 7.8 0 1 1 300 18 Z"
              fill="#FFE8B3"
              fillOpacity="0.95"
            />
            {/* Opposing Cyan Star satellite (bottom pole, exact 180 deg) */}
            <polygon
              points="300,564 303.5,570.5 310,574 303.5,577.5 300,584 296.5,577.5 290,574 296.5,570.5"
              fill="#7DE6F2"
              fillOpacity="0.95"
            />
          </svg>
        </motion.div>

        {/* LAYER 1: Outer Spell Band & Runes — breaks at stage 4 */}
        <motion.div
          animate={
            breakStage >= 4
              ? { scale: 1.42, opacity: 0 }
              : breakStage >= 1
              ? { scale: 1.06, opacity: 1 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          className="gpu-layer absolute inset-0 w-full h-full"
        >
          <svg
            viewBox="0 0 500 500"
            className="animate-spin-cw-slow w-full h-full text-[#F2C97D]"
            aria-hidden="true"
          >
            <circle
              cx="250"
              cy="250"
              r="240"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeOpacity="0.16"
            />
            <circle
              cx="250"
              cy="250"
              r="240"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.9"
            />
            <circle
              cx="250"
              cy="250"
              r="231"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeDasharray="3 5"
              strokeOpacity="0.75"
            />
            <circle
              cx="250"
              cy="250"
              r="206"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeOpacity="0.8"
            />

            {Array.from({ length: 72 }).map((_, i) => {
              const angle = i * 5;
              const isMajor = i % 6 === 0;
              return (
                <line
                  key={i}
                  x1="250"
                  y1={isMajor ? '10' : '15'}
                  x2="250"
                  y2={isMajor ? '24' : '20'}
                  stroke="currentColor"
                  strokeWidth={isMajor ? '1.3' : '0.7'}
                  strokeOpacity={isMajor ? '0.95' : '0.45'}
                  transform={`rotate(${angle} 250 250)`}
                />
              );
            })}

            {Array.from({ length: 24 }).map((_, i) => {
              const angle = i * 15;
              const d = RUNE_PATHS[i % RUNE_PATHS.length];
              const runeColor =
                i % 3 === 0 ? '#FFE6B3' : i % 3 === 1 ? '#7DE6F2' : '#F49BB2';
              return (
                <g key={i} transform={`rotate(${angle} 250 250)`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={runeColor}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.92"
                    transform="translate(250, 32)"
                  />
                </g>
              );
            })}

            {Array.from({ length: 12 }).map((_, i) => {
              const angle = i * 30;
              const nodeColor = i % 2 === 0 ? '#7DE6F2' : '#F49BB2';
              return (
                <g key={i} transform={`rotate(${angle} 250 250)`}>
                  <circle
                    cx="250"
                    cy="44"
                    r="5.5"
                    fill="#09070C"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                  <circle cx="250" cy="44" r="2.1" fill={nodeColor} />
                </g>
              );
            })}
          </svg>
        </motion.div>

        {/* LAYER 2: Grand Octagram Star Array — breaks at stage 5 */}
        <motion.div
          animate={
            breakStage >= 5
              ? { scale: 1.45, opacity: 0 }
              : breakStage >= 1
              ? { scale: 1.07, opacity: 1 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          className="gpu-layer absolute inset-0 w-full h-full"
        >
          <svg
            viewBox="0 0 500 500"
            className="animate-spin-ccw-med w-full h-full text-[#E99A8D]"
            aria-hidden="true"
          >
            <rect
              x="110"
              y="110"
              width="280"
              height="280"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeOpacity="0.14"
            />
            <rect
              x="110"
              y="110"
              width="280"
              height="280"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeOpacity="0.85"
            />
            <rect
              x="110"
              y="110"
              width="280"
              height="280"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeOpacity="0.14"
              transform="rotate(45 250 250)"
            />
            <rect
              x="110"
              y="110"
              width="280"
              height="280"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              strokeOpacity="0.85"
              transform="rotate(45 250 250)"
            />

            {Array.from({ length: 8 }).map((_, i) => {
              const angle = i * 45;
              const gemColor = i % 2 === 0 ? '#FFE8BA' : '#8CF0F5';
              return (
                <g key={i} transform={`rotate(${angle} 250 250)`}>
                  <circle
                    cx="250"
                    cy="52"
                    r="14"
                    fill="#09070C"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeOpacity="0.9"
                  />
                  <circle
                    cx="250"
                    cy="52"
                    r="9"
                    fill="none"
                    stroke="#C482E0"
                    strokeWidth="0.7"
                    strokeDasharray="2 2"
                    strokeOpacity="0.8"
                  />
                  <polygon
                    points="250,45 253,52 250,59 247,52"
                    fill={gemColor}
                    fillOpacity="0.95"
                  />
                </g>
              );
            })}

            <circle
              cx="250"
              cy="250"
              r="164"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeDasharray="12 6 3 6"
              strokeOpacity="0.75"
            />
          </svg>
        </motion.div>

        {/* LAYER 3: Inner Astrolabe Core — breaks at stage 6 */}
        <motion.div
          animate={
            breakStage >= 6
              ? { scale: 1.5, opacity: 0 }
              : breakStage >= 1
              ? { scale: 1.08, opacity: 1 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          className="gpu-layer absolute inset-0 w-full h-full"
        >
          <svg
            viewBox="0 0 500 500"
            className="animate-breathe-ring w-full h-full text-[#FFE8B3]"
            aria-hidden="true"
          >
            {/* Symmetrical 6-segment sacred arcs (60 deg each = 360) */}
            <circle
              cx="250"
              cy="250"
              r="142"
              pathLength="360"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="44 16"
              strokeOpacity="0.78"
            />
            <circle
              cx="250"
              cy="250"
              r="134"
              pathLength="360"
              fill="none"
              stroke="#C482E0"
              strokeWidth="0.75"
              strokeDasharray="2 4"
              strokeOpacity="0.7"
            />

            {/* 6 Delicate lotus/celestial petal arcs */}
            {Array.from({ length: 6 }).map((_, i) => {
              const angle = i * 60;
              return (
                <path
                  key={i}
                  d="M 214 114 Q 250 148 286 114"
                  fill="none"
                  stroke="#F49BB2"
                  strokeWidth="1"
                  strokeOpacity="0.55"
                  transform={`rotate(${angle} 250 250)`}
                />
              );
            })}

            {Array.from({ length: 12 }).map((_, i) => {
              const angle = i * 30;
              return (
                <path
                  key={i}
                  d="M 246 108 L 250 118 L 254 108"
                  fill="none"
                  stroke="#FFE8BA"
                  strokeWidth="1.1"
                  strokeOpacity="0.85"
                  transform={`rotate(${angle} 250 250)`}
                />
              );
            })}

            <path
              d="M 135 250 A 115 115 0 0 1 250 135"
              fill="none"
              stroke="#7DE6F2"
              strokeWidth="2.2"
              strokeOpacity="0.7"
            />
            <path
              d="M 365 250 A 115 115 0 0 1 250 365"
              fill="none"
              stroke="#F49BB2"
              strokeWidth="2.2"
              strokeOpacity="0.7"
            />
          </svg>
        </motion.div>

        {/* Twinkling 4-point starlight sparkles around the perimeter */}
        {!isBreaking && (
          <div className="pointer-events-none absolute inset-0">
            <svg
              viewBox="0 0 24 24"
              className="animate-twinkle-a absolute -top-2 left-8 w-4 h-4 text-[#FFE8B3]"
              aria-hidden="true"
            >
              <path
                d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                fill="currentColor"
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="animate-twinkle-b absolute bottom-4 -right-2 w-5 h-5 text-[#7DE6F2]"
              aria-hidden="true"
            >
              <path
                d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                fill="currentColor"
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="animate-twinkle-a absolute top-1/4 -right-4 w-3.5 h-3.5 text-[#F49BB2]"
              aria-hidden="true"
            >
              <path
                d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                fill="currentColor"
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="animate-twinkle-b absolute bottom-10 -left-3 w-3.5 h-3.5 text-[#C482E0]"
              aria-hidden="true"
            >
              <path
                d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
                fill="currentColor"
              />
            </svg>
          </div>
        )}

        {/* Per-stage shockwave ripple on every ring break (stages 2-5) */}
        {breakStage >= 2 && breakStage < 6 && (
          <motion.div
            key={`shock-${breakStage}`}
            initial={{ scale: 0.25, opacity: 0.8 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute w-48 h-48 rounded-full border border-[#FFE6B3]/80 shadow-[0_0_28px_rgba(255,230,179,0.55)]"
          />
        )}

        {/* Stage 6: Radiant shockwave ring directly from the broken core */}
        {breakStage >= 6 && (
          <motion.div
            initial={{ scale: 0.2, opacity: 0.95 }}
            animate={{ scale: 3.0, opacity: 0 }}
            transition={{ duration: 2.1, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute w-48 h-48 rounded-full border-2 border-[#FFE6B3] shadow-[0_0_55px_rgba(255,230,179,0.9)]"
          />
        )}

        {/* Soft dark sanctuary disc behind the numbers */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: breakStage >= 6 ? 0 : 1 }}
          transition={{ duration: 1.0 }}
          className="pointer-events-none absolute w-[54vw] h-[54vw] max-w-[270px] max-h-[270px] rounded-full bg-[radial-gradient(circle,rgba(9,7,12,0.95)_54%,rgba(9,7,12,0.62)_78%,transparent_100%)]"
        />

        {/* Center Readout: Countdown OR In-Place Broken Seal Reveal */}
        <div className="relative z-10 text-center px-2">
          {!isBreaking ? (
            <CountdownReadout onUnlocked={startBreakSequence} />
          ) : breakStage < 6 ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9 }}
              className="font-serif italic text-base sm:text-xl text-[#FFE6B3] drop-shadow-[0_0_14px_rgba(255,230,179,0.6)]"
            >
              Breaking the seal…
            </motion.p>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-md"
            >
              <p className="text-[11px] uppercase tracking-[0.36em] text-[#E5C17B] mb-3">
                2027 · WIB
              </p>
              <h2 className="font-serif text-4xl sm:text-6xl font-normal text-[#FFF7E6] mb-3 drop-shadow-[0_0_24px_rgba(235,194,118,0.7)]">
                Happy New Year
              </h2>
              {breakStage >= 7 && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 1.1 }}
                  className="font-serif italic text-lg sm:text-xl text-[#E6D4B7]"
                >
                  Your gift is ready.
                </motion.p>
              )}
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Bottom dedication */}
      <motion.div
        animate={{ opacity: breakStage >= 6 ? 0 : 1 }}
        transition={{ duration: 0.9 }}
        className="relative z-10 text-center mt-5 sm:mt-8 max-w-xs sm:max-w-sm"
      >
        <h1 className="font-serif text-2xl sm:text-3xl font-normal text-[#FAF5F0] mb-1.5 sm:mb-2">
          A gift for a precious person
        </h1>
        <p className="text-xs sm:text-sm text-[#C2B8C8] font-light leading-relaxed">
          The seal will break automatically at midnight on January 1, 2027.
        </p>
      </motion.div>

      {/* Discreet preview / test buttons (mobile-friendly centered pill row) */}
      {onPreview && !isBreaking && (
        <div className="mt-6 sm:mt-0 sm:fixed sm:bottom-5 sm:right-5 z-20 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={startBreakSequence}
            className="min-h-[40px] px-4 py-2 border border-[#E99A8D]/55 bg-[#19131D]/90 text-[10px] uppercase tracking-[0.2em] text-[#FFE8B3] hover:border-[#FFE8B3] hover:bg-[#261D29] transition-colors cursor-pointer"
          >
            Test Seal Break ✨
          </button>
          <button
            type="button"
            onClick={onPreview}
            className="min-h-[40px] px-4 py-2 border border-[#8B9CD4]/40 bg-[#19131D]/90 text-[10px] uppercase tracking-[0.2em] text-[#D8C6E0] hover:border-[#F2C97D] hover:text-[#FFFFFF] transition-colors cursor-pointer"
          >
            Skip to Content →
          </button>
        </div>
      )}
    </motion.section>
  );
}
