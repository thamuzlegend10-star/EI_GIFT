import { motion } from 'framer-motion';
import { giftData } from '../data/giftData';

const TAPES = [
  'bg-[#E3A857]/50',
  'bg-[#D97F70]/50',
  'bg-[#9DB08C]/50',
  'bg-[#E3A857]/50',
];

export function ChapterMemories() {
  const { memories } = giftData;

  return (
    <motion.section
      id="memories"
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
              {memories.eyebrow}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-ink">
              {memories.title}
            </h2>
          </div>
          <p className="text-sm text-taupe font-light max-w-xs">
            {memories.subtitle}
          </p>
        </div>

        {/* Picture-free Scrapbook Note Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
          {memories.items.map((item, idx) => (
            <div
              key={item.id}
              className={`relative bg-[#150E0B]/76 backdrop-blur-sm border border-[#F7EDE2]/14 rounded-2xl p-7 sm:p-8 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.75)] transition-transform duration-500 ${
                idx % 2 === 0 ? '-rotate-1' : 'rotate-1'
              } hover:rotate-0`}
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-20 h-5 ${
                  TAPES[idx % TAPES.length]
                } border border-[#F7EDE2]/15 -rotate-2`}
              />
              <p className="text-[10px] uppercase tracking-[0.24em] text-champagne mb-2">
                {item.season}
              </p>
              <h3 className="font-hand text-3xl text-ink leading-tight mb-3">
                {item.title}
              </h3>
              <p className="text-sm text-taupe font-light leading-relaxed">
                {item.caption}
              </p>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
