import { motion } from 'framer-motion';
import { giftData } from '../data/giftData';

interface GiftBoxStageProps {
  onOpen: () => void;
}

export function GiftBoxStage({ onOpen }: GiftBoxStageProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -22, scale: 0.98 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-dvh flex items-center justify-center px-5 py-10"
    >
      {/* Tactile washi cover sheet matching the shugi-bukuro seal */}
      <article className="relative w-full max-w-[390px] sm:max-w-[460px] bg-[#F6EFE2] text-[#1A1526] rounded-[4px] border border-[#FFF3E3]/50 shadow-[0_26px_64px_-22px_rgba(4,2,10,0.88)] px-7 py-10 sm:px-11 sm:py-12">
        <div className="flex items-start justify-between border-b border-[#1A1526]/16 pb-4 mb-7">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#564A5E] font-medium mb-1">
              {giftData.editionLabel}
            </p>
            <p className="font-hand text-base text-[#564A5E]">
              For {giftData.recipientName}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="font-serif text-sm tracking-[0.34em] text-[#B33834] select-none"
            style={{ writingMode: 'vertical-rl' }}
          >
            二〇二七
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-[42px] font-medium leading-[1.16] text-[#1A1526] mb-4 text-balance">
          {giftData.cover.headline}
        </h1>

        <p className="text-sm sm:text-[15px] text-[#4B3F52] leading-relaxed mb-8">
          {giftData.cover.subheadline}
        </p>

        <div className="flex items-center justify-between border-t border-[#1A1526]/16 pt-5">
          <span className="w-9 h-9 rounded-[2px] border border-[#B33834] flex items-center justify-center font-serif text-sm font-semibold text-[#B33834] -rotate-3" aria-hidden="true">
            27
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="min-h-[44px] px-7 py-2.5 rounded-[3px] bg-[#1A1526] text-[#F6EFE2] text-[11px] uppercase tracking-[0.2em] font-semibold hover:bg-[#B33834] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B33834] transition-colors cursor-pointer"
          >
            {giftData.cover.ctaLabel}
          </button>
        </div>
      </article>
    </motion.section>
  );
}
