import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { giftData } from './data/giftData';
import { MagicCircleCountdown } from './components/MagicCircleCountdown';
import { GiftBoxStage } from './components/GiftBoxStage';
import { ChapterLetter } from './components/ChapterLetter';
import { ChapterMemories } from './components/ChapterMemories';
import { ChapterWishes } from './components/ChapterWishes';
import { ChapterVoucher } from './components/ChapterVoucher';
import { IslandBackdrop } from './components/IslandBackdrop';

function isBeforeUnlock(): boolean {
  if (!giftData.enableNewYearLock) return false;
  return Date.now() < new Date(giftData.unlockDateIso).getTime();
}

export function App() {
  const [isLocked, setIsLocked] = useState<boolean>(() => isBeforeUnlock());
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isOpened, setIsOpened] = useState(false);

  // Enter fullscreen automatically on mount when allowed, or on first valid mobile/desktop gesture
  useEffect(() => {
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
    };
    let entered = false;

    const cleanup = () => {
      window.removeEventListener('click', tryFullscreen);
      window.removeEventListener('touchend', tryFullscreen);
      document.removeEventListener('fullscreenchange', onFsChange);
    };

    const onFsChange = () => {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        entered = true;
        cleanup();
      }
    };

    const tryFullscreen = () => {
      if (entered || document.fullscreenElement || doc.webkitFullscreenElement) {
        cleanup();
        return;
      }
      if (el.requestFullscreen) {
        el.requestFullscreen({ navigationUI: 'hide' })
          .then(() => {
            entered = true;
            cleanup();
          })
          .catch(() => {
            // Retry without navigationUI option for older mobile WebViews
            el.requestFullscreen()
              .then(() => {
                entered = true;
                cleanup();
              })
              .catch(() => {});
          });
      } else if (el.webkitRequestFullscreen) {
        Promise.resolve(el.webkitRequestFullscreen())
          .then(() => {
            entered = true;
            cleanup();
          })
          .catch(() => {});
      }
    };

    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('click', tryFullscreen);
    window.addEventListener('touchend', tryFullscreen, { passive: true });
    tryFullscreen();
    return cleanup;
  }, []);

  const handleOpen = () => {
    setIsOpened(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRewrap = () => {
    setIsOpened(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToSeal = () => {
    setIsOpened(false);
    setIsPreviewing(false);
    setIsLocked(isBeforeUnlock());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sealOpen = !isLocked || isPreviewing;

  return (
    <div className={`min-h-dvh text-ink relative ${sealOpen ? 'bg-transparent' : 'bg-alabaster'}`}>
      {sealOpen && <IslandBackdrop />}
      <div className="relative z-10">
      <AnimatePresence mode="wait">
        {!sealOpen ? (
          <MagicCircleCountdown
            key="countdown"
            onUnlocked={() => {
              setIsLocked(false);
              setIsPreviewing(true);
            }}
            onPreview={() => setIsPreviewing(true)}
          />
        ) : !isOpened ? (
          <div key="cover" className="relative">
            <GiftBoxStage onOpen={handleOpen} />
            {isPreviewing && (
              <button
                type="button"
                onClick={handleBackToSeal}
                className="fixed bottom-5 right-5 z-20 px-3.5 py-2 border border-hairline bg-ivory/90 text-[10px] uppercase tracking-[0.2em] text-taupe hover:text-ink hover:border-ink/40 transition-colors cursor-pointer"
              >
                ← Back to Magic Seal
              </button>
            )}
          </div>
        ) : (
          <motion.div
            key="keepsake"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* Quiet editorial top navigation */}
            <header className="sticky top-0 z-40 bg-[#141022]/84 border-b border-[#FFF3E3]/14">
              <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
                <a
                  href="#top"
                  className="font-serif text-xl tracking-wide text-ink"
                >
                  2027
                </a>
                <nav
                  aria-label="Keepsake chapters"
                  className="flex items-center gap-5 sm:gap-8 text-[11px] uppercase tracking-[0.2em] text-taupe"
                >
                  <a
                    href="#letter"
                    className="hover:text-ink transition-colors"
                  >
                    Letter
                  </a>
                  <a
                    href="#memories"
                    className="hover:text-ink transition-colors"
                  >
                    Memories
                  </a>
                  <a
                    href="#wishes"
                    className="hover:text-ink transition-colors"
                  >
                    Wishes
                  </a>
                  <a
                    href="#gift"
                    className="hover:text-champagne text-ink font-medium transition-colors"
                  >
                    Gift
                  </a>
                </nav>
              </div>
            </header>

            <main id="top" className="px-6">
              {/* Quiet editorial intro */}
              <section className="max-w-3xl mx-auto pt-20 pb-8 text-center">
                <p className="text-[11px] uppercase tracking-[0.28em] text-champagne font-medium mb-4 drop-shadow-[0_1px_8px_rgba(0,0,0,0.6)]">
                  {giftData.editionLabel}
                </p>
                <h1 className="font-serif text-4xl sm:text-6xl font-medium leading-[1.12] tracking-[0.01em] text-ink mb-5 drop-shadow-[0_2px_16px_rgba(16,10,28,0.85)]">
                  Happy New Year, {giftData.recipientName}.
                </h1>
                <p className="text-sm sm:text-base text-ink/85 font-light max-w-md mx-auto drop-shadow-[0_1px_10px_rgba(0,0,0,0.65)]">
                  Four small chapters curated for you—take your time scrolling
                  through them.
                </p>
              </section>

              <ChapterLetter />
              <ChapterMemories />
              <ChapterWishes />
              <ChapterVoucher />
            </main>

            <footer className="border-t border-[#FFF3E3]/14 bg-[#141022]/74 mt-12 py-10 px-6">
              <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-taupe">
                <p className="font-serif italic text-sm">
                  Made with care for 2027 · {giftData.senderName}
                </p>
                <div className="flex items-center gap-6">
                  {isPreviewing && (
                    <button
                      type="button"
                      onClick={handleBackToSeal}
                      className="uppercase tracking-[0.2em] text-[11px] hover:text-ink transition-colors cursor-pointer"
                    >
                      Back to Magic Seal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRewrap}
                    className="uppercase tracking-[0.2em] text-[11px] hover:text-ink transition-colors cursor-pointer"
                  >
                    Re-wrap Keepsake
                  </button>
                </div>
              </div>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
