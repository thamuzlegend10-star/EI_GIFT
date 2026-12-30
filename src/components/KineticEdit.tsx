import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  type PanInfo,
  useReducedMotion,
} from 'framer-motion';
import confetti from 'canvas-confetti';
import { giftData } from '../data/giftData';
import { sound } from '../audio/sound';
import { SoundToggle } from './SoundToggle';

interface KineticEditProps {
  isPreviewing: boolean;
  isPaused?: boolean;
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
  4200, // 2: Word-by-word karaoke sweep
  3800, // 3: Refined blinking eyes + curved arc text
  7500, // 4: Interactive 3D flip memory cards
  4600, // 5: Wish 01: baseline mask curtain rise ("SLEEP")
  4600, // 6: Wish 02: diagonal whip-snap + slash line ("LUCK")
  4600, // 7: Wish 03: harmonic per-letter bounce wave ("FUN")
  4600, // 8: Wish 04: calm concentric ring bloom ("CHILL")
  24000, // 9: Folded letter sheet (3 paragraphs revealed slowly one by one)
  0,    // 10: Finale receipt-style gift reveal
];

const TOTAL_SCENES = SCENE_DURATIONS.length;

const SCENE_LABELS = [
  'Intro',
  'Year',
  'Line',
  'Eyes',
  'Notes',
  'Sleep',
  'Luck',
  'Fun',
  'Chill',
  'Letter',
  'Gift',
];

const ECHO_SHADOW = (color: string) =>
  `2px 2px 0 ${color}, 5px 5px 0 rgba(20, 16, 34, 0.72)`;

type HintVariant = 'notes' | 'sleep' | 'luck' | 'fun' | 'chill';

