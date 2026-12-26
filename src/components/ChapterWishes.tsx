import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { giftData } from '../data/giftData';

const WISH_ACCENTS = [
  { border: 'border-[#E3A857]/65', text: 'text-[#E3A857]', tape: 'bg-[#E3A857]/45', glow: 'shadow-[0_12px_32px_-16px_rgba(227,168,87,0.3)]' },
  { border: 'border-[#D97F70]/65', text: 'text-[#D97F70]', tape: 'bg-[#D97F70]/45', glow: 'shadow-[0_12px_32px_-16px_rgba(217,127,112,0.3)]' },
  { border: 'border-[#9DB08C]/65', text: 'text-[#9DB08C]', tape: 'bg-[#9DB08C]/45', glow: 'shadow-[0_12px_32px_-16px_rgba(157,176,140,0.28)]' },
  { border: 'border-[#E8BC74]/65', text: 'text-[#E8BC74]', tape: 'bg-[#E8BC74]/45', glow: 'shadow-[0_12px_32px_-16px_rgba(232,188,116,0.28)]' },
];

export function ChapterWishes() {
  const { wishes } = giftData;
  const [unsealedIds, setUnsealedIds] = useState<string[]>([]);

  const toggleWish = (id: string) => {
    setUnsealedIds((prev) =>
      prev.includes(id) ? prev : [...prev, id]
    );
  };

  return (
    <motion.section
      id="wishes"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-4xl mx-auto">
        <div className="border-b border-hairline pb-4 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] uppercase tracking-[0.25em] text-champagne font-medium block mb-2">
              {wishes.eyebrow}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-ink">
              {wishes.title}
            </h2>
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-taupe">
            {unsealedIds.length} / {wishes.items.length} unsealed
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {wishes.items.map((wish, idx) => {
            const isOpen = unsealedIds.includes(wish.id);
            const accent = WISH_ACCENTS[idx % WISH_ACCENTS.length];
            return (
              <button
                key={wish.id}
                type="button"
                onClick={() => toggleWish(wish.id)}
                className={`relative text-left border rounded-2xl transition-all duration-500 p-6 sm:p-9 min-h-[190px] sm:min-h-[220px] flex flex-col justify-between cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne ${
                  isOpen
                    ? `bg-[#150E0B]/80 backdrop-blur-sm ${accent.border} ${accent.glow}`
                    : 'bg-[#1D1511]/68 backdrop-blur-sm border-[#F7EDE2]/14 hover:border-champagne/60 hover:bg-[#241A15]/78'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-2 right-6 w-14 h-4 ${accent.tape} border border-[#F7EDE2]/15 rotate-2`}
                />
                <div className="flex items-center justify-between w-full">
                  <span className={`font-hand text-2xl ${accent.text}`}>
                    #{wish.number}
                  </span>
                  {!isOpen && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-taupe">
                      <Sparkles className={`w-3 h-3 ${accent.text}`} />
                      {wish.prompt}
                    </span>
                  )}
                </div>

                <div className="mt-6">
                  <h3 className="font-hand text-3xl text-ink mb-2">
                    {wish.title}
                  </h3>
                  {isOpen ? (
                    <motion.p
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4 }}
                      className="text-sm text-ink/80 font-light leading-relaxed"
                    >
                      {wish.message}
                    </motion.p>
                  ) : (
                    <p className="text-xs text-taupe/80 font-light italic">
                      Sealed for 2027
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}
