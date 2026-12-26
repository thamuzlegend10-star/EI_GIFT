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

// Unified cinematic curves inspired by After Effects velocity graphs
const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_SNAP: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_TIGHT = { type: 'spring' as const, stiffness: 380, damping: 28, mass: 0.85 };
const SPRING_ELASTIC = { type: 'spring' as const, stiffness: 300, damping: 18, mass: 0.9 };

const SCENE_DURATIONS = [
  3800, // 0: Masked kinetic opener + ink underline
  3800, // 1: Vertical odometer roll (2026 -> 2027)
  4800, // 2: Locked-anchor match cut ("You" stays fixed while lines cut)
  4200, // 3: Word-by-word karaoke sweep ("You made heavy days lighter")
  3800, // 4: Refined blinking eyes + curved arc text
  4000, // 5: Sweeping bezier ribbon + magnifying lens focus
  7500, // 6: Interactive 3D flip memory cards
  4600, // 7: Wish 01 — baseline mask curtain rise ("SOFT")
  4600, // 8: Wish 02 — diagonal whip-snap + slash line ("BRAVE")
  4600, // 9: Wish 03 — harmonic per-letter bounce wave ("JOY")
  4600, // 10: Wish 04 — calm concentric ring bloom ("PEACE")
  11500, // 11: Folded letter sheet (3 paragraphs revealed one by one)
  0,    // 12: Finale receipt-style gift reveal
];

const SPEEDS = [
  { label: '1×', mult: 1 },
  { label: '0.75×', mult: 1.33 },
  { label: '1.35×', mult: 0.74 },
];

const TOTAL_SCENES = SCENE_DURATIONS.length;

const SCENE_LABELS = [
  'Intro',
  'Roll',
  'Match',
  'Lyrics',
  'Look',
  'Focus',
  'Notes',
  'Soft',
  'Brave',
  'Joy',
  'Peace',
  'Letter',
  'Gift',
];

const ECHO_SHADOW = (color: string) =>
  `2px 2px 0 ${color}, 5px 5px 0 rgba(20, 16, 34, 0.72)`;

const MATCH_LINES = [
  'made heavy school days lighter',
  'kept random chats worth staying for',
  'made 2026 easy to remember',
];

