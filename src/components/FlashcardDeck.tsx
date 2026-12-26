import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gem,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { giftData, type MemoryItem, type WishItem } from '../data/giftData';

type DeckCard =
  | { id: string; section: 'Intro'; kind: 'intro' }
  | {
      id: string;
      section: 'Letter';
      kind: 'letter';
      part: number;
      total: number;
      title?: string;
      body: string;
      closing?: string;
      signature?: string;
    }
  | { id: string; section: 'Memories'; kind: 'memory'; item: MemoryItem; idx: number }
  | { id: string; section: 'Wishes'; kind: 'wish'; item: WishItem; idx: number }
  | { id: string; section: 'Gift'; kind: 'gift' };

const TAPES = [
  'bg-[#F5BA72]/45',
  'bg-[#F09BB0]/45',
  'bg-[#7EB8A6]/45',
  'bg-[#C9A4E8]/45',
];

const WISH_ACCENTS = [
  { border: 'border-[#F5BA72]/65', text: 'text-[#F5BA72]', tape: 'bg-[#F5BA72]/45' },
  { border: 'border-[#F09BB0]/65', text: 'text-[#F09BB0]', tape: 'bg-[#F09BB0]/45' },
  { border: 'border-[#7EB8A6]/65', text: 'text-[#7EB8A6]', tape: 'bg-[#7EB8A6]/45' },
  { border: 'border-[#C9A4E8]/65', text: 'text-[#C9A4E8]', tape: 'bg-[#C9A4E8]/45' },
];

