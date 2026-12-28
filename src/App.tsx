import { useCallback, useEffect, useRef, useState } from 'react';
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

function isPreviewAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('preview') === '1';
}

export function App() {
  const [isLocked, setIsLocked] = useState<boolean>(() => isBeforeUnlock());
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  const [exitedFullscreen, setExitedFullscreen] = useState(false);
  const [previewAllowed] = useState<boolean>(() => isPreviewAllowed());
  const hadFullscreenRef = useRef(false);

  const requestFs = useCallback((): Promise<boolean> => {
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
    };
    if (document.fullscreenElement || doc.webkitFullscreenElement) {
      return Promise.resolve(true);
    }
    if (el.requestFullscreen) {
      return el
        .requestFullscreen({ navigationUI: 'hide' })
        .then(() => true)
        .catch(() =>
          // Retry without navigationUI option for older mobile WebViews
          el
            .requestFullscreen()
            .then(() => true)
            .catch(() => false)
        );
    }
    if (el.webkitRequestFullscreen) {
      return Promise.resolve(el.webkitRequestFullscreen())
        .then(() => true)
        .catch(() => false);
    }
    return Promise.resolve(false);
  }, []);

  // Enter fullscreen on first gesture and blank the screen if the user exits afterward
  useEffect(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
    };

    const removeGestureListeners = () => {
      window.removeEventListener('click', tryFullscreen);
      window.removeEventListener('touchend', tryFullscreen);
    };

    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
      if (active) {
        hadFullscreenRef.current = true;
        setExitedFullscreen(false);
        removeGestureListeners();
      } else if (hadFullscreenRef.current) {
        setExitedFullscreen(true);
      }
    };

    const tryFullscreen = () => {
      if (hadFullscreenRef.current) {
        removeGestureListeners();
        return;
      }
      requestFs().then((ok) => {
        if (ok) {
          hadFullscreenRef.current = true;
          setExitedFullscreen(false);
          removeGestureListeners();
        }
      });
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    window.addEventListener('click', tryFullscreen);
    window.addEventListener('touchend', tryFullscreen, { passive: true });
    tryFullscreen();
    return () => {
      removeGestureListeners();
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, [requestFs]);

  const handleReturnFullscreen = () => {
    sound.unlock();
    sound.playClick();
    requestFs().then((ok) => {
      if (ok) {
        hadFullscreenRef.current = true;
        setExitedFullscreen(false);
      } else {
        // Avoid trapping users if browser blocks re-entering fullscreen
        setExitedFullscreen(false);
      }
    });
  };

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
            onPreview={
              previewAllowed
                ? () => {
                    sound.unlock();
                    sound.playCoverOpen();
                    setIsPreviewing(true);
                  }
                : undefined
            }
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
            isPaused={exitedFullscreen}
            onRewrap={handleRewrap}
            onBackToSeal={handleBackToSeal}
          />
        )}
      </AnimatePresence>
      </div>

      {exitedFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Return to fullscreen"
          className="fixed inset-0 z-50 bg-[#141022] flex items-center justify-center p-6"
        >
          <button
            type="button"
            onClick={handleReturnFullscreen}
            className="min-h-[48px] px-7 py-3 rounded-[4px] bg-champagne text-[#141022] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne transition-colors cursor-pointer"
          >
            Back to fullscreen
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
