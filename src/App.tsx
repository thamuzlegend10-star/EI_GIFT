import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { giftData } from './data/giftData';
import { MagicCircleCountdown } from './components/MagicCircleCountdown';
import { GiftBoxStage } from './components/GiftBoxStage';
import { KineticEdit } from './components/KineticEdit';
import { IslandBackdrop } from './components/IslandBackdrop';
import { SoundToggle } from './components/SoundToggle';
import { sound } from './audio/sound';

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

  const sealOpen = !isLocked || isPreviewing;

  // Unlock Web Audio on first user interaction and sync ambience loop to stage
  useEffect(() => {
    const unlock = () => {
      sound.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchend', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchend', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    sound.setAmbience(sealOpen ? 'island' : 'seal');
  }, [sealOpen]);

  const handleOpen = () => {
    sound.unlock();
    sound.playCoverOpen();
    setIsOpened(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRewrap = () => {
    sound.unlock();
    sound.playClick();
    setIsOpened(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToSeal = () => {
    sound.unlock();
    sound.playClick();
    setIsOpened(false);
    setIsPreviewing(false);
    setIsLocked(isBeforeUnlock());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
            onPreview={() => {
              sound.unlock();
              sound.playCoverOpen();
              setIsPreviewing(true);
            }}
          />
        ) : !isOpened ? (
          <div key="cover" className="relative">
            <GiftBoxStage onOpen={handleOpen} />
            <div className="fixed bottom-5 left-5 z-20 rounded-[3px] border border-[#F6EFE2]/24 bg-[#141022]/88">
              <SoundToggle tone="dark" />
            </div>
            {isPreviewing && (
              <button
                type="button"
                onClick={handleBackToSeal}
                className="fixed bottom-5 right-5 z-20 min-h-[44px] px-4 py-2 rounded-[3px] border border-[#F6EFE2]/24 bg-[#141022]/88 text-[10px] uppercase tracking-[0.18em] text-[#D5BFC8] hover:text-[#F6EFE2] hover:border-[#D9B06C] focus-visible:outline-2 focus-visible:outline-[#D9B06C] transition-colors cursor-pointer"
              >
                Back to Seal
              </button>
            )}
          </div>
        ) : (
          <KineticEdit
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
