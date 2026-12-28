import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { sound } from '../audio/sound';

interface SoundToggleProps {
  tone?: 'dark' | 'light';
}

export function SoundToggle({ tone = 'light' }: SoundToggleProps) {
  const muted = useSyncExternalStore(sound.subscribe, sound.isMuted, sound.isMuted);
  const color =
    tone === 'dark'
      ? 'text-[#D5BFC8] hover:text-[#F6EFE2] focus-visible:outline-[#D9B06C]'
      : 'text-champagne hover:text-ink focus-visible:outline-champagne';

  return (
    <button
      type="button"
      onClick={() => sound.toggleMute()}
      aria-label={muted ? 'Unmute sound' : 'Mute sound'}
      aria-pressed={muted}
      className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg focus-visible:outline-2 transition-colors cursor-pointer ${color}`}
    >
      {muted ? (
        <VolumeX className="w-4 h-4" aria-hidden="true" />
      ) : (
        <Volume2 className="w-4 h-4" aria-hidden="true" />
      )}
    </button>
  );
}
