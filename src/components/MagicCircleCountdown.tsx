import { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { giftData } from '../data/giftData';
import { sound } from '../audio/sound';
import { SoundToggle } from './SoundToggle';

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

// Weighted cardstock easing: crisp start, unhurried mechanical settle
const EASE_PAPER: [number, number, number, number] = [0.76, 0, 0.24, 1];
const EASE_SOFT: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface MagicCircleCountdownProps {
  onUnlocked: () => void;
  onPreview?: () => void;
}

/**
 * Editorial Japanese shugi-bukuro (gift envelope) seal stages:
 * 0: Serene sealed envelope with mizuhiki knot, hanko stamp & live countdown
 * 1 (0.0s): Hanko stamp depresses softly; countdown fades out
 * 2 (0.65s): Mizuhiki cord draws apart left & right; hanko seal lifts away
 * 3 (1.85s): Left & right paper gatefold panels slide open revealing greeting
 * 4 (4.4s): Hands off to the kinetic typography edit over the dusk island
 */
type SealStage = 0 | 1 | 2 | 3;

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
    { label: 'Hrs', value: pad(timeLeft.hours) },
    { label: 'Min', value: pad(timeLeft.minutes) },
    { label: 'Sec', value: pad(timeLeft.seconds) },
  ];

  return (
    <div className="grid grid-cols-4 border-y border-[#1A1526]/18 py-4 sm:py-5">
      {units.map((unit, i) => (
        <div
          key={unit.label}
          className={`flex flex-col items-center justify-center px-1 ${
            i > 0 ? 'border-l border-[#1A1526]/14' : ''
          }`}
        >
          <span className="font-serif text-[28px] sm:text-[42px] leading-none font-medium tracking-[-0.02em] text-[#1A1526] tabular-nums">
            {unit.value}
          </span>
          <span className="mt-1.5 text-[10px] tracking-[0.14em] uppercase text-[#564A5E] font-medium">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Authentic monoline awaji-musubi (abalone) knot SVG in vermilion + unbleached washi */
function MizuhikiKnot({ untying }: { untying: boolean }) {
  return (
    <svg
      viewBox="0 0 180 68"
      className="w-36 sm:w-44 h-auto overflow-visible"
      aria-hidden="true"
    >
      {/* Left cord loop unwinding */}
      <motion.path
        d="M0,34 C26,34 42,10 68,16 C86,20 86,48 68,52 C46,57 34,34 62,34"
        fill="none"
        stroke="#B33834"
        strokeWidth="3.2"
        strokeLinecap="round"
        animate={untying ? { x: -38, opacity: 0, pathLength: 0.45 } : { x: 0, opacity: 1, pathLength: 1 }}
        transition={{ duration: 1.05, ease: EASE_PAPER }}
      />
      <motion.path
        d="M0,39 C26,39 42,15 68,21 C86,25 86,53 68,57 C46,62 34,39 62,39"
        fill="none"
        stroke="#E4D7C5"
        strokeWidth="2.4"
        strokeLinecap="round"
        animate={untying ? { x: -46, opacity: 0, pathLength: 0.4 } : { x: 0, opacity: 1, pathLength: 1 }}
        transition={{ duration: 1.05, delay: 0.05, ease: EASE_PAPER }}
      />

      {/* Right cord loop unwinding */}
      <motion.path
        d="M180,34 C154,34 138,10 112,16 C94,20 94,48 112,52 C134,57 146,34 118,34"
        fill="none"
        stroke="#B33834"
        strokeWidth="3.2"
        strokeLinecap="round"
        animate={untying ? { x: 38, opacity: 0, pathLength: 0.45 } : { x: 0, opacity: 1, pathLength: 1 }}
        transition={{ duration: 1.05, ease: EASE_PAPER }}
      />
      <motion.path
        d="M180,39 C154,39 138,15 112,21 C94,25 94,53 112,57 C134,62 146,39 118,39"
        fill="none"
        stroke="#E4D7C5"
        strokeWidth="2.4"
        strokeLinecap="round"
        animate={untying ? { x: 46, opacity: 0, pathLength: 0.4 } : { x: 0, opacity: 1, pathLength: 1 }}
        transition={{ duration: 1.05, delay: 0.05, ease: EASE_PAPER }}
      />

      {/* Central intertwined weave ring */}
      <motion.ellipse
        cx="90"
        cy="36"
        rx="19"
        ry="15"
        fill="none"
        stroke="#B33834"
        strokeWidth="3.2"
        animate={untying ? { scaleX: 1.85, opacity: 0 } : { scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.85, ease: EASE_PAPER }}
      />
      <motion.ellipse
        cx="90"
        cy="36"
        rx="13"
        ry="10"
        fill="none"
        stroke="#D9B06C"
        strokeWidth="2"
        animate={untying ? { scaleX: 2.1, opacity: 0 } : { scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.85, ease: EASE_PAPER }}
      />
    </svg>
  );
}

export function MagicCircleCountdown({
  onUnlocked,
  onPreview,
}: MagicCircleCountdownProps) {
  const [stage, setStage] = useState<SealStage>(0);
  const startedRef = useRef(false);
  const onUnlockedRef = useRef(onUnlocked);

  useEffect(() => {
    onUnlockedRef.current = onUnlocked;
  }, [onUnlocked]);

  const startUnseal = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    sound.unlock();
    sound.playStampPress();
    setStage(1);
  };

  const isUnsealing = stage > 0;
  const untying = stage >= 2;
  const gateOpen = stage >= 3;

  // Depend on boolean isUnsealing so stage 1 -> 2 does not cancel stages 3 and unlock
  useEffect(() => {
    if (!isUnsealing) return;
    const timers = [
      window.setTimeout(() => {
        sound.playCordUntie();
        setStage(2);
      }, 650),
      window.setTimeout(() => {
        sound.playGatefoldOpen();
        setStage(3);
      }, 1850),
      window.setTimeout(() => onUnlockedRef.current(), 4350),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [isUnsealing]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.7, ease: EASE_SOFT }}
        className="relative min-h-dvh w-full overflow-hidden bg-[#141022] text-[#F6EFE2] flex flex-col justify-between px-5 sm:px-10 py-6 sm:py-8 select-none"
      >
        {/* Top quiet editorial metadata rail */}
        <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between border-b border-[#F6EFE2]/14 pb-3.5 text-[11px] tracking-[0.14em] uppercase text-[#C9BAC2]">
          <span className="font-serif normal-case tracking-[0.04em] text-sm text-[#F6EFE2]">
            New Year · 2027
          </span>
          <span className="tabular-nums">Jan 1, 00:00 WIB</span>
        </header>

        {/* Centerpiece: matte washi shugi-bukuro envelope with gatefold open */}
        <main className="relative z-10 my-auto py-8 sm:py-10 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[350px] sm:max-w-[430px] aspect-[4/5] max-h-[500px] overflow-hidden rounded-[4px] border border-[#F6EFE2]/18 shadow-[0_28px_64px_-24px_rgba(4,2,10,0.85)]">
            {/* Inner reveal letter waiting behind the gatefold doors */}
            <div className="absolute inset-0 bg-[#1B162B] flex flex-col items-center justify-center text-center px-7 py-10">
              <motion.div
                initial={false}
                animate={
                  gateOpen
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 12 }
                }
                transition={{ delay: 0.38, duration: 0.75, ease: EASE_SOFT }}
              >
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#D9B06C] mb-4">
                  January 1, 2027
                </p>
                <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#F6EFE2] leading-[1.12] mb-4">
                  Happy New Year
                </h2>
                <p className="font-hand text-xl sm:text-2xl text-[#E9C9A2]">
                  {giftData.recipientName}
                </p>
              </motion.div>
            </div>

            {/* Gatefold Door Left (creamy matte washi paper) */}
            <motion.div
              aria-hidden="true"
              animate={gateOpen ? { x: '-102%' } : { x: '0%' }}
              transition={{ duration: 1.15, ease: EASE_PAPER }}
              className="absolute inset-y-0 left-0 w-1/2 bg-[#F6EFE2] border-r border-[#1A1526]/12 will-change-transform"
            >
              {/* Subtle vertical woodblock accent line */}
              <div className="absolute left-4 sm:left-6 inset-y-6 w-px bg-[#1A1526]/10" />
            </motion.div>

            {/* Gatefold Door Right */}
            <motion.div
              aria-hidden="true"
              animate={gateOpen ? { x: '102%' } : { x: '0%' }}
              transition={{ duration: 1.15, ease: EASE_PAPER }}
              className="absolute inset-y-0 right-0 w-1/2 bg-[#F1E8D8] will-change-transform"
            >
              <div className="absolute right-4 sm:right-6 inset-y-6 w-px bg-[#1A1526]/10" />
              {/* Vertical nengajo woodblock greeting on right margin */}
              <span
                className="absolute right-6 sm:right-8 top-8 font-serif text-sm sm:text-base tracking-[0.38em] text-[#6E6275] select-none"
                style={{ writingMode: 'vertical-rl' }}
              >
                謹賀新年
              </span>
            </motion.div>

            {/* Envelope front content: top label, hairline countdown, mizuhiki band & hanko seal */}
            <motion.div
              animate={gateOpen ? { opacity: 0 } : { opacity: 1 }}
              transition={{ duration: 0.35 }}
              className="relative z-10 h-full flex flex-col justify-between px-6 sm:px-9 py-7 sm:py-9 pointer-events-none"
            >
              {/* Top left quiet edition mark */}
              <div className="pr-10">
                <p className="text-[10px] tracking-[0.18em] uppercase text-[#564A5E] font-medium mb-1">
                  Sealed keepsake
                </p>
                <p className="font-serif text-lg sm:text-xl text-[#1A1526]">
                  2027 · For You
                </p>
              </div>

              {/* Countdown ruled directly into the paper */}
              <motion.div
                animate={isUnsealing ? { opacity: 0, y: -6 } : { opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_SOFT }}
              >
                <CountdownReadout onUnlocked={startUnseal} />
              </motion.div>

              {/* Bottom center: taut mizuhiki cord + vermilion hanko stamp */}
              <div className="relative flex items-center justify-center py-2">
                {/* Horizontal cords extending cleanly to envelope edges */}
                <motion.span
                  aria-hidden="true"
                  animate={untying ? { x: '-115%', opacity: 0 } : { x: '0%', opacity: 1 }}
                  transition={{ duration: 1.0, ease: EASE_PAPER }}
                  className="absolute left-[-36px] right-1/2 h-[3px] bg-[#B33834] will-change-transform"
                />
                <motion.span
                  aria-hidden="true"
                  animate={untying ? { x: '115%', opacity: 0 } : { x: '0%', opacity: 1 }}
                  transition={{ duration: 1.0, ease: EASE_PAPER }}
                  className="absolute left-1/2 right-[-36px] h-[3px] bg-[#B33834] will-change-transform"
                />

                <MizuhikiKnot untying={untying} />

                {/* Hand-stamped vermilion hanko seal overlapping knot right edge */}
                <motion.div
                  animate={
                    untying
                      ? { scale: 1.15, y: -14, opacity: 0 }
                      : isUnsealing
                      ? { scale: 0.92, y: 1, opacity: 1 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  transition={{ duration: untying ? 0.65 : 0.35, ease: EASE_SOFT }}
                  aria-hidden="true"
                  className="absolute right-0 sm:right-2 -bottom-2 w-11 h-11 rounded-[2px] border-2 border-[#B33834] bg-[#F6EFE2] flex items-center justify-center -rotate-6"
                >
                  <span className="font-serif text-base font-semibold tracking-tighter text-[#B33834] leading-none">
                    27
                  </span>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Dedication directly below envelope */}
          <motion.div
            animate={gateOpen ? { opacity: 0, y: 6 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="text-center mt-7 max-w-md px-2"
          >
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#F6EFE2] mb-1.5 text-balance">
              A gift for a precious person
            </h1>
            <p className="text-xs sm:text-sm text-[#C9BAC2] leading-relaxed text-balance">
              {isUnsealing
                ? 'Untying the envelope.'
                : 'Opens automatically at midnight on January 1, 2027.'}
            </p>
          </motion.div>
        </main>

        {/* Quiet bottom control rail (real 44px touch targets, no pill soup) */}
        <footer className="relative z-10 w-full max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#F6EFE2]/14 pt-3.5 text-xs">
          <span className="text-[#C9BAC2] text-[11px] tracking-[0.06em]">
            Prepared for {giftData.recipientName}
          </span>

          <div className="flex items-center gap-3 sm:gap-5">
            <SoundToggle tone="dark" />
            {onPreview && !isUnsealing && (
              <>
                <button
                  type="button"
                  onClick={startUnseal}
                  className="min-h-[44px] px-1 inline-flex items-center border-b border-[#D9B06C] text-[11px] uppercase tracking-[0.16em] text-[#D9B06C] hover:text-[#F6EFE2] hover:border-[#F6EFE2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B06C] transition-colors cursor-pointer"
                >
                  Preview unseal
                </button>
                <button
                  type="button"
                  onClick={onPreview}
                  className="min-h-[44px] px-1 inline-flex items-center border-b border-transparent text-[11px] uppercase tracking-[0.16em] text-[#C9BAC2] hover:text-[#F6EFE2] hover:border-[#F6EFE2]/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B06C] transition-colors cursor-pointer"
                >
                  Skip to edit
                </button>
              </>
            )}
          </div>
        </footer>
      </motion.section>
    </MotionConfig>
  );
}
