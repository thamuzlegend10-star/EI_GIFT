import { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion, useAnimationControls } from 'framer-motion';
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
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isUnlocked: true };
  }
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1_000) % 60),
    isUnlocked: false,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

const EASE_SMOOTH: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface MagicCircleCountdownProps {
  onUnlocked: () => void;
  onPreview?: () => void;
}

/**
 * In-place New Year Dusk Shrine Seal break stages:
 * 0: Idle countdown framed by sakura kamon crest, shimenawa & lantern halo
 * 1 (0.0s): Lantern warms up, soft tremor, countdown fades
 * 2 (1.0s): Outer indigo-teal crest ring expands & dissolves
 * 3 (1.9s): Sakura petal lattice ring unbinds
 * 4 (2.8s): Left/right shimenawa & shide talismans part open like curtains
 * 5 (3.7s): Single lantern-bloom shockwave + sakura confetti burst
 * 6 (4.6s): "Happy New Year" + "Your 2027 gift is ready." reveals in place
 */
type BreakStage = 0 | 1 | 2 | 3 | 4 | 5 | 6;

function CountdownReadout({ onUnlocked }: { onUnlocked: () => void }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    getTimeLeft(giftData.unlockDateIso)
  );
  const onUnlockedRef = useRef(onUnlocked);

  useEffect(() => {
    onUnlockedRef.current = onUnlocked;
  }, [onUnlocked]);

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
    { label: 'Min', value: pad(timeLeft.minutes) },
    { label: 'Sec', value: pad(timeLeft.seconds) },
  ];

  return (
    <>
      <p className="font-hand text-lg sm:text-2xl text-rose mb-2">
        Unlocks in
      </p>
      <div className="grid grid-cols-4 gap-2 sm:gap-3.5 items-center">
        {units.map((unit) => (
          <div key={unit.label} className="flex flex-col items-center">
            <span className="font-serif text-[26px] sm:text-4xl font-semibold tracking-tight text-ink tabular-nums">
              {unit.value}
            </span>
            <span className="mt-1 text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-champagne">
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
  const breakStageRef = useRef<BreakStage>(0);

  useEffect(() => {
    onUnlockedRef.current = onUnlocked;
  }, [onUnlocked]);

  useEffect(() => {
    breakStageRef.current = breakStage;
  }, [breakStage]);

  const isBreaking = breakStage > 0;

  const startBreakSequence = () => {
    if (breakingStartedRef.current) return;
    breakingStartedRef.current = true;
    setBreakStage(1);
  };

  // Sequential in-place lantern & sakura seal break
  useEffect(() => {
    if (!isBreaking) return;
    const timers = [
      window.setTimeout(() => setBreakStage(2), 1000),
      window.setTimeout(() => setBreakStage(3), 1900),
      window.setTimeout(() => setBreakStage(4), 2800),
      window.setTimeout(() => {
        setBreakStage(5);
        confetti({
          particleCount: 80,
          spread: 96,
          startVelocity: 28,
          gravity: 0.48,
          ticks: 260,
          origin: { y: 0.5 },
          colors: ['#F5BA72', '#F09BB0', '#7EB8A6', '#FFF3E3'],
        });
      }, 3700),
      window.setTimeout(() => setBreakStage(6), 4600),
      window.setTimeout(() => onUnlockedRef.current(), 7000),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [isBreaking]);

  useEffect(() => {
    if (breakStage >= 1 && breakStage <= 5) {
      bumpControls.start({
        scale: [1, 1.045, 0.99, 1],
        transition: { duration: 0.42, ease: EASE_SMOOTH },
      });
    }
  }, [breakStage, bumpControls]);

  // Lightweight drifting sakura petals & warm lantern sparks (pre-rendered sprites)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const makePetal = (fill: string) => {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const s = c.getContext('2d');
      if (s) {
        s.fillStyle = fill;
        s.beginPath();
        s.ellipse(8, 8, 5, 3, -0.45, 0, Math.PI * 2);
        s.fill();
      }
      return c;
    };

    const makeLanternMote = () => {
      const c = document.createElement('canvas');
      c.width = 18;
      c.height = 18;
      const s = c.getContext('2d');
      if (s) {
        const g = s.createRadialGradient(9, 9, 1, 9, 9, 9);
        g.addColorStop(0, 'rgba(255, 243, 227, 0.95)');
        g.addColorStop(0.4, 'rgba(245, 186, 114, 0.45)');
        g.addColorStop(1, 'rgba(245, 186, 114, 0)');
        s.fillStyle = g;
        s.fillRect(0, 0, 18, 18);
      }
      return c;
    };

    const sprites = [makePetal('#F09BB0'), makePetal('#FBD0DC'), makeLanternMote()];

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = window.innerWidth < 640 ? 18 : 30;
    const items = Array.from({ length: count }, (_, idx) => {
      const isMote = idx % 3 === 2;
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: isMote ? 0.12 : 0.35 + Math.random() * 0.4,
        vy: isMote ? -(0.22 + Math.random() * 0.3) : 0.45 + Math.random() * 0.45,
        size: isMote ? 10 + Math.random() * 10 : 8 + Math.random() * 7,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.42 + Math.random() * 0.45,
        isMote,
        sprite: sprites[idx % sprites.length],
      };
    });

    const render = (t: number) => {
      if (document.hidden) {
        animId = window.requestAnimationFrame(render);
        return;
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const stage = breakStageRef.current;
      const boost = stage >= 4 ? 2.6 : stage > 0 ? 1.7 : 1;

      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        p.x += (p.vx + Math.sin(t * 0.0014 + p.phase) * 0.32) * boost;
        p.y += p.vy * boost;
        if (!p.isMote && p.y > h + 20) {
          p.y = -20;
          p.x = Math.random() * w;
        } else if (p.isMote && p.y < -20) {
          p.y = h + 20;
          p.x = Math.random() * w;
        }
        if (p.x > w + 20) p.x = -20;

        ctx.globalAlpha = Math.min(1, p.alpha * (stage >= 5 ? 1.25 : 1));
        ctx.drawImage(p.sprite, Math.round(p.x), Math.round(p.y), p.size, p.size);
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
    <MotionConfig reducedMotion="user">
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.9, ease: EASE_SMOOTH }}
        className="relative min-h-dvh w-full overflow-hidden bg-gradient-to-b from-[#141022] via-[#232046] to-[#19314A] text-ink flex flex-col items-center justify-center px-5 py-8 select-none"
      >
        {/* Drifting sakura petals & warm lantern sparks */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 w-full h-full z-0"
        />

        {/* Soft dusk sunset horizon glow behind the shrine seal */}
        <motion.div
          aria-hidden="true"
          animate={{
            scale: breakStage >= 5 ? 2.1 : breakStage >= 1 ? 1.25 : 1,
            opacity: breakStage >= 5 ? 0.92 : 0.72,
          }}
          transition={{ duration: 1.5, ease: EASE_SMOOTH }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
        >
          <div className="w-[96vw] h-[96vw] max-w-[620px] max-h-[620px] rounded-full bg-[radial-gradient(circle,rgba(245,186,114,0.24)_0%,rgba(240,155,176,0.16)_38%,rgba(126,184,166,0.08)_60%,transparent_76%)]" />
        </motion.div>

        {/* Top label */}
        <motion.p
          animate={{ opacity: breakStage >= 5 ? 0 : 1 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 text-[10px] sm:text-[11px] uppercase tracking-[0.28em] text-champagne mb-4 sm:mb-6 text-center"
        >
          {isBreaking ? 'Opening the 2027 seal…' : 'New Year Dusk Seal · WIB (UTC+7)'}
        </motion.p>

        {/* Layered Japanese Sakura Kamon + Shimenawa + Lantern Seal */}
        <motion.div
          animate={bumpControls}
          className={`relative z-10 flex items-center justify-center w-[min(86vw,360px)] h-[min(86vw,360px)] sm:w-[440px] sm:h-[440px] ${
            breakStage >= 1 && breakStage < 5 ? 'animate-seal-tremor' : ''
          }`}
        >
          {/* Outer teal crest ring — breaks at stage 2 */}
          <motion.div
            animate={
              breakStage >= 2
                ? { scale: 1.38, opacity: 0 }
                : breakStage >= 1
                ? { scale: 1.05, opacity: 1 }
                : { scale: 1, opacity: 1 }
            }
            transition={{ duration: 1.2, ease: EASE_SMOOTH }}
            className="gpu-layer pointer-events-none absolute inset-0 w-full h-full"
          >
            <svg viewBox="0 0 440 440" className="animate-spin-cw-ultra-slow w-full h-full" aria-hidden="true">
              <circle
                cx="220"
                cy="220"
                r="210"
                pathLength="360"
                fill="none"
                stroke="#7EB8A6"
                strokeWidth="1.2"
                strokeDasharray="10 8"
                strokeOpacity="0.6"
              />
              <circle
                cx="220"
                cy="220"
                r="196"
                fill="none"
                stroke="#FFF3E3"
                strokeWidth="0.7"
                strokeOpacity="0.28"
              />
              {Array.from({ length: 12 }).map((_, i) => (
                <circle
                  key={i}
                  cx="220"
                  cy="16"
                  r="2.4"
                  fill="#F5BA72"
                  fillOpacity="0.85"
                  transform={`rotate(${i * 30} 220 220)`}
                />
              ))}
            </svg>
          </motion.div>

          {/* Inner sakura 6-petal kamon ring — breaks at stage 3 */}
          <motion.div
            animate={
              breakStage >= 3
                ? { scale: 1.42, opacity: 0, rotate: 12 }
                : breakStage >= 1
                ? { scale: 1.06, opacity: 1 }
                : { scale: 1, opacity: 1 }
            }
            transition={{ duration: 1.2, ease: EASE_SMOOTH }}
            className="gpu-layer pointer-events-none absolute inset-[8%] w-[84%] h-[84%]"
          >
            <svg viewBox="0 0 360 360" className="animate-spin-ccw-ultra-slow w-full h-full" aria-hidden="true">
              <circle
                cx="180"
                cy="180"
                r="168"
                fill="none"
                stroke="#F09BB0"
                strokeWidth="1.4"
                strokeOpacity="0.72"
              />
              <circle
                cx="180"
                cy="180"
                r="152"
                pathLength="360"
                fill="none"
                stroke="#F5BA72"
                strokeWidth="0.9"
                strokeDasharray="4 6"
                strokeOpacity="0.55"
              />
              {Array.from({ length: 6 }).map((_, i) => (
                <path
                  key={i}
                  d="M180 18 Q196 42 180 62 Q164 42 180 18 Z"
                  fill="#F09BB0"
                  fillOpacity="0.22"
                  stroke="#F09BB0"
                  strokeWidth="1.1"
                  transform={`rotate(${i * 60} 180 180)`}
                />
              ))}
            </svg>
          </motion.div>

          {/* Connected shimenawa dome arch with smooth horizontal seam & pleated paper shide */}
          <motion.div
            animate={breakStage >= 4 ? { x: -64, opacity: 0, rotate: -6 } : { x: 0, opacity: 1, rotate: 0 }}
            transition={{ duration: 1.0, ease: EASE_SMOOTH }}
            className="pointer-events-none absolute top-[17.5%] left-[18%] w-[32%] z-20"
            aria-hidden="true"
          >
            <svg viewBox="0 0 120 56" className="w-full h-auto overflow-visible">
              <path d="M4,34 Q54,6 120,6" fill="none" stroke="#F5BA72" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M4,34 Q54,6 120,6" fill="none" stroke="#FFF3E3" strokeWidth="1" strokeDasharray="4 6" strokeOpacity="0.6" />
              <path d="M36,21 L44,21 L41,30 L34,30 Z M34,30 L42,30 L39,40 L31,40 Z" fill="#FFF3E3" fillOpacity="0.92" stroke="#D5BFC8" strokeWidth="0.9" strokeLinejoin="round" />
              <path d="M78,10 L86,10 L83,20 L76,20 Z M76,20 L84,20 L81,31 L73,31 Z" fill="#FFF3E3" fillOpacity="0.92" stroke="#D5BFC8" strokeWidth="0.9" strokeLinejoin="round" />
            </svg>
          </motion.div>
          <motion.div
            animate={breakStage >= 4 ? { x: 64, opacity: 0, rotate: 6 } : { x: 0, opacity: 1, rotate: 0 }}
            transition={{ duration: 1.0, ease: EASE_SMOOTH }}
            className="pointer-events-none absolute top-[17.5%] right-[18%] w-[32%] z-20"
            aria-hidden="true"
          >
            <svg viewBox="0 0 120 56" className="w-full h-auto overflow-visible">
              <path d="M0,6 Q66,6 116,34" fill="none" stroke="#F5BA72" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M0,6 Q66,6 116,34" fill="none" stroke="#FFF3E3" strokeWidth="1" strokeDasharray="4 6" strokeOpacity="0.6" />
              <path d="M34,10 L42,10 L44,20 L37,20 Z M36,20 L44,20 L47,31 L39,31 Z" fill="#FFF3E3" fillOpacity="0.92" stroke="#D5BFC8" strokeWidth="0.9" strokeLinejoin="round" />
              <path d="M76,21 L84,21 L86,30 L79,30 Z M78,30 L86,30 L89,40 L81,40 Z" fill="#FFF3E3" fillOpacity="0.92" stroke="#D5BFC8" strokeWidth="0.9" strokeLinejoin="round" />
            </svg>
          </motion.div>

          {/* Hanging sakura tassel knot anchored directly on bottom rim of lantern disc */}
          <motion.svg
            viewBox="0 0 40 52"
            aria-hidden="true"
            animate={breakStage >= 4 ? { y: 36, opacity: 0 } : { y: 0, opacity: 1 }}
            transition={{ duration: 0.9, ease: EASE_SMOOTH }}
            className="pointer-events-none absolute top-[76.5%] w-8 sm:w-9 h-auto z-20"
          >
            <circle cx="20" cy="8" r="5" fill="none" stroke="#F09BB0" strokeWidth="2.5" />
            <circle cx="14" cy="8" r="4" fill="none" stroke="#F5BA72" strokeWidth="2" />
            <circle cx="26" cy="8" r="4" fill="none" stroke="#F5BA72" strokeWidth="2" />
            <line x1="20" y1="13" x2="20" y2="24" stroke="#F5BA72" strokeWidth="2" />
            <path d="M16,24 L24,24 L26,48 L20,44 L14,48 Z" fill="#F09BB0" fillOpacity="0.85" />
          </motion.svg>

          {/* Per-stage lantern ripple (stages 2-4) */}
          {breakStage >= 2 && breakStage < 5 && (
            <motion.div
              key={`ripple-${breakStage}`}
              initial={{ scale: 0.3, opacity: 0.78 }}
              animate={{ scale: 2.0, opacity: 0 }}
              transition={{ duration: 0.95, ease: EASE_SMOOTH }}
              className="pointer-events-none absolute w-44 h-44 rounded-full border-2 border-champagne/80"
            />
          )}

          {/* Stage 5: Single radiant dusk-lantern shockwave ring */}
          {breakStage >= 5 && (
            <motion.div
              initial={{ scale: 0.25, opacity: 0.95 }}
              animate={{ scale: 2.8, opacity: 0 }}
              transition={{ duration: 1.8, ease: EASE_SMOOTH }}
              className="pointer-events-none absolute w-48 h-48 rounded-full border-2 border-rose shadow-[0_0_48px_rgba(245,186,114,0.75)]"
            />
          )}

          {/* Soft paper-lantern core disc behind countdown */}
          <motion.div
            aria-hidden="true"
            animate={{ opacity: breakStage >= 5 ? 0 : 1 }}
            transition={{ duration: 0.7 }}
            className="pointer-events-none absolute w-[60vw] h-[60vw] max-w-[260px] max-h-[260px] rounded-full bg-[#171326]/90 border border-[#FFF3E3]/16 shadow-[0_18px_46px_-14px_rgba(8,5,18,0.85)]"
          />

          {/* Center readout or in-place reveal */}
          <div className="relative z-10 text-center px-3">
            {!isBreaking ? (
              <CountdownReadout onUnlocked={startBreakSequence} />
            ) : breakStage < 5 ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6 }}
                className="font-hand text-2xl sm:text-3xl text-champagne"
              >
                Untying the seal…
              </motion.p>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.86 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, ease: EASE_SMOOTH }}
                className="max-w-md"
              >
                <p className="text-[11px] uppercase tracking-[0.28em] text-champagne mb-2.5">
                  2027 · WIB
                </p>
                <h2
                  className="font-serif text-4xl sm:text-6xl font-semibold text-ink leading-tight mb-3"
                  style={{ textShadow: '2px 2px 0 #F09BB0, 5px 5px 0 rgba(20,16,34,0.72)' }}
                >
                  Happy New Year
                </h2>
                {breakStage >= 6 && (
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7 }}
                    className="font-hand text-2xl sm:text-3xl text-champagne"
                  >
                    Your 2027 gift is ready.
                  </motion.p>
                )}
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Bottom dedication */}
        <motion.div
          animate={{ opacity: breakStage >= 5 ? 0 : 1 }}
          transition={{ duration: 0.65 }}
          className="relative z-10 text-center mt-5 sm:mt-8 max-w-sm sm:max-w-lg px-2"
        >
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-ink mb-1.5 sm:mb-2 text-balance">
            A gift for a precious person
          </h1>
          <p className="text-xs sm:text-sm text-taupe leading-relaxed text-balance">
            The seal opens automatically at midnight on January 1, 2027.
          </p>
        </motion.div>

        {/* Preview & test controls */}
        {onPreview && !isBreaking && (
          <div className="mt-6 sm:mt-0 sm:fixed sm:bottom-5 sm:right-5 z-20 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={startBreakSequence}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-champagne/60 bg-[#171326]/90 text-[10px] uppercase tracking-[0.18em] text-champagne hover:bg-champagne hover:text-[#141022] focus-visible:outline-2 focus-visible:outline-champagne transition-colors cursor-pointer"
            >
              Test Seal Break
            </button>
            <button
              type="button"
              onClick={onPreview}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#FFF3E3]/22 bg-[#171326]/90 text-[10px] uppercase tracking-[0.18em] text-taupe hover:border-rose hover:text-ink focus-visible:outline-2 focus-visible:outline-champagne transition-colors cursor-pointer"
            >
              Skip to Content
            </button>
          </div>
        )}
      </motion.section>
    </MotionConfig>
  );
}
