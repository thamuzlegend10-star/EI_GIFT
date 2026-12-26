import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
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

// Scene durations (ms) tuned for snappy CapCut-style kinetic typography pacing
const SCENE_DURATIONS = [
  2400, // 0: staggered opener ("Happy New Year")
  2300, // 1: split color-block beat ("2027")
  2700, // 2: starburst depth ("heavy school days lighter")
  2900, // 3: ribbon waves + magnifying glass ("looking for -> you")
  4200, // 4: 3-panel tilted typographic collage ("2026 notes")
  2400, // 5: sticker beat cut ("Soft Mornings")
  2400, // 6: sticker beat cut ("Brave Leaps")
  2400, // 7: sticker beat cut ("Unfiltered Joy")
  2400, // 8: sticker beat cut ("Steady Peace")
  3800, // 9: letter closing centerpiece
  0,    // 10: finale gift reveal (pauses here for user tap)
];

const TOTAL_SCENES = SCENE_DURATIONS.length;

const SCENE_LABELS = [
  'Intro',
  '2027',
  'Note',
  'Focus',
  'Memories',
  'Wish 01',
  'Wish 02',
  'Wish 03',
  'Wish 04',
  'Letter',
  'Gift',
];

const WISH_COLORS = ['#F5BA72', '#F09BB0', '#7EB8A6', '#C9A4E8'];
const WISH_SHORT = ['SOFT', 'BRAVE', 'JOY', 'PEACE'];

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

  const go = useCallback((delta: number) => {
    setScene((prev) => Math.max(0, Math.min(TOTAL_SCENES - 1, prev + delta)));
  }, []);

  const replay = () => {
    setGiftRevealed(false);
    setScene(0);
    setPlaying(!prefersReduced);
  };

  // Auto-advance scenes like a CapCut lyric edit while playing
  useEffect(() => {
    if (!playing || prefersReduced) return;
    const ms = SCENE_DURATIONS[scene];
    if (!ms || scene >= TOTAL_SCENES - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setScene((prev) => Math.min(TOTAL_SCENES - 1, prev + 1));
    }, ms);
    return () => window.clearTimeout(id);
  }, [scene, playing, prefersReduced]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const handleRevealGift = () => {
    if (giftRevealed) return;
    setGiftRevealed(true);
    confetti({
      particleCount: 65,
      spread: 75,
      origin: { y: 0.62 },
      colors: ['#F5BA72', '#F09BB0', '#7EB8A6', '#FFF3E3'],
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="h-dvh w-full overflow-hidden flex flex-col justify-between select-none relative"
    >
      {/* Top minimal chrome */}
      <header className="relative z-30 px-4 sm:px-7 h-14 flex items-center justify-between bg-[#141022]/72 border-b border-[#FFF3E3]/14 shrink-0">
        <div className="flex items-center gap-3">
          <span className="font-serif text-lg font-medium text-ink">2027</span>
          <span className="text-[11px] uppercase tracking-[0.2em] text-champagne">
            {SCENE_LABELS[scene]}
          </span>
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

      {/* Main kinetic motion-graphics stage */}
      <main className="relative flex-1 w-full overflow-hidden flex items-center justify-center px-5">
        <AnimatePresence mode="wait">
          {/* Scene 0: Staggered bouncing word opener */}
          {scene === 0 && (
            <motion.section
              key="s0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.3 }}
              className="text-center max-w-2xl"
            >
              <div className="flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-5 gap-y-2 mb-5">
                {['Happy', 'New', 'Year,'].map((word, i) => (
                  <motion.span
                    key={word}
                    initial={{ opacity: 0, y: i % 2 === 0 ? 34 : -28, scale: 0.78 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      delay: i * 0.16,
                      duration: 0.42,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="font-serif text-5xl sm:text-7xl font-semibold text-ink"
                    style={{ textShadow: STICKER_SHADOW('#F09BB0') }}
                  >
                    {word}
                  </motion.span>
                ))}
              </div>
              <motion.p
                initial={{ opacity: 0, y: 18, rotate: -2 }}
                animate={{ opacity: 1, y: 0, rotate: -1 }}
                transition={{ delay: 0.56, duration: 0.4 }}
                className="font-hand text-3xl sm:text-5xl text-champagne"
                style={{ textShadow: '0 2px 14px rgba(14,10,28,0.88)' }}
              >
                {giftData.recipientName}
              </motion.p>
            </motion.section>
          )}

          {/* Scene 1: Split colored letter tiles beat cut */}
          {scene === 1 && (
            <motion.section
              key="s1"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.28 }}
              className="text-center"
            >
              <div className="flex items-center justify-center gap-2 sm:gap-3 mb-6">
                {[
                  { ch: '2', bg: '#F09BB0', dx: -40 },
                  { ch: '0', bg: '#F5BA72', dx: -16 },
                  { ch: '2', bg: '#7EB8A6', dx: 16 },
                  { ch: '7', bg: '#C9A4E8', dx: 40 },
                ].map((tile, i) => (
                  <motion.div
                    key={i}
                    initial={{ x: tile.dx, opacity: 0, scale: 0.7, rotate: i % 2 === 0 ? -8 : 8 }}
                    animate={{ x: 0, opacity: 1, scale: 1, rotate: i % 2 === 0 ? -2 : 2 }}
                    transition={{ delay: i * 0.09, duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                    className="w-16 h-20 sm:w-24 sm:h-28 flex items-center justify-center rounded-lg border-2 border-[#FFF3E3]/80 shadow-[4px_5px_0_rgba(20,16,34,0.8)]"
                    style={{ backgroundColor: tile.bg }}
                  >
                    <span className="font-serif text-4xl sm:text-6xl font-semibold text-[#141022]">
                      {tile.ch}
                    </span>
                  </motion.div>
                ))}
              </div>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42, duration: 0.35 }}
                className="font-serif text-2xl sm:text-4xl text-ink"
                style={{ textShadow: '0 2px 12px rgba(14,10,28,0.9)' }}
              >
                Another page turned.
              </motion.p>
            </motion.section>
          )}

          {/* Scene 2: Radial starburst depth behind layered typo */}
          {scene === 2 && (
            <motion.section
              key="s2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.15 }}
              transition={{ duration: 0.32 }}
              className="relative w-full h-full flex items-center justify-center"
            >
              {/* Starburst lines zooming outward (pure GPU transform) */}
              <motion.svg
                viewBox="0 0 400 400"
                aria-hidden="true"
                initial={{ scale: 0.35, opacity: 0, rotate: -10 }}
                animate={{ scale: 1.65, opacity: 0.42, rotate: 8 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute w-[min(92vw,520px)] h-[min(92vw,520px)]"
              >
                {[0, 40, 82, 130, 178, 222, 268, 316].map((deg) => (
                  <line
                    key={deg}
                    x1="200"
                    y1="200"
                    x2="200"
                    y2="0"
                    stroke="#F09BB0"
                    strokeWidth="5"
                    transform={`rotate(${deg} 200 200)`}
                  />
                ))}
              </motion.svg>

              {/* Soft giant echo word behind */}
              <motion.span
                aria-hidden="true"
                initial={{ scale: 1.35, opacity: 0 }}
                animate={{ scale: 1, opacity: 0.16 }}
                transition={{ duration: 0.6 }}
                className="pointer-events-none absolute font-serif text-[22vw] sm:text-[150px] font-semibold text-[#F09BB0] tracking-tight"
              >
                LIGHT
              </motion.span>

              <div className="relative z-10 text-center max-w-xl px-3">
                <motion.p
                  initial={{ x: -30, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.38 }}
                  className="font-hand text-3xl sm:text-4xl text-champagne mb-2"
                  style={{ textShadow: '0 2px 12px rgba(14,10,28,0.95)' }}
                >
                  You made heavy school days
                </motion.p>
                <motion.h2
                  initial={{ scale: 0.6, opacity: 0, rotate: -3 }}
                  animate={{ scale: 1, opacity: 1, rotate: -1 }}
                  transition={{ delay: 0.25, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="font-serif text-6xl sm:text-8xl font-semibold text-ink tracking-tight"
                  style={{ textShadow: STICKER_SHADOW('#F09BB0') }}
                >
                  lighter.
                </motion.h2>
              </div>
            </motion.section>
          )}

          {/* Scene 3: Sweeping curved ribbon waves + magnifying glass sweep */}
          {scene === 3 && (
            <motion.section
              key="s3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.18 }}
              transition={{ duration: 0.3 }}
              className="relative w-full h-full flex items-center justify-center overflow-hidden"
            >
              {/* Sweeping pastel wave bands (GPU translateX) */}
              <motion.svg
                viewBox="0 0 800 320"
                preserveAspectRatio="none"
                aria-hidden="true"
                initial={{ x: -120, opacity: 0 }}
                animate={{ x: 0, opacity: 0.38 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-x-0 w-[125%] h-64 sm:h-80"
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

              {/* Center word zoomed behind moving magnifying glass */}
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
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: [0.85, 1.15, 1], opacity: 1 }}
                    transition={{ delay: 0.25, duration: 0.7 }}
                    className="font-serif text-6xl sm:text-8xl font-semibold text-ink px-8 py-4"
                    style={{ textShadow: STICKER_SHADOW('#7EB8A6') }}
                  >
                    YOU
                  </motion.h2>

                  {/* Illustrated magnifying glass sweeping over "YOU" */}
                  <motion.svg
                    viewBox="0 0 180 180"
                    aria-hidden="true"
                    initial={{ x: -110, y: 20, scale: 0.75, opacity: 0 }}
                    animate={{ x: 0, y: 4, scale: 1.05, opacity: 1 }}
                    transition={{ delay: 0.15, duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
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
                      opacity="0.7"
                    />
                  </motion.svg>
                </div>
              </div>
            </motion.section>
          )}

          {/* Scene 4: 3-panel tilted typographic collage (matches ref.mp4 polaroid pan) */}
          {scene === 4 && (
            <motion.section
              key="s4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.35 }}
              className="relative w-full max-w-4xl h-[min(68dvh,470px)] flex items-center justify-center"
            >
              {/* Floating echoing sticker words */}
              {[
                { text: '2026', top: '4%', left: '6%', rot: -12, color: '#F09BB0' },
                { text: 'laughs', bottom: '6%', left: '10%', rot: 6, color: '#F5BA72' },
                { text: 'chats', top: '8%', right: '8%', rot: 10, color: '#7EB8A6' },
                { text: 'always', bottom: '8%', right: '7%', rot: -8, color: '#C9A4E8' },
              ].map((w, i) => (
                <motion.span
                  key={w.text}
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 0.85, scale: 1 }}
                  transition={{ delay: 0.1 + i * 0.12, duration: 0.38 }}
                  className="pointer-events-none absolute font-hand text-3xl sm:text-5xl font-semibold"
                  style={{
                    top: w.top,
                    bottom: w.bottom,
                    left: w.left,
                    right: w.right,
                    color: w.color,
                    transform: `rotate(${w.rot}deg)`,
                    textShadow: '0 2px 10px rgba(14,10,28,0.9)',
                  }}
                >
                  {w.text}
                </motion.span>
              ))}

              {/* Three tilted typographic memory frames drifting softly */}
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-5 w-full max-w-3xl px-2">
                {giftData.memories.items.slice(0, 3).map((mem, i) => {
                  const rot = i === 0 ? -4 : i === 1 ? 1.5 : 4;
                  const yShift = i === 1 ? -4 : 4;
                  return (
                    <motion.div
                      key={mem.id}
                      initial={{ opacity: 0, y: 36, scale: 0.88, rotate: rot * 1.6 }}
                      animate={{ opacity: 1, y: yShift, scale: 1, rotate: rot }}
                      transition={{
                        delay: i * 0.16,
                        duration: 0.5,
                        ease: [0.22, 1, 0.36, 1],
                      }}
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
              </div>
            </motion.section>
          )}

          {/* Scenes 5-8: Punchy single-word sticker beat cuts for the 4 wishes */}
          {scene >= 5 && scene <= 8 && (() => {
            const wi = scene - 5;
            const wish = giftData.wishes.items[wi];
            const accent = WISH_COLORS[wi];
            return (
              <motion.section
                key={`wish-${wish.id}`}
                initial={{ opacity: 0, scale: 0.72, rotate: wi % 2 === 0 ? -4 : 4 }}
                animate={{ opacity: 1, scale: 1, rotate: wi % 2 === 0 ? -1 : 1 }}
                exit={{ opacity: 0, scale: 1.2 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="text-center max-w-lg px-4"
              >
                <p
                  className="text-xs uppercase tracking-[0.26em] font-medium mb-3"
                  style={{ color: accent, textShadow: '0 2px 10px rgba(14,10,28,0.9)' }}
                >
                  Wish {wish.number} for 2027
                </p>
                <h2
                  className="font-serif text-6xl sm:text-9xl font-semibold tracking-tight text-ink leading-none mb-5"
                  style={{ textShadow: STICKER_SHADOW(accent) }}
                >
                  {WISH_SHORT[wi]}
                </h2>
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.38 }}
                  className="text-base sm:text-lg text-ink font-normal leading-relaxed max-w-md mx-auto bg-[#141022]/72 border border-[#FFF3E3]/16 rounded-xl px-5 py-4"
                >
                  {wish.message}
                </motion.p>
              </motion.section>
            );
          })()}

          {/* Scene 9: Soft centerpiece closing note */}
          {scene === 9 && (
            <motion.section
              key="s9"
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-lg bg-[#171326]/86 border border-[#FFF3E3]/16 rounded-2xl p-7 sm:p-10 text-center shadow-[0_24px_56px_-18px_rgba(8,5,18,0.85)]"
            >
              <p className="text-[11px] uppercase tracking-[0.22em] text-champagne mb-4">
                {giftData.letter.date}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink leading-tight mb-5">
                {giftData.letter.title}
              </h2>
              <p className="text-[15px] sm:text-base text-ink/90 leading-relaxed mb-7">
                {giftData.letter.paragraphs[2]}
              </p>
              <p className="font-hand text-3xl text-champagne">
                {giftData.letter.closing}
              </p>
            </motion.section>
          )}

          {/* Scene 10: Framed centerpiece finale ("I'll buy you weekly diamond pass") */}
          {scene === 10 && (
            <motion.section
              key="s10"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-md text-center"
            >
              <motion.div
                animate={{ scale: giftRevealed ? 1.03 : 1 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="bg-[#FFF3E3] text-[#141022] p-5 sm:p-7 pb-8 rounded-sm shadow-[0_24px_58px_-16px_rgba(8,5,18,0.9)] -rotate-1"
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
                    <motion.div
                      initial={{ opacity: 0, scale: 0.78, rotate: -3 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <h2
                        className="font-serif text-3xl sm:text-4xl font-semibold text-ink leading-snug"
                        style={{ textShadow: STICKER_SHADOW('#F09BB0') }}
                      >
                        {giftData.voucher.giftHeadline}
                      </h2>
                    </motion.div>
                  )}
                </div>
                <p className="mt-4 font-hand text-2xl text-[#2B2038]">
                  {giftRevealed ? 'Happy 2027' : 'Tap to open'}
                </p>
              </motion.div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom edit playback bar (pause/play, replay, prev/next, progress) */}
      <footer className="relative z-30 px-4 sm:px-7 py-3 bg-[#141022]/76 border-t border-[#FFF3E3]/14 shrink-0">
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
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause edit' : 'Play edit'}
            className="w-11 h-11 rounded-lg bg-champagne text-[#141022] flex items-center justify-center hover:bg-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne cursor-pointer shrink-0"
          >
            {playing ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Clickable beat timeline */}
          <div className="flex-1 flex items-center gap-1" role="tablist" aria-label="Edit timeline">
            {SCENE_LABELS.map((label, i) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={i === scene}
                aria-label={`Jump to ${label}`}
                onClick={() => {
                  setScene(i);
                  if (i === TOTAL_SCENES - 1) setPlaying(false);
                }}
                className="h-11 flex-1 flex items-center cursor-pointer group focus-visible:outline-2 focus-visible:outline-champagne rounded"
              >
                <span
                  className={`block w-full h-1.5 rounded-sm transition-colors duration-200 ${
                    i === scene
                      ? 'bg-champagne'
                      : i < scene
                      ? 'bg-rose/85'
                      : 'bg-[#FFF3E3]/28 group-hover:bg-[#FFF3E3]/55'
                  }`}
                />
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
            disabled={scene === TOTAL_SCENES - 1}
            aria-label="Next beat"
            className="w-11 h-11 rounded-lg bg-[#1D172C] border border-[#FFF3E3]/16 flex items-center justify-center text-ink disabled:opacity-35 disabled:cursor-not-allowed hover:border-champagne/70 focus-visible:outline-2 focus-visible:outline-champagne cursor-pointer shrink-0"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </motion.div>
  );
}
