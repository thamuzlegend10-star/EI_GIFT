import { useCallback, useEffect, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  type PanInfo,
  useReducedMotion,
} from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { giftData } from '../data/giftData';

interface KineticEditProps {
  isPreviewing: boolean;
  onRewrap: () => void;
  onBackToSeal: () => void;
}

const EASE_SMOOTH: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_SNAP: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_POP = { type: 'spring' as const, stiffness: 340, damping: 24, mass: 0.9 };

const SCENE_DURATIONS = [
  2500, // 0: kinetic bounce opener
  2500, // 1: curtain-wipe split tiles ("2027")
  2700, // 2: starburst zoom-through ("lighter.")
  2700, // 3: blinking geometric eyes + curved arc text
  2900, // 4: wave ribbons + magnifying glass sweep ("YOU")
  4000, // 5: 3-panel tilted collage parallax drift
  2500, // 6: counter-scrolling diagonal kinetic marquee
  2500, // 7: Wish 01 (baseline mask rise)
  2500, // 8: Wish 02 (diagonal whip slam)
  2500, // 9: Wish 03 (elastic per-letter pop)
  2600, // 10: Wish 04 (concentric ripple glide)
  3800, // 11: letter unfold centerpiece
  0,    // 12: finale gift reveal
];

const TOTAL_SCENES = SCENE_DURATIONS.length;

const SCENE_LABELS = [
  'Intro',
  '2027',
  'Light',
  'Eyes',
  'Focus',
  'Notes',
  'Tape',
  'Soft',
  'Brave',
  'Joy',
  'Peace',
  'Letter',
  'Gift',
];

const STICKER_SHADOW = (color: string) =>
  `3px 3px 0 ${color}, 6px 6px 0 rgba(20, 16, 34, 0.72)`;