export function KineticEdit({
  isPreviewing,
  onRewrap,
  onBackToSeal,
}: KineticEditProps) {
  const prefersReduced = useReducedMotion();
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(!prefersReduced);
  const [matchIdx, setMatchIdx] = useState(0);
  const [lyricIdx, setLyricIdx] = useState(0);
  const [letterStep, setLetterStep] = useState(0);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [giftRevealed, setGiftRevealed] = useState(false);

  const speed = SPEEDS[speedIdx];
  const isFinale = scene >= TOTAL_SCENES - 1;
  const activePlay = playing && !prefersReduced && !isFinale;
  const sceneMs = Math.round(SCENE_DURATIONS[scene] * speed.mult);

  const go = useCallback((delta: number) => {
    setMatchIdx(0);
    setLyricIdx(0);
    setLetterStep(0);
    setScene((prev) => {
      const next = Math.max(0, Math.min(TOTAL_SCENES - 1, prev + delta));
      if (next >= TOTAL_SCENES - 1) setPlaying(false);
      return next;
    });
  }, []);

  const jumpTo = (i: number) => {
    setMatchIdx(0);
    setLyricIdx(0);
    setLetterStep(0);
    setScene(i);
    if (i >= TOTAL_SCENES - 1) setPlaying(false);
  };

  const replay = () => {
    setGiftRevealed(false);
    setMatchIdx(0);
    setLyricIdx(0);
    setLetterStep(0);
    setFlippedIds([]);
    setScene(0);
    setPlaying(!prefersReduced);
  };

  const toggleFlipCard = (id: string) => {
    // Pause auto-advance when user flips a memory card to read it
    setPlaying(false);
    setFlippedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Master timeline progression (state updated only inside timer callbacks)
  useEffect(() => {
    if (!activePlay || !sceneMs) return;
    const id = window.setTimeout(() => {
      setMatchIdx(0);
      setLyricIdx(0);
      setLetterStep(0);
      setScene((prev) => {
        const next = Math.min(TOTAL_SCENES - 1, prev + 1);
        if (next >= TOTAL_SCENES - 1) setPlaying(false);
        return next;
      });
    }, sceneMs);
    return () => window.clearTimeout(id);
  }, [scene, activePlay, sceneMs]);

  // Sub-beat stepper for Beat 2 (Match Cut) and Beat 3 (Karaoke Sweep)
  useEffect(() => {
    if (prefersReduced) return;
    if (scene === 2) {
      const t1 = window.setTimeout(() => setMatchIdx(1), Math.round(1600 * speed.mult));
      const t2 = window.setTimeout(() => setMatchIdx(2), Math.round(3200 * speed.mult));
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    if (scene === 3) {
      const timers = [1, 2, 3, 4].map((step) =>
        window.setTimeout(() => setLyricIdx(step), Math.round(step * 620 * speed.mult))
      );
      return () => timers.forEach((id) => window.clearTimeout(id));
    }
    if (scene === 11 && activePlay) {
      const t1 = window.setTimeout(() => setLetterStep(1), Math.round(3500 * speed.mult));
      const t2 = window.setTimeout(() => setLetterStep(2), Math.round(7100 * speed.mult));
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [scene, prefersReduced, speed.mult, activePlay]);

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
      particleCount: 68,
      spread: 76,
      origin: { y: 0.62 },
      colors: ['#F5BA72', '#F09BB0', '#7EB8A6', '#FFF3E3'],
    });
  };

  const lyricWords = ['You', 'made', 'heavy', 'days', 'lighter.'];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.38 }}
        className="h-dvh w-full overflow-hidden flex flex-col justify-between select-none relative"
      >
        {/* Tidy top bar */}
        <header className="relative z-30 px-4 sm:px-7 h-14 flex items-center justify-between bg-[#141022]/74 border-b border-[#FFF3E3]/14 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-serif text-lg font-medium text-ink">2027</span>
            <motion.span
              key={scene}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="text-[11px] uppercase tracking-[0.2em] text-champagne tabular-nums"
            >
              {String(scene + 1).padStart(2, '0')} · {SCENE_LABELS[scene]}
            </motion.span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
              aria-label={`Change playback speed, currently ${speed.label}`}
              className="min-h-[44px] px-2.5 text-[11px] font-medium tabular-nums text-champagne hover:text-ink focus-visible:outline-2 focus-visible:outline-champagne rounded-lg cursor-pointer"
            >
              {speed.label}
            </button>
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

        {/* Locked-FPS GPU kinetic stage */}
        <motion.main
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.07}
          onDragEnd={handleSwipe}
          className="relative flex-1 w-full overflow-hidden flex items-center justify-center px-5"
        >
          <AnimatePresence mode="wait">
            {/* 0: Masked baseline opener + SVG ink underline draw */}
            {scene === 0 && (
              <motion.section
                key="s0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -28 }}
                transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                className="text-center max-w-2xl"
              >
                <div className="flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-5 overflow-hidden py-3 mb-2">
                  {['Happy', 'New', 'Year,'].map((word, i) => (
                    <motion.span
                      key={word}
                      initial={{ y: '115%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      transition={{ ...SPRING_TIGHT, delay: i * 0.12 }}
                      className="inline-block font-serif text-5xl sm:text-7xl font-semibold text-ink will-change-transform"
                      style={{ textShadow: ECHO_SHADOW('#F09BB0') }}
                    >
                      {word}
                    </motion.span>
                  ))}
                </div>
                <div className="relative inline-block">
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.44, duration: 0.42, ease: EASE_OUT_EXPO }}
                    className="font-hand text-3xl sm:text-5xl text-champagne pb-2"
                    style={{ textShadow: '0 2px 14px rgba(14,10,28,0.88)' }}
                  >
                    {giftData.recipientName}
                  </motion.p>
                  <svg
                    viewBox="0 0 280 18"
                    aria-hidden="true"
                    className="w-full h-4 overflow-visible"
                  >
                    <motion.path
                      d="M4,11 Q140,2 276,10"
                      fill="none"
                      stroke="#F09BB0"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ delay: 0.62, duration: 0.72, ease: EASE_OUT_EXPO }}
                    />
                  </svg>
                </div>
              </motion.section>
            )}

            {/* 1: Vertical odometer / split-flap roll (2026 -> 2027) */}
            {scene === 1 && (
              <motion.section
                key="s1"
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
                className="text-center"
              >
                <div className="flex items-center justify-center gap-2 sm:gap-3 mb-6">
                  {['2', '0', '2'].map((d, i) => (
                    <div
                      key={i}
                      className="w-16 h-24 sm:w-24 sm:h-32 rounded-lg bg-[#171326]/90 border border-[#FFF3E3]/24 flex items-center justify-center shadow-[0_14px_30px_-14px_rgba(8,5,18,0.9)]"
                    >
                      <span className="font-serif text-5xl sm:text-7xl font-semibold text-ink tabular-nums">
                        {d}
                      </span>
                    </div>
                  ))}
                  {/* Rolling final digit slot: 6 rolls cleanly out, 7 locks in */}
                  <div className="relative w-16 h-24 sm:w-24 sm:h-32 rounded-lg bg-[#F5BA72] border-2 border-[#FFF3E3] overflow-hidden shadow-[4px_5px_0_rgba(20,16,34,0.8)]">
                    <motion.div
                      initial={{ y: '0%' }}
                      animate={{ y: '-50%' }}
                      transition={{ delay: 0.55, duration: 0.78, ease: EASE_OUT_EXPO }}
                      className="flex flex-col w-full h-[200%] will-change-transform"
                    >
                      <span className="h-1/2 flex items-center justify-center font-serif text-5xl sm:text-7xl font-semibold text-[#141022]/70 tabular-nums">
                        6
                      </span>
                      <span className="h-1/2 flex items-center justify-center font-serif text-5xl sm:text-7xl font-semibold text-[#141022] tabular-nums">
                        7
                      </span>
                    </motion.div>
                  </div>
                </div>
                <motion.p
                  initial={{ opacity: 0, clipPath: 'inset(0 50% 0 50%)' }}
                  animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0%)' }}
                  transition={{ delay: 0.9, duration: 0.52, ease: EASE_OUT_EXPO }}
                  className="font-hand text-3xl sm:text-4xl text-ink"
                  style={{ textShadow: '0 2px 12px rgba(14,10,28,0.92)' }}
                >
                  ready for the next chapter
                </motion.p>
              </motion.section>
            )}

            {/* 2: Locked-anchor match cut ("You" anchored dead center while lines cut) */}
            {scene === 2 && (
              <motion.section
                key="s2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.12 }}
                transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                className="text-center max-w-2xl px-3"
              >
                <p
                  className="text-[11px] uppercase tracking-[0.26em] text-champagne font-medium mb-4"
                  style={{ textShadow: '0 2px 10px rgba(14,10,28,0.95)' }}
                >
                  In 2026
                </p>
                <div className="flex flex-col items-center">
                  <span
                    className="font-serif text-7xl sm:text-9xl font-semibold text-ink leading-none mb-4"
                    style={{ textShadow: ECHO_SHADOW('#F09BB0') }}
                  >
                    You
                  </span>
                  <div className="min-h-[68px] sm:min-h-[78px] w-full flex items-center justify-center py-2">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={matchIdx}
                        initial={{ y: 18, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -18, opacity: 0 }}
                        transition={{ duration: 0.24, ease: EASE_SNAP }}
                        className="font-hand text-2xl sm:text-4xl leading-snug text-[#FFF3E3] bg-[#141022]/82 border border-[#F09BB0]/45 rounded-lg px-5 py-2.5 text-balance"
                      >
                        {MATCH_LINES[matchIdx]}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </div>
              </motion.section>
            )}

            {/* 3: Word-by-word karaoke beat emphasis sweep */}
            {scene === 3 && (
              <motion.section
                key="s3"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, x: -64 }}
                transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                className="text-center max-w-2xl px-2"
              >
                <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-5 gap-y-2">
                  {lyricWords.map((word, i) => {
                    const active = i === lyricIdx;
                    const past = i < lyricIdx;
                    return (
                      <motion.span
                        key={word}
                        animate={{
                          scale: active ? 1.16 : 1,
                          opacity: active ? 1 : past ? 0.88 : 0.32,
                          color: active ? '#F5BA72' : '#FFF3E3',
                        }}
                        transition={SPRING_TIGHT}
                        className="font-serif text-4xl sm:text-6xl font-semibold inline-block will-change-transform"
                        style={{
                          textShadow: active
                            ? ECHO_SHADOW('#F09BB0')
                            : '0 2px 12px rgba(14,10,28,0.8)',
                        }}
                      >
                        {word}
                      </motion.span>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {/* 4: Symmetrical blinking geometric eyes + curved arc text (ref.mp4 homage) */}
            {scene === 4 && (
              <motion.section
                key="s4"
                initial={{ opacity: 0, x: 56 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 1.08 }}
                transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
                className="relative w-full max-w-xl flex flex-col items-center justify-center"
              >
                <div className="flex items-center justify-center gap-4 sm:gap-7 mb-4">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ scaleY: 0, opacity: 0 }}
                      animate={{
                        scaleY: [0, 1, 1, 0.08, 1],
                        opacity: 1,
                      }}
                      transition={{
                        delay: i * 0.12,
                        duration: 1.55,
                        times: [0, 0.22, 0.62, 0.72, 0.86],
                        ease: EASE_OUT_EXPO,
                      }}
                      className="shrink-0 will-change-transform"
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
                <svg viewBox="0 0 420 90" className="w-full max-w-md h-20" aria-hidden="true">
                  <defs>
                    <path id="tidyEyeArc" d="M 28 66 Q 210 8 392 66" />
                  </defs>
                  <motion.text
                    fill="#F5BA72"
                    fontSize="26"
                    fontFamily="Klee One, cursive"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.34, duration: 0.48 }}
                  >
                    <textPath href="#tidyEyeArc" startOffset="50%" textAnchor="middle">
                      looking out for each other
                    </textPath>
                  </motion.text>
                </svg>
              </motion.section>
            )}

            {/* 5: Clean bezier wave sweep + precision magnifying glass focus */}
            {scene === 5 && (
              <motion.section
                key="s5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.2 }}
                transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                className="relative w-full h-full flex items-center justify-center overflow-hidden"
              >
                <motion.svg
                  viewBox="0 0 800 320"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  initial={{ x: -120, opacity: 0 }}
                  animate={{ x: 0, opacity: 0.36 }}
                  transition={{ duration: 1.0, ease: EASE_OUT_EXPO }}
                  className="pointer-events-none absolute inset-x-0 w-[125%] h-64 sm:h-80 will-change-transform"
                >
                  <path
                    d="M0,125 Q200,35 400,125 T800,125 L800,185 Q600,95 400,185 T0,185 Z"
                    fill="#F09BB0"
                  />
                  <path
                    d="M0,198 Q200,108 400,198 T800,198 L800,248 Q600,158 400,248 T0,248 Z"
                    fill="#FFF3E3"
                  />
                </motion.svg>

                <div className="relative z-10 text-center">
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.34 }}
                    className="font-hand text-3xl sm:text-4xl text-ink mb-2"
                    style={{ textShadow: '0 2px 12px rgba(14,10,28,0.92)' }}
                  >
                    always glad to have
                  </motion.p>
                  <div className="relative inline-flex items-center justify-center">
                    <motion.h2
                      initial={{ scale: 0.82, opacity: 0 }}
                      animate={{ scale: 1.04, opacity: 1 }}
                      transition={{ delay: 0.25, duration: 0.72, ease: EASE_OUT_EXPO }}
                      className="font-serif text-6xl sm:text-8xl font-semibold text-ink px-8 py-4"
                      style={{ textShadow: ECHO_SHADOW('#7EB8A6') }}
                    >
                      YOU
                    </motion.h2>
                    <motion.svg
                      viewBox="0 0 180 180"
                      aria-hidden="true"
                      initial={{ x: -120, y: 24, scale: 0.72, opacity: 0, rotate: -10 }}
                      animate={{ x: 0, y: 2, scale: 1.06, opacity: 1, rotate: 0 }}
                      transition={{ delay: 0.14, duration: 1.1, ease: EASE_OUT_EXPO }}
                      className="pointer-events-none absolute w-40 h-40 sm:w-56 sm:h-56 will-change-transform"
                    >
                      <circle
                        cx="84"
                        cy="78"
                        r="52"
                        fill="rgba(255,243,227,0.1)"
                        stroke="#F09BB0"
                        strokeWidth="11"
                      />
                      <line
                        x1="48"
                        y1="118"
                        x2="18"
                        y2="162"
                        stroke="#F09BB0"
                        strokeWidth="14"
                        strokeLinecap="round"
                      />
                      <motion.path
                        d="M52 58 A36 36 0 0 1 82 40"
                        fill="none"
                        stroke="#FFF3E3"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 0.65, duration: 0.55 }}
                      />
                    </motion.svg>
                  </div>
                </div>
              </motion.section>
            )}

            {/* 6: Interactive 3D flip keepsake memory cards */}
            {scene === 6 && (
              <motion.section
                key="s6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: -72 }}
                transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
                className="relative w-full max-w-4xl flex flex-col items-center justify-center"
              >
                <p
                  className="text-[11px] uppercase tracking-[0.24em] text-champagne font-medium mb-1.5"
                  style={{ textShadow: '0 2px 10px rgba(14,10,28,0.92)' }}
                >
                  2026 Highlights
                </p>
                <p
                  className="font-hand text-lg text-[#FFF3E3]/90 mb-4"
                  style={{ textShadow: '0 2px 8px rgba(14,10,28,0.92)' }}
                >
                  {giftData.memories.subtitle}
                </p>
                <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5 px-2">
                  {giftData.memories.items.slice(0, 3).map((mem, i) => {
                    const flipped = flippedIds.includes(mem.id);
                    return (
                      <motion.button
                        key={mem.id}
                        type="button"
                        onClick={() => toggleFlipCard(mem.id)}
                        aria-pressed={flipped}
                        aria-label={`${mem.title}. ${flipped ? 'Tap to show front' : 'Tap to flip and read note'}`}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...SPRING_TIGHT, delay: i * 0.1 }}
                        className="relative h-[116px] sm:h-[220px] w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne rounded-[4px]"
                        style={{ perspective: '900px' }}
                      >
                        <motion.div
                          animate={{ rotateY: flipped ? 180 : 0 }}
                          transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                          className="relative w-full h-full will-change-transform"
                          style={{ transformStyle: 'preserve-3d' }}
                        >
                          {/* Front: quiet season stamp + handwritten title */}
                          <div
                            className="absolute inset-0 bg-[#F6EFE2] text-[#1A1526] rounded-[4px] border border-[#FFF3E3]/40 shadow-[0_14px_30px_-14px_rgba(4,2,10,0.85)] p-4 sm:p-5 flex flex-col justify-between"
                            style={{ backfaceVisibility: 'hidden' }}
                          >
                            <span className="text-[10px] uppercase tracking-[0.2em] text-[#B33834] font-medium">
                              {mem.season}
                            </span>
                            <h3 className="font-hand text-xl sm:text-2xl leading-tight text-[#1A1526]">
                              {mem.title}
                            </h3>
                            <span className="text-[10px] uppercase tracking-[0.16em] text-[#564A5E]">
                              Tap to flip
                            </span>
                          </div>
                          {/* Back: heartfelt hidden note */}
                          <div
                            className="absolute inset-0 bg-[#1B162B] text-[#FFF3E3] rounded-[4px] border border-[#F5BA72]/45 shadow-[0_14px_30px_-14px_rgba(4,2,10,0.85)] p-4 sm:p-5 flex flex-col justify-between"
                            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                          >
                            <span className="text-[10px] uppercase tracking-[0.2em] text-[#F5BA72] font-medium">
                              0{i + 1} · Note
                            </span>
                            <p className="text-xs sm:text-sm leading-relaxed text-[#FFF3E3]/92">
                              {mem.caption}
                            </p>
                            <span className="text-[10px] uppercase tracking-[0.16em] text-[#D5BFC8]">
                              Tap to flip back
                            </span>
                          </div>
                        </motion.div>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {/* 7: Wish 01 — Baseline mask curtain rise */}
            {scene === 7 && (
              <motion.section
                key="s7"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                className="text-center max-w-lg px-4"
              >
                <p className="text-xs uppercase tracking-[0.24em] text-[#F5BA72] font-medium mb-3">
                  Wish 01
                </p>
                <div className="overflow-hidden mb-5 py-3">
                  <motion.h2
                    initial={{ y: '108%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.56, ease: EASE_OUT_EXPO }}
                    className="font-serif text-6xl sm:text-9xl font-semibold tracking-tight text-ink leading-none will-change-transform"
                    style={{ textShadow: ECHO_SHADOW('#F5BA72') }}
                  >
                    SOFT
                  </motion.h2>
                </div>
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, duration: 0.42, ease: EASE_OUT_EXPO }}
                  className="text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/78 border border-[#F5BA72]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[0].message}
                </motion.p>
              </motion.section>
            )}

            {/* 8: Wish 02 — Diagonal whip-snap + SVG slash accent */}
            {scene === 8 && (
              <motion.section
                key="s8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: 80 }}
                transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                className="text-center max-w-lg px-4"
              >
                <p className="text-xs uppercase tracking-[0.24em] text-[#F09BB0] font-medium mb-3">
                  Wish 02
                </p>
                <div className="relative inline-block mb-5">
                  <motion.h2
                    initial={{ x: -110, skewX: -20, opacity: 0 }}
                    animate={{ x: 0, skewX: 0, opacity: 1 }}
                    transition={{ duration: 0.46, ease: EASE_SNAP }}
                    className="font-serif text-6xl sm:text-9xl font-semibold tracking-tight text-ink leading-none will-change-transform"
                    style={{ textShadow: ECHO_SHADOW('#F09BB0') }}
                  >
                    BRAVE
                  </motion.h2>
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.3, duration: 0.44, ease: EASE_OUT_EXPO }}
                    style={{ transformOrigin: 'left' }}
                    className="h-1 bg-[#F09BB0] mt-1 rounded-full"
                  />
                </div>
                <motion.p
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.26, duration: 0.42, ease: EASE_OUT_EXPO }}
                  className="text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/78 border border-[#F09BB0]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[1].message}
                </motion.p>
              </motion.section>
            )}

            {/* 9: Wish 03 — Harmonic elastic letter bounce wave */}
            {scene === 9 && (
              <motion.section
                key="s9"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.16 }}
                transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                className="text-center max-w-lg px-4"
              >
                <p className="text-xs uppercase tracking-[0.24em] text-[#7EB8A6] font-medium mb-3">
                  Wish 03
                </p>
                <h2 className="flex items-center justify-center gap-1.5 sm:gap-2.5 mb-5">
                  {['J', 'O', 'Y'].map((ch, i) => (
                    <motion.span
                      key={ch}
                      initial={{ y: -52, opacity: 0, scale: 0.55 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      transition={{ ...SPRING_ELASTIC, delay: i * 0.11 }}
                      className="font-serif text-7xl sm:text-9xl font-semibold text-ink inline-block leading-none will-change-transform"
                      style={{ textShadow: ECHO_SHADOW('#7EB8A6') }}
                    >
                      {ch}
                    </motion.span>
                  ))}
                </h2>
                <motion.p
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.34, duration: 0.4, ease: EASE_OUT_EXPO }}
                  className="text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/78 border border-[#7EB8A6]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[2].message}
                </motion.p>
              </motion.section>
            )}

            {/* 10: Wish 04 — Calm concentric ring bloom */}
            {scene === 10 && (
              <motion.section
                key="s10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
                className="relative text-center max-w-lg px-4"
              >
                {[0, 1].map((r) => (
                  <motion.div
                    key={r}
                    aria-hidden="true"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1.45 + r * 0.3, opacity: 0.24 }}
                    transition={{ delay: r * 0.24, duration: 1.4, ease: EASE_OUT_EXPO }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-[#C9A4E8] will-change-transform"
                  />
                ))}
                <p className="relative z-10 text-xs uppercase tracking-[0.24em] text-[#C9A4E8] font-medium mb-3">
                  Wish 04
                </p>
                <motion.h2
                  initial={{ opacity: 0, scale: 0.9, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.72, ease: EASE_OUT_EXPO }}
                  className="relative z-10 font-serif text-6xl sm:text-9xl font-semibold tracking-tight text-ink leading-none mb-5"
                  style={{ textShadow: ECHO_SHADOW('#C9A4E8') }}
                >
                  PEACE
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5, ease: EASE_OUT_EXPO }}
                  className="relative z-10 text-base sm:text-lg text-ink leading-relaxed max-w-md mx-auto bg-[#141022]/78 border border-[#C9A4E8]/40 rounded-xl px-5 py-4"
                >
                  {giftData.wishes.items[3].message}
                </motion.p>
              </motion.section>
            )}

            {/* 11: Folded washi letter sheet sliding up with paragraph-by-paragraph pace */}
            {scene === 11 && (
              <motion.section
                key="s11"
                initial={{ opacity: 0, y: 64 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -24 }}
                transition={{ duration: 0.62, ease: EASE_OUT_EXPO }}
                className="w-full max-w-lg bg-[#F6EFE2] text-[#1A1526] border border-[#FFF3E3]/50 rounded-[4px] p-6 sm:p-10 shadow-[0_24px_56px_-18px_rgba(4,2,10,0.88)] will-change-transform"
              >
                <div className="flex items-baseline justify-between border-b border-[#1A1526]/16 pb-3 mb-5">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#B33834] font-medium">
                    Letter · {letterStep + 1} / {giftData.letter.paragraphs.length}
                  </span>
                  <span className="text-[11px] text-[#564A5E]">
                    {giftData.letter.date}
                  </span>
                </div>

                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1A1526] leading-tight mb-4 text-balance">
                  {giftData.letter.title}
                </h2>

                <div className="min-h-[120px] sm:min-h-[136px] flex items-center">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={letterStep}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
                      className="text-[15px] sm:text-base text-[#2E2538] leading-[1.75]"
                    >
                      {giftData.letter.paragraphs[letterStep]}
                    </motion.p>
                  </AnimatePresence>
                </div>

                <div className="mt-5 pt-4 border-t border-dashed border-[#1A1526]/18 flex items-center justify-between gap-3">
                  {letterStep < giftData.letter.paragraphs.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setLetterStep((s) => Math.min(giftData.letter.paragraphs.length - 1, s + 1));
                      }}
                      className="min-h-[44px] px-4 rounded-[3px] border border-[#1A1526]/30 text-[11px] uppercase tracking-[0.16em] text-[#1A1526] hover:bg-[#1A1526] hover:text-[#F6EFE2] focus-visible:outline-2 focus-visible:outline-[#B33834] transition-colors cursor-pointer"
                    >
                      Read next paragraph
                    </button>
                  ) : (
                    <p className="font-hand text-2xl text-[#B33834]">
                      {giftData.letter.closing}
                    </p>
                  )}
                  <span className="text-[10px] uppercase tracking-[0.16em] text-[#564A5E]">
                    {giftData.letter.signature}
                  </span>
                </div>
              </motion.section>
            )}

            {/* 12: Finale keepsake receipt / ticket with minimal MLBB gift line */}
            {scene === 12 && (
              <motion.section
                key="s12"
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                className="relative w-full max-w-[400px] text-center"
              >
                <motion.div
                  animate={{ scale: giftRevealed ? 1.02 : 1 }}
                  transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                  className="relative bg-[#F6EFE2] text-[#1A1526] rounded-[4px] border border-[#FFF3E3]/50 shadow-[0_26px_60px_-18px_rgba(4,2,10,0.92)] p-6 sm:p-8"
                >
                  <div className="relative bg-[#171326] text-[#FFF3E3] rounded-[3px] px-6 py-10 sm:py-12 flex flex-col items-center justify-center min-h-[240px]">
                    {giftRevealed && (
                      <svg
                        viewBox="0 0 320 220"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)]"
                      >
                        <motion.rect
                          x="2"
                          y="2"
                          width="316"
                          height="216"
                          rx="2"
                          fill="none"
                          stroke="#F5BA72"
                          strokeWidth="2.5"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
                        />
                      </svg>
                    )}

                    {!giftRevealed ? (
                      <>
                        <p className="text-[10px] uppercase tracking-[0.22em] text-champagne mb-2">
                          2027 Keepsake
                        </p>
                        <h2 className="font-serif text-3xl sm:text-4xl font-medium mb-6">
                          {giftData.voucher.passTitle}
                        </h2>
                        <button
                          type="button"
                          onClick={handleRevealGift}
                          className="min-h-[46px] px-8 py-3 rounded-[3px] bg-champagne text-[#141022] text-xs uppercase tracking-[0.18em] font-semibold hover:bg-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne transition-colors cursor-pointer"
                        >
                          {giftData.voucher.ctaUnseal}
                        </button>
                      </>
                    ) : (
                      <motion.h2
                        initial={{ opacity: 0, scale: 0.78 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={SPRING_TIGHT}
                        className="relative z-10 font-serif text-3xl sm:text-4xl font-semibold text-ink leading-snug text-balance"
                        style={{ textShadow: ECHO_SHADOW('#F09BB0') }}
                      >
                        {giftData.voucher.giftHeadline}
                      </motion.h2>
                    )}
                  </div>

                  {/* Receipt footer row with hanko mark & replay trigger */}
                  <div className="mt-5 pt-4 border-t border-dashed border-[#1A1526]/22 flex items-center justify-between">
                    <span
                      aria-hidden="true"
                      className="w-8 h-8 rounded-[2px] border border-[#B33834] flex items-center justify-center font-serif text-xs font-semibold text-[#B33834] -rotate-3"
                    >
                      27
                    </span>
                    <span className="font-hand text-xl text-[#2B2038]">
                      {giftRevealed ? 'Happy 2027' : 'Tap to open'}
                    </span>
                    <button
                      type="button"
                      onClick={replay}
                      className="min-h-[44px] px-2 text-[10px] uppercase tracking-[0.16em] text-[#564A5E] hover:text-[#B33834] focus-visible:outline-2 focus-visible:outline-[#B33834] rounded cursor-pointer"
                    >
                      Replay
                    </button>
                  </div>
                </motion.div>
              </motion.section>
            )}
          </AnimatePresence>
        </motion.main>

        {/* Bottom edit timeline with GPU scaleX progress fill */}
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
                        key={`${scene}-${speedIdx}-${activePlay ? 'p' : 's'}`}
                        initial={{ scaleX: activePlay ? 0 : 1 }}
                        animate={{ scaleX: 1 }}
                        transition={
                          activePlay
                            ? { duration: sceneMs / 1000, ease: 'linear' }
                            : { duration: 0.2 }
                        }
                        style={{ transformOrigin: 'left' }}
                        className="absolute inset-0 bg-champagne will-change-transform"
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
