import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { giftData } from '../data/giftData';

interface GiftBoxStageProps {
  onOpen: () => void;
}

export function GiftBoxStage({ onOpen }: GiftBoxStageProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24, scale: 0.98 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh flex items-center justify-center px-5 py-10"
    >
      <div className="relative w-full max-w-md sm:max-w-xl">
        {/* Warm candlelight halo behind the scrapbook journal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(245,186,114,0.18)_0%,rgba(240,155,176,0.12)_45%,transparent_72%)]"
        />
        {/* Cozy scrapbook journal cover */}
        <div className="relative bg-[#171326]/82 border border-[#FFF3E3]/16 rounded-2xl px-6 py-12 sm:px-14 sm:py-16 text-center shadow-[0_24px_60px_-20px_rgba(10,6,20,0.8)]">
          {/* Washi tape strip at the top */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 w-28 h-6 bg-[#F09BB0]/45 border border-[#FFF3E3]/20 -rotate-2"
          />

          {/* Stitched inner frame */}
          <div className="relative z-10 border border-dashed border-hairline/90 rounded-xl px-4 py-8 sm:px-8 sm:py-10">
            <p className="font-hand text-xl sm:text-2xl text-champagne mb-2">
              {giftData.editionLabel}
            </p>

            <h1 className="font-serif text-3xl sm:text-5xl font-normal leading-[1.12] tracking-[-0.01em] text-ink mb-4 sm:mb-5">
              {giftData.cover.headline}
            </h1>

            <p className="text-sm sm:text-base text-taupe font-light leading-relaxed max-w-md mx-auto mb-8 sm:mb-10">
              {giftData.cover.subheadline}
            </p>

            {/* Tactile pill CTA */}
            <button
              type="button"
              onClick={onOpen}
              className="group inline-flex items-center justify-center gap-3 min-h-[46px] px-8 py-3.5 rounded-full bg-champagne text-[#141022] text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-rose hover:text-[#141022] focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-4 focus-visible:ring-offset-ivory cursor-pointer"
            >
              <span>{giftData.cover.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </button>

            <p className="mt-7 sm:mt-8 font-hand text-xl text-taupe">
              Prepared for {giftData.recipientName}
            </p>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
