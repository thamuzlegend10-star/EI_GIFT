import { motion } from 'framer-motion';
import { giftData } from '../data/giftData';

export function ChapterLetter() {
  const { letter } = giftData;

  return (
    <motion.section
      id="letter"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-3xl mx-auto">
        <div className="flex items-baseline justify-between border-b border-hairline pb-4 mb-10">
          <span className="text-[11px] uppercase tracking-[0.25em] text-champagne font-medium">
            {letter.eyebrow}
          </span>
          <span className="font-hand text-lg text-taupe">{letter.date}</span>
        </div>

        <article className="relative bg-[#150E0B]/78 backdrop-blur-sm border border-[#F7EDE2]/14 rounded-2xl px-7 py-10 sm:px-14 sm:py-16 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.7)]">
          {/* Corner washi tape */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-2.5 right-8 w-20 h-5 bg-[#9DB08C]/40 border border-[#F7EDE2]/15 rotate-3"
          />

          <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-tight text-ink mb-8">
            {letter.title}
          </h2>

          <div className="space-y-6 text-[15px] sm:text-base leading-[1.85] text-ink/85 font-light">
            {letter.paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className={
                  index === 0
                    ? 'first-letter:font-serif first-letter:text-5xl first-letter:float-left first-letter:mr-1.5 first-letter:leading-[0.85] first-letter:text-champagne'
                    : ''
                }
              >
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t border-dashed border-hairline/80 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <p className="font-hand text-2xl sm:text-3xl text-champagne">
              {letter.closing}
            </p>
            <p className="text-xs uppercase tracking-[0.2em] text-taupe">
              — {letter.signature}
            </p>
          </div>
        </article>
      </div>
    </motion.section>
  );
}