const CARD_VARIANTS = {
  enter: (dir: number) => ({
    x: dir >= 0 ? 110 : -110,
    opacity: 0,
    scale: 0.92,
    rotate: dir >= 0 ? 6 : -6,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    rotate: 0,
  },
  exit: (dir: number) => ({
    x: dir >= 0 ? -130 : 130,
    opacity: 0,
    scale: 0.88,
    rotate: dir >= 0 ? -9 : 9,
  }),
};

interface FlashcardDeckProps {
  isPreviewing: boolean;
  onRewrap: () => void;
  onBackToSeal: () => void;
}

export function FlashcardDeck({
  isPreviewing,
  onRewrap,
  onBackToSeal,
}: FlashcardDeckProps) {
  const cards = useMemo<DeckCard[]>(() => {
    const out: DeckCard[] = [{ id: 'intro', section: 'Intro', kind: 'intro' }];
    const paras = giftData.letter.paragraphs;
    paras.forEach((p, i) => {
      out.push({
        id: `letter-${i}`,
        section: 'Letter',
        kind: 'letter',
        part: i + 1,
        total: paras.length,
        title: i === 0 ? giftData.letter.title : undefined,
        body: p,
        closing: i === paras.length - 1 ? giftData.letter.closing : undefined,
        signature: i === paras.length - 1 ? giftData.letter.signature : undefined,
      });
    });
    giftData.memories.items.forEach((item, idx) => {
      out.push({ id: item.id, section: 'Memories', kind: 'memory', item, idx });
    });
    giftData.wishes.items.forEach((item, idx) => {
      out.push({ id: item.id, section: 'Wishes', kind: 'wish', item, idx });
    });
    out.push({ id: 'gift', section: 'Gift', kind: 'gift' });
    return out;
  }, []);

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [unsealedWishes, setUnsealedWishes] = useState<string[]>([]);
  const [giftRevealed, setGiftRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const total = cards.length;
  const current = cards[index];

  const go = useCallback(
    (delta: number) => {
      setIndex((prev) => {
        const next = Math.max(0, Math.min(total - 1, prev + delta));
        if (next !== prev) setDirection(delta > 0 ? 1 : -1);
        return next;
      });
    },
    [total]
  );

  const jumpTo = (next: number) => {
    if (next === index) return;
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -55 || info.velocity.x < -340) go(1);
    else if (info.offset.x > 55 || info.velocity.x > 340) go(-1);
  };

  const toggleWish = (id: string) => {
    setUnsealedWishes((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleRevealGift = () => {
    if (giftRevealed) return;
    setGiftRevealed(true);
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.65 },
      colors: ['#F5BA72', '#F09BB0', '#7EB8A6', '#FFF3E3'],
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(giftData.voucher.redeemCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const cardTilt =
    current.kind === 'memory'
      ? current.idx % 2 === 0
        ? -1.4
        : 1.4
      : current.kind === 'wish'
      ? current.idx % 2 === 0
        ? 1.1
        : -1.1
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      className="h-dvh w-full overflow-hidden flex flex-col justify-between select-none"
    >
      {/* Compact top bar */}
      <header className="px-5 sm:px-8 h-14 flex items-center justify-between bg-[#141022]/78 border-b border-[#FFF3E3]/14 shrink-0">
        <div className="flex items-center gap-3">
          <span className="font-serif text-lg tracking-wide text-ink">2027</span>
          <span className="text-[10px] uppercase tracking-[0.24em] text-champagne">
            {current.section}
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-5 text-[10px] uppercase tracking-[0.2em] text-taupe">
          <span className="tabular-nums text-ink/85">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          {isPreviewing && (
            <button
              type="button"
              onClick={onBackToSeal}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Seal
            </button>
          )}
          <button
            type="button"
            onClick={onRewrap}
            aria-label="Re-wrap keepsake"
            className="inline-flex items-center gap-1 hover:text-ink transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Re-wrap</span>
          </button>
        </div>
      </header>

      {/* Stacked flashcard stage (zero scroll) */}
      <main className="relative flex-1 flex items-center justify-center px-5 py-4 overflow-hidden">
        <div className="relative w-full max-w-[440px] h-[min(66dvh,470px)] flex items-center justify-center">
          {/* Two depth cards peeking behind the active flashcard */}
          {index + 2 < total && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-3xl bg-[#1D172C]/55 border border-[#FFF3E3]/10 translate-y-4 scale-[0.92] -rotate-3"
            />
          )}
          {index + 1 < total && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-3xl bg-[#171326]/70 border border-[#FFF3E3]/12 translate-y-2 scale-[0.96] rotate-2"
            />
          )}

          <AnimatePresence mode="wait" custom={direction}>
            <motion.article
              key={current.id}
              custom={direction}
              variants={CARD_VARIANTS}
              initial="enter"
              animate={{ ...CARD_VARIANTS.center, rotate: cardTilt }}
              exit="exit"
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={handleDragEnd}
              className={`relative w-full h-full rounded-3xl bg-[#171326]/86 border shadow-[0_24px_56px_-20px_rgba(8,5,18,0.85)] p-7 sm:p-9 flex flex-col justify-between cursor-grab active:cursor-grabbing ${
                current.kind === 'wish' && unsealedWishes.includes(current.item.id)
                  ? WISH_ACCENTS[current.idx % WISH_ACCENTS.length].border
                  : 'border-[#FFF3E3]/16'
              }`}
            >
              {/* Washi tape top accent */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-24 h-5 ${
                  TAPES[index % TAPES.length]
                } border border-[#FFF3E3]/18 -rotate-2`}
              />

              {current.kind === 'intro' && (
                <div className="my-auto text-center">
                  <p className="text-[11px] uppercase tracking-[0.28em] text-champagne font-medium mb-4">
                    {giftData.editionLabel}
                  </p>
                  <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.12] text-ink mb-5">
                    Happy New Year, {giftData.recipientName}.
                  </h1>
                  <p className="text-sm sm:text-[15px] text-taupe font-normal leading-relaxed max-w-xs mx-auto mb-8">
                    {total - 1} quick flashcards made for you. Swipe left or tap next to flip through.
                  </p>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-7 py-2.5 rounded-full bg-champagne text-[#141022] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-rose transition-colors cursor-pointer"
                  >
                    Start Deck
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {current.kind === 'letter' && (
                <>
                  <div className="flex items-baseline justify-between border-b border-hairline pb-3">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-champagne font-medium">
                      Letter · {current.part}/{current.total}
                    </span>
                    <span className="font-hand text-base text-taupe">
                      {giftData.letter.date}
                    </span>
                  </div>

                  <div className="my-auto py-4">
                    {current.title && (
                      <h2 className="font-serif text-2xl sm:text-3xl font-medium leading-tight text-ink mb-5">
                        {current.title}
                      </h2>
                    )}
                    <p
                      className={`text-[15px] sm:text-base leading-[1.82] text-ink/92 ${
                        current.part === 1
                          ? 'first-letter:font-serif first-letter:text-5xl first-letter:float-left first-letter:mr-2 first-letter:leading-[0.84] first-letter:text-champagne'
                          : ''
                      }`}
                    >
                      {current.body}
                    </p>
                  </div>

                  <div className="min-h-[36px] border-t border-dashed border-hairline/80 pt-3 flex items-baseline justify-between gap-2">
                    {current.closing ? (
                      <>
                        <span className="font-hand text-xl sm:text-2xl text-champagne">
                          {current.closing}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-taupe">
                          — {current.signature}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] uppercase tracking-[0.2em] text-taupe">
                        Swipe for next note
                      </span>
                    )}
                  </div>
                </>
              )}

              {current.kind === 'memory' && (
                <>
                  <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-champagne font-medium">
                      Memory Note · 0{current.idx + 1}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-taupe">
                      {current.item.season}
                    </span>
                  </div>

                  <div className="my-auto text-center px-1">
                    <h2 className="font-hand text-4xl sm:text-[42px] text-ink leading-tight mb-5">
                      {current.item.title}
                    </h2>
                    <p className="text-[15px] sm:text-base text-taupe leading-relaxed max-w-xs mx-auto">
                      {current.item.caption}
                    </p>
                  </div>

                  <p className="text-center text-[10px] uppercase tracking-[0.22em] text-taupe/80">
                    2026 keepsake card
                  </p>
                </>
              )}

              {current.kind === 'wish' && (() => {
                const accent = WISH_ACCENTS[current.idx % WISH_ACCENTS.length];
                const open = unsealedWishes.includes(current.item.id);
                return (
                  <button
                    type="button"
                    onClick={() => toggleWish(current.item.id)}
                    className="w-full h-full flex flex-col justify-between text-left cursor-pointer focus:outline-none"
                  >
                    <div className="flex items-center justify-between w-full border-b border-hairline pb-3">
                      <span className={`font-hand text-2xl ${accent.text}`}>
                        Wish #{current.item.number}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-taupe">
                        {open ? 'Unsealed' : 'Sealed'}
                      </span>
                    </div>

                    <div className="my-auto text-center px-1">
                      <h2 className="font-hand text-4xl text-ink mb-4">
                        {current.item.title}
                      </h2>
                      {open ? (
                        <motion.p
                          initial={{ opacity: 0, scale: 0.94, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="text-[15px] sm:text-base text-ink/90 leading-relaxed max-w-xs mx-auto"
                        >
                          {current.item.message}
                        </motion.p>
                      ) : (
                        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-dashed border-[#FFF3E3]/30 text-xs uppercase tracking-[0.2em] text-champagne">
                          <Sparkles className={`w-3.5 h-3.5 ${accent.text}`} />
                          {current.item.prompt}
                        </div>
                      )}
                    </div>

                    <p className="text-center text-[10px] uppercase tracking-[0.22em] text-taupe/80">
                      {open ? 'Wish saved for 2027' : 'Tap anywhere on card'}
                    </p>
                  </button>
                );
              })()}

              {current.kind === 'gift' && (
                <>
                  <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-champagne font-medium">
                      {giftData.voucher.eyebrow}
                    </span>
                    <Gem className="w-4 h-4 text-[#7EB8A6]" />
                  </div>

                  <div className="my-auto text-center px-1">
                    {!giftRevealed ? (
                      <>
                        <div className="w-12 h-12 mx-auto mb-5 rounded-full border border-champagne/50 bg-champagne-soft/80 flex items-center justify-center text-champagne">
                          <Gem className="w-5 h-5 stroke-[1.6]" />
                        </div>
                        <h2 className="font-serif text-3xl text-ink mb-3">
                          {giftData.voucher.passTitle}
                        </h2>
                        <p className="text-sm text-taupe leading-relaxed max-w-xs mx-auto mb-7">
                          One small 2027 gift waiting inside. Tap below to reveal it.
                        </p>
                        <button
                          type="button"
                          onClick={handleRevealGift}
                          className="min-h-[46px] px-8 py-3 rounded-full bg-champagne text-[#141022] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-rose transition-colors cursor-pointer"
                        >
                          {giftData.voucher.ctaUnseal}
                        </button>
                      </>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p className="text-[10px] uppercase tracking-[0.24em] text-rose font-medium mb-3">
                          {giftData.voucher.ctaClaimed}
                        </p>
                        <h2 className="font-serif text-2xl sm:text-3xl text-ink leading-snug mb-3">
                          {giftData.voucher.giftHeadline}
                        </h2>
                        <p className="text-sm text-taupe leading-relaxed max-w-xs mx-auto mb-6">
                          {giftData.voucher.giftDescription}
                        </p>
                        <div className="inline-flex items-center gap-3 rounded-xl border border-dashed border-champagne/65 bg-champagne-soft/60 px-4 py-2.5">
                          <span className="text-xs uppercase tracking-[0.18em] text-ink font-semibold tabular-nums">
                            {giftData.voucher.redeemCode}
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
                            Copied — send with your MLBB ID!
                          </p>
                        )}
                      </motion.div>
                    )}
                  </div>

                  <p className="text-center font-serif italic text-xs text-taupe">
                    Made for 2027 · {giftData.senderName}
                  </p>
                </>
              )}
            </motion.article>
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom flashcard navigation & progress bar */}
      <footer className="px-5 sm:px-8 py-4 shrink-0 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          aria-label="Previous card"
          className="w-11 h-11 rounded-full bg-[#171326]/86 border border-[#FFF3E3]/16 flex items-center justify-center text-ink disabled:opacity-35 hover:border-champagne/70 transition-colors cursor-pointer disabled:cursor-default"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div
          role="tablist"
          aria-label="Flashcard progress"
          className="flex items-center gap-1.5"
        >
          {cards.map((card, i) => (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Card ${i + 1}: ${card.section}`}
              onClick={() => jumpTo(i)}
              className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                i === index
                  ? 'w-6 bg-champagne'
                  : i < index
                  ? 'w-1.5 bg-rose/80'
                  : 'w-1.5 bg-[#FFF3E3]/30 hover:bg-[#FFF3E3]/55'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => go(1)}
          disabled={index === total - 1}
          aria-label="Next card"
          className="w-11 h-11 rounded-full bg-champagne text-[#141022] flex items-center justify-center disabled:opacity-35 hover:bg-rose transition-colors cursor-pointer disabled:cursor-default"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </footer>
    </motion.div>
  );
}