export function KineticEdit({
  isPreviewing,
  onRewrap,
  onBackToSeal,
}: KineticEditProps) {
  const prefersReduced = useReducedMotion();
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(!prefersReduced);
  const [giftRevealed, setGiftRevealed] = useState(false);

  const isFinale = scene >= TOTAL_SCENES - 1;
  const activePlay = playing && !prefersReduced && !isFinale;

  const go = useCallback((delta: number) => {
    setScene((prev) => {
      const next = Math.max(0, Math.min(TOTAL_SCENES - 1, prev + delta));
      if (next >= TOTAL_SCENES - 1) setPlaying(false);
      return next;
    });
  }, []);

  const jumpTo = (i: number) => {
    setScene(i);
    if (i >= TOTAL_SCENES - 1) setPlaying(false);
  };

  const replay = () => {
    setGiftRevealed(false);
    setScene(0);
    setPlaying(!prefersReduced);
  };

  // Auto-advance scenes smoothly (state updated only inside timeout callback)
  useEffect(() => {
    if (!activePlay) return;
    const ms = SCENE_DURATIONS[scene];
    if (!ms) return;
    const id = window.setTimeout(() => {
      setScene((prev) => {
        const next = Math.min(TOTAL_SCENES - 1, prev + 1);
        if (next >= TOTAL_SCENES - 1) setPlaying(false);
        return next;
      });
    }, ms);
    return () => window.clearTimeout(id);
  }, [scene, activePlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        if (isFinale) replay();
        else setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleSwipe = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -55 || info.velocity.x < -340) go(1);
    else if (info.offset.x > 55 || info.velocity.x > 340) go(-1);
  };

  const handleRevealGift = () => {
    if (giftRevealed) return;
    setGiftRevealed(true);
    confetti({
      particleCount: 70,
      spread: 78,
      origin: { y: 0.62 },
      colors: ['#F5BA72', '#F09BB0', '#7EB8A6', '#FFF3E3'],
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="h-dvh w-full overflow-hidden flex flex-col justify-between select-none relative"
      >
        {/* Minimal top bar */}
        <header className="relative z-30 px-4 sm:px-7 h-14 flex items-center justify-between bg-[#141022]/74 border-b border-[#FFF3E3]/14 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-serif text-lg font-medium text-ink">2027</span>
            <motion.span
              key={scene}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="text-[11px] uppercase tracking-[0.2em] text-champagne"
            >
              {SCENE_LABELS[scene]}
            </motion.span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isPreviewing && (
              <button
                type="button"
                onClick={onBackToSeal}
                className="min-h-[44px] px-3 text-[11px] uppercase tracking-[0.16em] text-taupe hover:text-ink focus-visible:outline-2 focus-visible:outline-champagne rounded-lg cursor-pointer"
              >
                Seal
              </button>
            )}
            <button
              type="button"
              onClick={onRewrap}
              className="min-h-[44px] px-3 text-[11px] uppercase tracking-[0.16em] text-taupe hover:text-ink focus-visible:outline-2 focus-visible:outline-champagne rounded-lg cursor-pointer"
            >
              Re-wrap
            </button>
          </div>
        </header>

        {/* Swipeable GPU-composited kinetic stage */}
        <motion.main
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.08}
          onDragEnd={handleSwipe}
          className="relative flex-1 w-full overflow-hidden flex items-center justify-center px-5"
        >
          <AnimatePresence mode="wait">
            {/* 0: Staggered kinetic bounce opener + soft ring bloom */}
            {scene === 0 && (
              <motion.section
                key="s0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.12, y: -12 }}
                transition={{ duration: 0.34, ease: EASE_SMOOTH }}
                className="relative text-center max-w-2xl"
              >
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.35, opacity: 0 }}
                  animate={{ scale: 1.15, opacity: 0.28 }}
                  transition={{ duration: 1.3, ease: EASE_SMOOTH }}
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 sm:w-96 sm:h-96 rounded-full border-2 border-[#F09BB0]"
                />
                <div className="relative z-10 flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-5 gap-y-2 mb-5">
                  {['Happy', 'New', 'Year,'].map((word, i) => (
                    <motion.span
                      key={word}
                      initial={{ opacity: 0, y: i % 2 === 0 ? 40 : -34, scale: 0.72, rotate: i % 2 === 0 ? -6 : 6 }}
                      animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                      transition={{ ...SPRING_POP, delay: i * 0.14 }}
                      className="font-serif text-5xl sm:text-7xl font-semibold text-ink inline-block"
                      style={{ textShadow: STICKER_SHADOW('#F09BB0') }}
                    >
                      {word}
                    </motion.span>
                  ))}
                </div>
                <motion.p
                  initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)', rotate: -2 }}
                  animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)', rotate: -1 }}
                  transition={{ delay: 0.52, duration: 0.58, ease: EASE_SMOOTH }}
                  className="relative z-10 font-hand text-3xl sm:text-5xl text-champagne"
                  style={{ textShadow: '0 2px 14px rgba(14,10,28,0.88)' }}
                >
                  {giftData.recipientName}
                </motion.p>
              </motion.section>
            )}

            {/* 1: Curtain-wipe split color tiles ("2027") */}
            {scene === 1 && (
              <motion.section
                key="s1"
                initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
                animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
                exit={{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
                transition={{ duration: 0.38, ease: EASE_SMOOTH }}
                className="text-center"
              >
                <div className="flex items-center justify-center gap-2 sm:gap-3.5 mb-6">
                  {[
                    { ch: '2', bg: '#F09BB0', dy: -46, rot: -8 },
                    { ch: '0', bg: '#F5BA72', dy: 46, rot: 7 },
                    { ch: '2', bg: '#7EB8A6', dy: -46, rot: -5 },
                    { ch: '7', bg: '#C9A4E8', dy: 46, rot: 8 },
                  ].map((tile, i) => (
                    <motion.div
                      key={i}
                      initial={{ y: tile.dy, opacity: 0, scale: 0.72, rotate: tile.rot * 2 }}
                      animate={{ y: 0, opacity: 1, scale: 1, rotate: tile.rot * 0.35 }}
                      transition={{ ...SPRING_POP, delay: 0.1 + i * 0.08 }}
                      className="w-16 h-20 sm:w-24 sm:h-28 flex items-center justify-center rounded-lg border-2 border-[#FFF3E3]/85 shadow-[4px_5px_0_rgba(20,16,34,0.8)]"
                      style={{ backgroundColor: tile.bg }}
                    >
                      <span className="font-serif text-4xl sm:text-6xl font-semibold text-[#141022]">
                        {tile.ch}
                      </span>
                    </motion.div>
                  ))}
                </div>
                <motion.p
                  initial={{ opacity: 0, clipPath: 'inset(0 50% 0 50%)' }}
                  animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0%)' }}
                  transition={{ delay: 0.48, duration: 0.52, ease: EASE_SMOOTH }}
                  className="font-serif text-2xl sm:text-4xl text-ink"
                  style={{ textShadow: '0 2px 12px rgba(14,10,28,0.92)' }}
                >
                  Another page turned.
                </motion.p>
              </motion.section>
            )}

            {/* 2: Counter-rotating starburst zoom-through depth */}
            {scene === 2 && (
              <motion.section
                key="s2"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.45 }}
                transition={{ duration: 0.38, ease: EASE_SMOOTH }}
                className="relative w-full h-full flex items-center justify-center"
              >
                <motion.svg
                  viewBox="0 0 400 400"
                  aria-hidden="true"
                  initial={{ scale: 0.3, opacity: 0, rotate: -18 }}
                  animate={{ scale: 1.75, opacity: 0.42, rotate: 22 }}
                  transition={{ duration: 2.3, ease: EASE_SMOOTH }}
                  className="pointer-events-none absolute w-[min(92vw,540px)] h-[min(92vw,540px)]"
                >
                  {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
                    <line
                      key={deg}
                      x1="200"
                      y1="200"
                      x2="200"
                      y2="0"
                      stroke="#F09BB0"
                      strokeWidth={deg % 72 === 0 ? '6' : '3'}
                      transform={`rotate(${deg} 200 200)`}
                    />
                  ))}
                </motion.svg>

                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 1.5, opacity: 0 }}
                  animate={{ scale: 1.05, opacity: 0.16 }}
                  transition={{ duration: 1.2, ease: EASE_SMOOTH }}
                  className="pointer-events-none absolute font-serif text-[22vw] sm:text-[154px] font-semibold text-[#F09BB0] tracking-tight"
                >
                  LIGHT
                </motion.span>

                <div className="relative z-10 text-center max-w-xl px-3">
                  <motion.p
                    initial={{ x: -36, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.42, ease: EASE_SNAP }}
                    className="font-hand text-3xl sm:text-4xl text-champagne mb-2"
                    style={{ textShadow: '0 2px 12px rgba(14,10,28,0.95)' }}
                  >
                    You made heavy school days
                  </motion.p>
                  <motion.h2
                    initial={{ scale: 0.55, opacity: 0, rotate: -5 }}
                    animate={{ scale: 1, opacity: 1, rotate: -1 }}
                    transition={{ ...SPRING_POP, delay: 0.28 }}
                    className="font-serif text-6xl sm:text-8xl font-semibold text-ink tracking-tight"
                    style={{ textShadow: STICKER_SHADOW('#F09BB0') }}
                  >
                    lighter.
                  </motion.h2>
                </div>
              </motion.section>
            )}

            {/* 3: Playful blinking geometric eyes + curved arc typography (ref.mp4 2.0-3.3s) */}
            {scene === 3 && (
              <motion.section
                key="s3"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, x: -70 }}
                transition={{ duration: 0.34, ease: EASE_SMOOTH }}
                className="relative w-full max-w-xl flex flex-col items-center justify-center"
              >
                <div className="flex items-center justify-center gap-4 sm:gap-7 mb-5">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ scaleY: 0, opacity: 0, y: i === 1 ? -14 : 14 }}
                      animate={{
                        scaleY: [0, 1, 1, 0.08, 1],
                        opacity: 1,
                        y: i === 1 ? -8 : 10,
                      }}
                      transition={{
                        delay: i * 0.14,
                        duration: 1.5,
                        times: [0, 0.24, 0.62, 0.72, 0.85],
                        ease: EASE_SMOOTH,
                      }}
                      className="shrink-0"
                    >
                      <svg
                        viewBox="0 0 110 70"
                        className={i === 1 ? 'w-28 h-20 sm:w-36 sm:h-24' : 'w-20 h-14 sm:w-28 sm:h-20'}
                        aria-hidden="true"
                      >
                        <path
                          d="M6,35 Q55,-14 104,35 Q55,84 6,35 Z"
                          fill="#FFF3E3"
                          stroke="#F09BB0"
                          strokeWidth="4"
                        />
                        <circle
                          cx="55"
                          cy="35"
                          r={i === 1 ? '18' : '15'}
                          fill={i === 1 ? '#F09BB0' : '#7EB8A6'}
                        />
                        <circle cx="55" cy="35" r="7" fill="#141022" />
                        <circle cx="61" cy="29" r="3.5" fill="#FFF3E3" />
                      </svg>
                    </motion.div>
                  ))}
                </div>

                <motion.svg viewBox="0 0 420 96" className="w-full max-w-md h-24" aria-hidden="true">
                  <defs>
                    <path id="eyeArc" d="M 24 72 Q 210 10 396 72" />
                  </defs>
                  <motion.text
                    fill="#F5BA72"
                    fontSize="28"
                    fontFamily="Klee One, cursive"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.35, duration: 0.5 }}
                    style={{ textShadow: '0 2px 10px rgba(14,10,28,0.9)' }}
                  >
                    <textPath href="#eyeArc" startOffset="50%" textAnchor="middle">
                      looking out for each other
                    </textPath>
                  </motion.text>
                </motion.svg>
              </motion.section>
            )}

            {/* 4: Sweeping curved ribbon waves + magnifying glass glide over "YOU" */}
            {scene === 4 && (
              <motion.section
                key="s4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.24 }}
                transition={{ duration: 0.32, ease: EASE_SMOOTH }}
                className="relative w-full h-full flex items-center justify-center overflow-hidden"
              >
                <motion.svg
                  viewBox="0 0 800 320"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  initial={{ x: -160, opacity: 0 }}
                  animate={{ x: 0, opacity: 0.42 }}
                  transition={{ duration: 1.1, ease: EASE_SMOOTH }}
                  className="pointer-events-none absolute inset-x-0 w-[130%] h-64 sm:h-80"
                >
                  <path
                    d="M0,120 Q200,20 400,120 T800,120 L800,190 Q600,90 400,190 T0,190 Z"
                    fill="#F09BB0"
                  />
                  <path
                    d="M0,200 Q200,100 400,200 T800,200 L800,255 Q600,155 400,255 T0,255 Z"
                    fill="#FFF3E3"
                  />
                </motion.svg>

                <div className="relative z-10 text-center">
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="font-hand text-3xl sm:text-4xl text-ink mb-3"
                    style={{ textShadow: '0 2px 12px rgba(14,10,28,0.92)' }}
                  >
                    always glad to have
                  </motion.p>
                  <div className="relative inline-flex items-center justify-center">
                    <motion.h2
                      initial={{ scale: 0.78, opacity: 0 }}
                      animate={{ scale: [0.78, 1.16, 1.02], opacity: 1 }}
                      transition={{ delay: 0.25, duration: 1.0, ease: EASE_SMOOTH }}
                      className="font-serif text-6xl sm:text-8xl font-semibold text-ink px-8 py-4"
                      style={{ textShadow: STICKER_SHADOW('#7EB8A6') }}
                    >
                      YOU
                    </motion.h2>

                    <motion.svg
                      viewBox="0 0 180 180"
                      aria-hidden="true"
                      initial={{ x: -135, y: 28, scale: 0.7, opacity: 0, rotate: -14 }}
                      animate={{ x: 0, y: 2, scale: 1.08, opacity: 1, rotate: 0 }}
                      transition={{ delay: 0.14, duration: 1.25, ease: EASE_SMOOTH }}
                      className="pointer-events-none absolute w-40 h-40 sm:w-56 sm:h-56"
                    >
                      <circle
                        cx="84"
                        cy="78"
                        r="52"
                        fill="rgba(255,243,227,0.12)"
                        stroke="#F09BB0"
                        strokeWidth="12"
                      />
                      <line
                        x1="48"
                        y1="118"
                        x2="18"
                        y2="162"
                        stroke="#F09BB0"
                        strokeWidth="15"
                        strokeLinecap="round"
                      />
                      <path
                        d="M54 56 A36 36 0 0 1 82 40"
                        fill="none"
                        stroke="#FFF3E3"
                        strokeWidth="5"
                        strokeLinecap="round"
                        opacity="0.75"
                      />
                    </motion.svg>
                  </div>
                </div>
              </motion.section>
            )}

            {/* 5: 3-panel tilted typographic collage with continuous parallax pan */}
            {scene === 5 && (
              <motion.section
                key="s5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: -80 }}
                transition={{ duration: 0.36, ease: EASE_SMOOTH }}
                className="relative w-full max-w-4xl h-[min(68dvh,470px)] flex items-center justify-center"
              >
                {[
                  { text: '2026', top: '3%', left: '5%', rot: -12, color: '#F09BB0' },
                  { text: 'laughs', bottom: '4%', left: '9%', rot: 6, color: '#F5BA72' },
                  { text: 'chats', top: '7%', right: '7%', rot: 10, color: '#7EB8A6' },
                  { text: 'always', bottom: '6%', right: '6%', rot: -8, color: '#C9A4E8' },
                ].map((w, i) => (
                  <motion.span
                    key={w.text}
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.45, rotate: w.rot * 1.4 }}
                    animate={{ opacity: 0.9, scale: 1, rotate: w.rot }}
                    transition={{ ...SPRING_POP, delay: 0.1 + i * 0.11 }}
                    className="pointer-events-none absolute font-hand text-2xl sm:text-5xl font-semibold"
                    style={{
                      top: w.top,
                      bottom: w.bottom,
                      left: w.left,
                      right: w.right,
                      color: w.color,
                      textShadow: '0 2px 10px rgba(14,10,28,0.9)',
                    }}
                  >
                    {w.text}
                  </motion.span>
                ))}

                <motion.div
                  initial={{ x: 24 }}
                  animate={{ x: -24 }}
                  transition={{ duration: 3.9, ease: 'easeInOut' }}
                  className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-5 w-full max-w-3xl px-2"
                >
                  {giftData.memories.items.slice(0, 3).map((mem, i) => {
                    const rot = i === 0 ? -4.5 : i === 1 ? 1.5 : 4.5;
                    const yShift = i === 1 ? -10 : 8;
                    return (
                      <motion.div
                        key={mem.id}
                        initial={{ opacity: 0, y: 42, scale: 0.85, rotate: rot * 1.8 }}
                        animate={{ opacity: 1, y: yShift, scale: 1, rotate: rot }}
                        transition={{ ...SPRING_POP, delay: i * 0.16 }}
                        className="bg-[#FFF3E3] text-[#141022] p-2.5 sm:p-5 pb-3.5 sm:pb-8 rounded-sm shadow-[0_16px_34px_-14px_rgba(8,5,18,0.85)]"
                      >
                        <div className="bg-[#1D172C] text-[#FFF3E3] px-3 py-2.5 sm:p-4 rounded-[2px] sm:min-h-[146px] flex flex-col justify-center">
                          <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-[#F5BA72] mb-0.5 sm:mb-1.5">
                            {mem.season}
                          </p>
                          <h3 className="font-hand text-xl sm:text-[26px] leading-tight">
                            {mem.title}
                          </h3>
                        </div>
                        <p className="mt-1.5 sm:mt-2.5 text-[11px] sm:text-[13px] leading-snug text-[#2B2038] font-medium line-clamp-2 sm:line-clamp-none">
                          {mem.caption}
                        </p>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </motion.section>
            )}

            {/* 6: Counter-scrolling diagonal kinetic marquee tape */}
            {scene === 6 && (
              <motion.section
                key="s6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.3, ease: EASE_SMOOTH }}
                className="relative w-full h-full flex items-center justify-center overflow-hidden"
              >
                <div className="pointer-events-none absolute w-[140%] -rotate-6 flex flex-col gap-5 opacity-85">
                  <motion.div
                    initial={{ x: '-14%' }}
                    animate={{ x: '4%' }}
                    transition={{ duration: 2.5, ease: 'linear' }}
                    className="bg-[#F09BB0] text-[#141022] py-2 font-serif text-xl sm:text-3xl font-semibold tracking-widest whitespace-nowrap text-center"
                  >
                    LAUGHS · CHATS · WIN STREAKS · 2026 · LAUGHS · CHATS · WIN STREAKS · 2026
                  </motion.div>
                  <motion.div
                    initial={{ x: '4%' }}
                    animate={{ x: '-14%' }}
                    transition={{ duration: 2.5, ease: 'linear' }}
                    className="bg-[#F5BA72] text-[#141022] py-2 font-hand text-2xl sm:text-4xl font-semibold tracking-wide whitespace-nowrap text-center"
                  >
                    stepping into 2027 · stepping into 2027 · stepping into 2027
                  </motion.div>
                </div>

                <motion.div
                  initial={{ scale: 0.5, opacity: 0, rotate: 6 }}
                  animate={{ scale: 1, opacity: 1, rotate: -2 }}
                  transition={{ ...SPRING_POP, delay: 0.16 }}
                  className="relative z-10 bg-[#141022]/90 border-2 border-[#FFF3E3] px-7 py-5 rounded-lg shadow-[6px_6px_0_#7EB8A6] text-center"
                >
                  <h2 className="font-serif text-4xl sm:text-6xl font-semibold text-ink">
                    Four Wishes
                  </h2>
                  <p className="font-hand text-2xl text-champagne mt-1">
                    for your 2027
                  </p>
                </motion.div>
              </motion.section>
            )}

            {/* 7: Wish 01 — Baseline mask curtain rise */}
            {scene === 7 && (
              <motion.section
                key="s7"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -32 }}
                transition={{ duration: 0.3, ease: EASE_SMOOTH }}
                className="text-center max-w-lg px-4"
              >
                <p className="text-xs uppercase tracking-[0.24em] text-[#F5BA72] font-medium mb-3">
                  Wish 01
                </p>
                <div className="overflow-hidden mb-5 py-1">
                  <motion.h2
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.55, ease: EASE_SMOOTH }}
                    className="font-serif text-6xl sm:text-9xl font-semibold tracking-tight text-ink leading-none"
                    style={{ textShadow: STICKER_SHADOW('#F5BA72') }}
                  >
                    SOFT
                  </motion.h2>
                </div>
                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.42, ease: EASE_SMOOTH }}
                  className="text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/74 border border-[#F5BA72]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[0].message}
                </motion.p>
              </motion.section>
            )}

            {/* 8: Wish 02 — Diagonal whip slam */}
            {scene === 8 && (
              <motion.section
                key="s8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: 90 }}
                transition={{ duration: 0.28, ease: EASE_SMOOTH }}
                className="text-center max-w-lg px-4"
              >
                <p className="text-xs uppercase tracking-[0.24em] text-[#F09BB0] font-medium mb-3">
                  Wish 02
                </p>
                <motion.h2
                  initial={{ x: -130, skewX: -24, opacity: 0 }}
                  animate={{ x: 0, skewX: 0, opacity: 1 }}
                  transition={{ duration: 0.48, ease: EASE_SNAP }}
                  className="font-serif text-6xl sm:text-9xl font-semibold tracking-tight text-ink leading-none mb-5"
                  style={{ textShadow: STICKER_SHADOW('#F09BB0') }}
                >
                  BRAVE
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, x: 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.26, duration: 0.42, ease: EASE_SMOOTH }}
                  className="text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/74 border border-[#F09BB0]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[1].message}
                </motion.p>
              </motion.section>
            )}

            {/* 9: Wish 03 — Elastic per-letter pop wave */}
            {scene === 9 && (
              <motion.section
                key="s9"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.18 }}
                transition={{ duration: 0.3, ease: EASE_SMOOTH }}
                className="text-center max-w-lg px-4"
              >
                <p className="text-xs uppercase tracking-[0.24em] text-[#7EB8A6] font-medium mb-3">
                  Wish 03
                </p>
                <h2 className="flex items-center justify-center gap-1 sm:gap-2 mb-5">
                  {['J', 'O', 'Y'].map((ch, i) => (
                    <motion.span
                      key={ch}
                      initial={{ y: -56, opacity: 0, scale: 0.5, rotate: i === 1 ? 10 : -10 }}
                      animate={{ y: 0, opacity: 1, scale: 1, rotate: i === 1 ? -2 : 2 }}
                      transition={{ ...SPRING_POP, delay: i * 0.12 }}
                      className="font-serif text-7xl sm:text-9xl font-semibold text-ink inline-block leading-none"
                      style={{ textShadow: STICKER_SHADOW('#7EB8A6') }}
                    >
                      {ch}
                    </motion.span>
                  ))}
                </h2>
                <motion.p
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.36, duration: 0.4, ease: EASE_SMOOTH }}
                  className="text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/74 border border-[#7EB8A6]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[2].message}
                </motion.p>
              </motion.section>
            )}

            {/* 10: Wish 04 — Concentric ripple bloom + calm glide */}
            {scene === 10 && (
              <motion.section
                key="s10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.4, ease: EASE_SMOOTH }}
                className="relative text-center max-w-lg px-4"
              >
                {[0, 1].map((r) => (
                  <motion.div
                    key={r}
                    aria-hidden="true"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1.45 + r * 0.32, opacity: 0.25 }}
                    transition={{ delay: r * 0.24, duration: 1.4, ease: EASE_SMOOTH }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-[#C9A4E8]"
                  />
                ))}
                <p className="relative z-10 text-xs uppercase tracking-[0.24em] text-[#C9A4E8] font-medium mb-3">
                  Wish 04
                </p>
                <motion.h2
                  initial={{ opacity: 0, scale: 0.88, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.72, ease: EASE_SMOOTH }}
                  className="relative z-10 font-serif text-6xl sm:text-9xl font-semibold tracking-tight text-ink leading-none mb-5"
                  style={{ textShadow: STICKER_SHADOW('#C9A4E8') }}
                >
                  PEACE
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.32, duration: 0.55, ease: EASE_SMOOTH }}
                  className="relative z-10 text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/74 border border-[#C9A4E8]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[3].message}
                </motion.p>
              </motion.section>
            )}

            {/* 11: Centerpiece letter unfold */}
            {scene === 11 && (
              <motion.section
                key="s11"
                initial={{ opacity: 0, scaleY: 0.25 }}
                animate={{ opacity: 1, scaleY: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.5, ease: EASE_SMOOTH }}
                className="w-full max-w-lg bg-[#171326]/86 border border-[#FFF3E3]/16 rounded-2xl p-7 sm:p-10 text-center shadow-[0_24px_56px_-18px_rgba(8,5,18,0.85)]"
              >
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="text-[11px] uppercase tracking-[0.22em] text-champagne mb-4"
                >
                  {giftData.letter.date}
                </motion.p>
                <motion.h2
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.32, duration: 0.42, ease: EASE_SMOOTH }}
                  className="font-serif text-3xl sm:text-4xl font-medium text-ink leading-tight mb-5"
                >
                  {giftData.letter.title}
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.48, duration: 0.46, ease: EASE_SMOOTH }}
                  className="text-[15px] sm:text-base text-ink/90 leading-relaxed mb-7"
                >
                  {giftData.letter.paragraphs[2]}
                </motion.p>
                <motion.p
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.72, duration: 0.4, ease: EASE_SMOOTH }}
                  className="font-hand text-3xl text-champagne"
                >
                  {giftData.letter.closing}
                </motion.p>
              </motion.section>
            )}

            {/* 12: Framed centerpiece finale ("I'll buy you weekly diamond pass") */}
            {scene === 12 && (
              <motion.section
                key="s12"
                initial={{ opacity: 0, scale: 0.86 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.52, ease: EASE_SMOOTH }}
                className="relative w-full max-w-md text-center"
              >
                {giftRevealed && (
                  <motion.svg
                    viewBox="0 0 400 400"
                    aria-hidden="true"
                    initial={{ scale: 0.4, opacity: 0, rotate: 0 }}
                    animate={{ scale: 1.55, opacity: 0.38, rotate: 30 }}
                    transition={{ duration: 1.3, ease: EASE_SMOOTH }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 sm:w-[460px] sm:h-[460px]"
                  >
                    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                      <line
                        key={deg}
                        x1="200"
                        y1="200"
                        x2="200"
                        y2="10"
                        stroke="#F5BA72"
                        strokeWidth="4"
                        transform={`rotate(${deg} 200 200)`}
                      />
                    ))}
                  </motion.svg>
                )}

                <motion.div
                  animate={{ scale: giftRevealed ? 1.04 : 1, rotate: giftRevealed ? 0 : -1 }}
                  transition={{ duration: 0.55, ease: EASE_SMOOTH }}
                  className="relative z-10 bg-[#FFF3E3] text-[#141022] p-5 sm:p-7 pb-8 rounded-sm shadow-[0_24px_58px_-16px_rgba(8,5,18,0.9)]"
                >
                  <div className="bg-[#171326] text-[#FFF3E3] rounded-[2px] px-6 py-10 sm:py-12 flex flex-col items-center justify-center min-h-[240px]">
                    {!giftRevealed ? (
                      <>
                        <h2 className="font-serif text-3xl sm:text-4xl font-medium mb-6">
                          {giftData.voucher.passTitle}
                        </h2>
                        <button
                          type="button"
                          onClick={handleRevealGift}
                          className="min-h-[46px] px-8 py-3 rounded-lg bg-champagne text-[#141022] text-xs uppercase tracking-[0.18em] font-semibold hover:bg-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne transition-colors cursor-pointer"
                        >
                          {giftData.voucher.ctaUnseal}
                        </button>
                      </>
                    ) : (
                      <motion.h2
                        initial={{ opacity: 0, scale: 0.65, rotate: -4 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        transition={SPRING_POP}
                        className="font-serif text-3xl sm:text-4xl font-semibold text-ink leading-snug"
                        style={{ textShadow: STICKER_SHADOW('#F09BB0') }}
                      >
                        {giftData.voucher.giftHeadline}
                      </motion.h2>
                    )}
                  </div>
                  <p className="mt-4 font-hand text-2xl text-[#2B2038]">
                    {giftRevealed ? 'Happy 2027' : 'Tap to open'}
                  </p>
                </motion.div>
              </motion.section>
            )}
          </AnimatePresence>
        </motion.main>

        {/* Bottom timeline playback bar with live scaleX fill */}
        <footer className="relative z-30 px-4 sm:px-7 py-3 bg-[#141022]/78 border-t border-[#FFF3E3]/14 shrink-0">
          <div className="max-w-xl mx-auto flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={scene === 0}
              aria-label="Previous beat"
              className="w-11 h-11 rounded-lg bg-[#1D172C] border border-[#FFF3E3]/16 flex items-center justify-center text-ink disabled:opacity-35 disabled:cursor-not-allowed hover:border-champagne/70 focus-visible:outline-2 focus-visible:outline-champagne cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => (isFinale ? replay() : setPlaying((p) => !p))}
              aria-label={isFinale ? 'Replay edit' : activePlay ? 'Pause edit' : 'Play edit'}
              className="w-11 h-11 rounded-lg bg-champagne text-[#141022] flex items-center justify-center hover:bg-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne cursor-pointer shrink-0"
            >
              {activePlay ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <div className="flex-1 flex items-center gap-1" role="tablist" aria-label="Edit timeline">
              {SCENE_LABELS.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={i === scene}
                  aria-label={`Jump to ${label}`}
                  onClick={() => jumpTo(i)}
                  className="h-11 flex-1 flex items-center cursor-pointer group focus-visible:outline-2 focus-visible:outline-champagne rounded"
                >
                  <span className="relative block w-full h-1.5 rounded-sm bg-[#FFF3E3]/24 overflow-hidden">
                    {i < scene && <span className="absolute inset-0 bg-rose/85" />}
                    {i === scene && (
                      <motion.span
                        key={`${scene}-${activePlay ? 'p' : 's'}`}
                        initial={{ scaleX: activePlay ? 0 : 1 }}
                        animate={{ scaleX: 1 }}
                        transition={
                          activePlay
                            ? { duration: SCENE_DURATIONS[scene] / 1000, ease: 'linear' }
                            : { duration: 0.2 }
                        }
                        style={{ transformOrigin: 'left' }}
                        className="absolute inset-0 bg-champagne"
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={replay}
              aria-label="Replay edit"
              className="w-11 h-11 rounded-lg bg-[#1D172C] border border-[#FFF3E3]/16 flex items-center justify-center text-ink hover:border-champagne/70 focus-visible:outline-2 focus-visible:outline-champagne cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => go(1)}
              disabled={isFinale}
              aria-label="Next beat"
              className="w-11 h-11 rounded-lg bg-[#1D172C] border border-[#FFF3E3]/16 flex items-center justify-center text-ink disabled:opacity-35 disabled:cursor-not-allowed hover:border-champagne/70 focus-visible:outline-2 focus-visible:outline-champagne cursor-pointer shrink-0"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </footer>
      </motion.div>
    </MotionConfig>
  );
}