function ContinueHint({
  variant,
  label,
  onClick,
}: {
  variant: HintVariant;
  label: string;
  onClick: () => void;
}) {
  if (variant === 'notes') {
    // 3D card-flip tab entrance + gentle swipe-left tug loop
    return (
      <div className="mt-4" style={{ perspective: '600px' }}>
        <motion.button
          type="button"
          onClick={onClick}
          initial={{ opacity: 0, rotateX: -72, y: 12 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          transition={{ delay: 0.48, duration: 0.55, ease: EASE_OUT_EXPO }}
          className="group min-h-[44px] px-5 inline-flex items-center gap-3 rounded-[4px] bg-[#141022]/88 border border-[#F5BA72]/60 text-[11px] uppercase tracking-[0.18em] text-[#F5BA72] hover:bg-[#F5BA72] hover:text-[#141022] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne transition-colors cursor-pointer will-change-transform"
        >
          <span>{label}</span>
          <motion.span
            aria-hidden="true"
            animate={{ x: [0, -5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center gap-1"
          >
            <span className="w-1.5 h-2.5 rounded-[1px] border border-current opacity-60" />
            <span className="w-1.5 h-2.5 rounded-[1px] bg-current" />
          </motion.span>
        </motion.button>
      </div>
    );
  }

  if (variant === 'sleep') {
    // Dreamy curtain clip reveal + slow breathing opacity pulse
    return (
      <motion.div
        initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
        animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
        transition={{ delay: 0.55, duration: 0.72, ease: EASE_OUT_EXPO }}
        className="mt-6 flex justify-center"
      >
        <motion.button
          type="button"
          onClick={onClick}
          animate={{ opacity: [0.76, 1, 0.76], y: [0, -2, 0] }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
          className="min-h-[44px] px-5 inline-flex items-center gap-2.5 rounded-full bg-[#141022]/86 border border-[#F5BA72]/55 text-[11px] uppercase tracking-[0.18em] text-[#F5BA72] hover:bg-[#F5BA72] hover:text-[#141022] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5BA72] transition-colors cursor-pointer will-change-transform"
        >
          <span aria-hidden="true" className="w-2 h-2 rounded-full border-l-2 border-b-2 border-current -rotate-12 inline-block" />
          <span>{label}</span>
        </motion.button>
      </motion.div>
    );
  }

  if (variant === 'luck') {
    // Diagonal whip-snap + vermilion slash line draw
    return (
      <motion.div
        initial={{ opacity: 0, x: -34, skewX: -16 }}
        animate={{ opacity: 1, x: 0, skewX: 0 }}
        transition={{ delay: 0.5, duration: 0.45, ease: EASE_SNAP }}
        className="mt-6 flex justify-center"
      >
        <button
          type="button"
          onClick={onClick}
          className="relative min-h-[44px] px-5 inline-flex items-center gap-2.5 rounded-[3px] bg-[#141022]/88 border border-[#F09BB0]/55 text-[11px] uppercase tracking-[0.18em] text-[#F09BB0] hover:bg-[#B33834] hover:border-[#B33834] hover:text-[#FFF3E3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F09BB0] transition-colors cursor-pointer overflow-hidden"
        >
          <span>{label}</span>
          <motion.span
            aria-hidden="true"
            animate={{ x: [0, 5, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: EASE_SNAP }}
            className="inline-block w-3 h-[2px] bg-current rounded-full"
          />
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.72, duration: 0.45, ease: EASE_OUT_EXPO }}
            style={{ transformOrigin: 'left' }}
            className="absolute bottom-0 inset-x-0 h-[2px] bg-[#B33834]"
          />
        </button>
      </motion.div>
    );
  }

  if (variant === 'fun') {
    // Playful elastic drop + hopping wave trio of dots
    return (
      <motion.div
        initial={{ opacity: 0, y: -16, scale: 0.78 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ ...SPRING_ELASTIC, delay: 0.48 }}
        className="mt-6 flex justify-center"
      >
        <button
          type="button"
          onClick={onClick}
          className="min-h-[44px] px-5 inline-flex items-center gap-2.5 rounded-full bg-[#141022]/86 border border-[#7EB8A6]/65 text-[11px] uppercase tracking-[0.18em] text-[#7EB8A6] hover:bg-[#7EB8A6] hover:text-[#141022] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7EB8A6] transition-colors cursor-pointer will-change-transform"
        >
          <span>{label}</span>
          <span aria-hidden="true" className="inline-flex items-center gap-1">
            {[0, 1, 2].map((d) => (
              <motion.span
                key={d}
                animate={{ y: [0, -4, 0] }}
                transition={{
                  duration: 0.95,
                  repeat: Infinity,
                  delay: d * 0.14,
                  ease: 'easeInOut',
                }}
                className="w-1.5 h-1.5 rounded-full bg-current"
              />
            ))}
          </span>
        </button>
      </motion.div>
    );
  }

  // chill: gentle calm fade + expanding concentric lavender ripple ring
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.52, duration: 0.7, ease: EASE_OUT_EXPO }}
      className="mt-6 relative inline-flex items-center justify-center"
    >
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.95, 1.24], opacity: [0.48, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: EASE_OUT_EXPO }}
        className="pointer-events-none absolute inset-0 rounded-full border border-[#C9A4E8] will-change-transform"
      />
      <button
        type="button"
        onClick={onClick}
        className="relative z-10 min-h-[44px] px-5 inline-flex items-center gap-2 rounded-full bg-[#141022]/88 border border-[#C9A4E8]/65 text-[11px] uppercase tracking-[0.18em] text-[#C9A4E8] hover:bg-[#C9A4E8] hover:text-[#141022] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A4E8] transition-colors cursor-pointer"
      >
        <span>{label}</span>
      </button>
    </motion.div>
  );
}

