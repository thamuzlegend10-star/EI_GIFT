import { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Check, Copy, Gift } from 'lucide-react';
import { giftData } from '../data/giftData';

export function ChapterVoucher() {
  const { voucher } = giftData;
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleReveal = () => {
    if (revealed) return;
    setRevealed(true);
    confetti({
      particleCount: 55,
      spread: 65,
      origin: { y: 0.72 },
      colors: ['#B08D57', '#E3DCD2', '#FCFBF8', '#1E1B18'],
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(voucher.redeemCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard API is unavailable
      setCopied(false);
    }
  };

  return (
    <motion.section
      id="gift"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-3xl mx-auto">
        <div className="border-b border-hairline pb-4 mb-10">
          <span className="text-[11px] uppercase tracking-[0.25em] text-champagne font-medium block mb-2">
            {voucher.eyebrow}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-ink">
            {voucher.title}
          </h2>
        </div>

        <div className="relative bg-ivory border border-hairline rounded-3xl p-6 sm:p-10 text-center overflow-hidden shadow-[0_24px_54px_-22px_rgba(0,0,0,0.75)]">
          {/* Ticket side notches */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-alabaster border-r border-hairline"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-alabaster border-l border-hairline"
          />
          <div className="border border-dashed border-hairline/80 rounded-2xl p-6 sm:p-10">
          {!revealed ? (
            <div className="py-6">
              <div className="w-12 h-12 mx-auto mb-6 rounded-full border border-champagne/45 bg-champagne-soft/70 flex items-center justify-center text-champagne">
                <Gift className="w-5 h-5 stroke-[1.5]" />
              </div>
              <p className="font-serif text-2xl sm:text-3xl text-ink mb-3">
                {voucher.passTitle}
              </p>
              <p className="text-sm text-taupe font-light max-w-md mx-auto mb-8">
                A small token for our 2027 memories. Tap below whenever you are
                ready to unseal it.
              </p>
              <button
                type="button"
                onClick={handleReveal}
                className="min-h-[46px] px-8 py-3.5 rounded-full bg-champagne text-[#0A080D] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-rose transition-colors duration-300 cursor-pointer"
              >
                {voucher.ctaUnseal}
              </button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="py-4"
            >
              <p className="text-[11px] uppercase tracking-[0.25em] text-rose font-medium mb-4">
                {voucher.ctaClaimed}
              </p>
              <h3 className="font-serif text-3xl sm:text-4xl text-ink mb-4">
                {voucher.giftHeadline}
              </h3>
              <p className="text-sm sm:text-base text-taupe font-light leading-relaxed max-w-lg mx-auto mb-8">
                {voucher.giftDescription}
              </p>

              <div className="inline-flex items-center gap-3 border border-dashed border-champagne/60 bg-champagne-soft/40 px-5 py-3">
                <span className="text-xs uppercase tracking-[0.2em] text-ink font-medium">
                  {voucher.redeemCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy gift code"
                  className="text-taupe hover:text-ink transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-champagne" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              {copied && (
                <p className="mt-2 text-xs text-champagne">
                  Copied — send this to me anytime!
                </p>
              )}
            </motion.div>
          )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
