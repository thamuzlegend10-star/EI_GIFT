import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { giftData } from './data/giftData';
import { MagicCircleCountdown } from './components/MagicCircleCountdown';
import { GiftBoxStage } from './components/GiftBoxStage';
import { FlashcardDeck } from './components/FlashcardDeck';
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
          <FlashcardDeck
            key="keepsake"
            isPreviewing={isPreviewing}
            onRewrap={handleRewrap}
            onBackToSeal={handleBackToSeal}
          />
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