export function KineticEdit({
  isPreviewing,
  isPaused = false,
  onRewrap,
  onBackToSeal,
}: KineticEditProps) {
  const prefersReduced = useReducedMotion();
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(!prefersReduced);
  const [lyricIdx, setLyricIdx] = useState(0);
  const [letterStep, setLetterStep] = useState(0);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [giftRevealed, setGiftRevealed] = useState(false);
  const prevSceneRef = useRef<number | null>(null);

  const isFinale = scene >= TOTAL_SCENES - 1;
  const activePlay = playing && !prefersReduced && !isFinale && !isPaused;
  const sceneMs = SCENE_DURATIONS[scene];

  const go = useCallback((delta: number) => {
    setLyricIdx(0);
    setLetterStep(0);
    setScene((prev) => {
      const next = Math.max(0, Math.min(TOTAL_SCENES - 1, prev + delta));
      if (next >= TOTAL_SCENES - 1) setPlaying(false);
      return next;
    });
  }, []);

  const replay = () => {
    sound.unlock();
    sound.playClick();
    setGiftRevealed(false);
    setLyricIdx(0);
    setLetterStep(0);
    setFlippedIds([]);
    setScene(0);
    setPlaying(!prefersReduced);
  };

  const toggleFlipCard = (id: string) => {
    // Pause auto-advance when user flips a memory card to read it
    const opening = !flippedIds.includes(id);
    sound.unlock();
    sound.playCardFlip(opening);
    setPlaying(false);
    setFlippedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Play transition cue on every beat change and duck melody gently while reading
  useEffect(() => {
    sound.setReading(scene === 4 || scene === 9);
    if (prevSceneRef.current === null) {
      prevSceneRef.current = scene;
      return;
    }
    if (prevSceneRef.current !== scene) {
      prevSceneRef.current = scene;
      sound.playSceneTransition(scene);
    }
  }, [scene]);

  useEffect(() => () => sound.setReading(false), []);

  // Master timeline progression (state updated only inside timer callbacks)
  useEffect(() => {
    if (!activePlay || !sceneMs) return;
    const id = window.setTimeout(() => {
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

  // Sub-beat stepper for Beat 1 (Odometer), Beat 2 (Karaoke Sweep), and Beat 9 (Letter)
  useEffect(() => {
    if (prefersReduced || isPaused) return;
    if (scene === 1) {
      const t = window.setTimeout(() => sound.playOdometerFlip(), 550);
      return () => window.clearTimeout(t);
    }
    if (scene === 2) {
      const timers = [1, 2, 3, 4].map((step) =>
        window.setTimeout(() => setLyricIdx(step), step * 620)
      );
      return () => timers.forEach((id) => window.clearTimeout(id));
    }
    if (scene === 9 && activePlay) {
      const t1 = window.setTimeout(() => setLetterStep(1), 8000);
      const t2 = window.setTimeout(() => setLetterStep(2), 16000);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [scene, prefersReduced, isPaused, activePlay]);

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
    sound.unlock();
    sound.playGiftReveal();
    setGiftRevealed(true);
    confetti({
      particleCount: 68,
      spread: 76,
      origin: { y: 0.62 },
      colors: ['#F5BA72', '#F09BB0', '#7EB8A6', '#FFF3E3'],
    });
  };

  const lyricWords = ['Best', 'part', 'of', 'my', 'December.'];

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
            <SoundToggle />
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
                  {['Here', 'is', 'to', '2027,'].map((word, i) => (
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
                  from December into 2027
                </motion.p>
              </motion.section>
            )}

            {/* 2: Word-by-word karaoke beat emphasis sweep */}
            {scene === 2 && (
              <motion.section
                key="s2"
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

            {/* 3: Symmetrical blinking geometric eyes + curved arc text (ref.mp4 homage) */}
            {scene === 3 && (
              <motion.section
                key="s3"
                initial={{ opacity: 0, x: 56 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 1.08 }}
                transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
                className="relative w-full max-w-xl flex flex-col items-center justify-center"
              >
                <div className="flex items-center justify-center gap-4 sm:gap-7 mb-4">
                  {[0, 1, 2].map((i) => (
                    <motion.div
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
                    key={i}
                    className="shrink-0 will-change-transform"
                  >
                    <svg
                      viewBox="0 0 110 70"
                      className={i === 1 ? 'w-28 h-20 sm:w-36 sm:h-24' : 'w-20 h-14 sm:w-28 sm:h-20'}
                      aria-hidden="true"
                    >
                      <path
                        d="M6,35 Q55,-14 104,35 Q55,84 6,35 Z"
                        fill="#F6EFE2"
                        stroke="#B33834"
                        strokeWidth="3.5"
                      />
                      <circle
                        cx="55"
                        cy="35"
                        r={i === 1 ? '18' : '15'}
                        fill={i === 1 ? '#B33834' : '#7EB8A6'}
                      />
                      <circle cx="55" cy="35" r="7" fill="#1A1526" />
                      <circle cx="61" cy="29" r="3.5" fill="#F6EFE2" />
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
                      glad we finally got close
                    </textPath>
                  </motion.text>
                </svg>
              </motion.section>
            )}

            {/* 4: Interactive 3D flip keepsake memory cards */}
            {scene === 4 && (
              <motion.section
                key="s4"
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
                  December Highlights
                </p>
                <p
                  className="font-hand text-base sm:text-lg text-[#FFF3E3]/90 mb-3 sm:mb-4"
                  style={{ textShadow: '0 2px 8px rgba(14,10,28,0.92)' }}
                >
                  {giftData.memories.subtitle}
                </p>
                <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-5 px-2">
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
                        className="relative h-[104px] sm:h-[220px] w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne rounded-[4px]"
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
                <ContinueHint
                  variant="notes"
                  label="Swipe left or tap to continue"
                  onClick={() => {
                    sound.unlock();
                    go(1);
                  }}
                />
              </motion.section>
            )}

            {/* 5: Wish 01: Baseline mask curtain rise */}
            {scene === 5 && (
              <motion.section
                key="s5"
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
                    className="font-serif text-5xl sm:text-8xl font-semibold tracking-tight text-ink leading-none will-change-transform"
                    style={{ textShadow: ECHO_SHADOW('#F5BA72') }}
                  >
                    SLEEP
                  </motion.h2>
                </div>
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, duration: 0.42, ease: EASE_OUT_EXPO }}
                  className="text-[15px] sm:text-base text-[#1A1526] leading-relaxed max-w-md mx-auto bg-[#F6EFE2] border-t-4 border-[#F5BA72] rounded-[4px] shadow-[0_14px_30px_-14px_rgba(4,2,10,0.85)] px-6 py-4"
                >
                  {giftData.wishes.items[0].message}
                </motion.p>
                <ContinueHint
                  variant="sleep"
                  label="Next wish · Luck"
                  onClick={() => {
                    sound.unlock();
                    go(1);
                  }}
                />
              </motion.section>
            )}

            {/* 6: Wish 02: Diagonal whip-snap + vermilion slash accent */}
            {scene === 6 && (
              <motion.section
                key="s6"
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
                    className="font-serif text-5xl sm:text-8xl font-semibold tracking-tight text-ink leading-none will-change-transform"
                    style={{ textShadow: ECHO_SHADOW('#B33834') }}
                  >
                    LUCK
                  </motion.h2>
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.3, duration: 0.44, ease: EASE_OUT_EXPO }}
                    style={{ transformOrigin: 'left' }}
                    className="h-1 bg-[#B33834] mt-1 rounded-full"
                  />
                </div>
                <motion.p
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.26, duration: 0.42, ease: EASE_OUT_EXPO }}
                  className="text-[15px] sm:text-base text-[#1A1526] leading-relaxed max-w-md mx-auto bg-[#F6EFE2] border-t-4 border-[#B33834] rounded-[4px] shadow-[0_14px_30px_-14px_rgba(4,2,10,0.85)] px-6 py-4"
                >
                  {giftData.wishes.items[1].message}
                </motion.p>
                <ContinueHint
                  variant="luck"
                  label="Next wish · Fun"
                  onClick={() => {
                    sound.unlock();
                    go(1);
                  }}
                />
              </motion.section>
            )}

            {/* 7: Wish 03: Harmonic elastic letter bounce wave */}
            {scene === 7 && (
              <motion.section
                key="s7"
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
                  {['F', 'U', 'N'].map((ch, i) => (
                    <motion.span
                      key={ch}
                      initial={{ y: -52, opacity: 0, scale: 0.55 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      transition={{ ...SPRING_ELASTIC, delay: i * 0.11 }}
                      className="font-serif text-6xl sm:text-8xl font-semibold text-ink inline-block leading-none will-change-transform"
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
                  className="text-[15px] sm:text-base text-[#1A1526] leading-relaxed max-w-md mx-auto bg-[#F6EFE2] border-t-4 border-[#7EB8A6] rounded-[4px] shadow-[0_14px_30px_-14px_rgba(4,2,10,0.85)] px-6 py-4"
                >
                  {giftData.wishes.items[2].message}
                </motion.p>
                <ContinueHint
                  variant="fun"
                  label="Next wish · Chill"
                  onClick={() => {
                    sound.unlock();
                    go(1);
                  }}
                />
              </motion.section>
            )}

            {/* 8: Wish 04: Calm concentric ring bloom */}
            {scene === 8 && (
              <motion.section
                key="s8"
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
                  className="relative z-10 font-serif text-5xl sm:text-8xl font-semibold tracking-tight text-ink leading-none mb-5"
                  style={{ textShadow: ECHO_SHADOW('#C9A4E8') }}
                >
                  CHILL
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5, ease: EASE_OUT_EXPO }}
                  className="relative z-10 text-[15px] sm:text-base text-[#1A1526] leading-relaxed max-w-md mx-auto bg-[#F6EFE2] border-t-4 border-[#C9A4E8] rounded-[4px] shadow-[0_14px_30px_-14px_rgba(4,2,10,0.85)] px-6 py-4"
                >
                  {giftData.wishes.items[3].message}
                </motion.p>
                <ContinueHint
                  variant="chill"
                  label="Read the letter"
                  onClick={() => {
                    sound.unlock();
                    go(1);
                  }}
                />
              </motion.section>
            )}

            {/* 9: Folded washi letter sheet sliding up with paragraph-by-paragraph pace */}
            {scene === 9 && (
              <motion.section
                key="s9"
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.95, ease: EASE_OUT_EXPO }}
                className="w-full max-w-lg flex flex-col items-center gap-4 will-change-transform"
              >
                <div className="w-full bg-[#F6EFE2] text-[#1A1526] border border-[#FFF3E3]/50 rounded-[4px] p-6 sm:p-10 shadow-[0_24px_56px_-18px_rgba(4,2,10,0.88)]">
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
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.68, ease: EASE_OUT_EXPO }}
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
                          sound.unlock();
                          sound.playPageTurn();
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
                </div>

                <button
                  type="button"
                  onClick={() => go(1)}
                  className={`min-h-[44px] px-5 rounded-full bg-[#141022]/84 border text-[11px] uppercase tracking-[0.18em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-champagne ${
                    !activePlay || letterStep >= giftData.letter.paragraphs.length - 1
                      ? 'border-champagne/75 text-champagne hover:bg-champagne hover:text-[#141022]'
                      : 'border-[#FFF3E3]/24 text-[#FFF3E3]/82 hover:border-champagne/75 hover:text-champagne'
                  }`}
                >
                  Swipe left or tap to continue
                </button>
              </motion.section>
            )}

            {/* 10: Finale keepsake receipt / ticket with minimal MLBB gift line */}
            {scene === 10 && (
              <motion.section
                key="s10"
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
      </motion.div>
    </MotionConfig>
  );
}
