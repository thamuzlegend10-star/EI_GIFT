export type AmbienceMode = 'seal' | 'island' | 'off';

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

// Warm major-pentatonic / maj9 dusk palette (sweet, nostalgic, never eerie)
const SEAL_CHORDS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [146.83, 220.0, 261.63, 329.63], // Dm9
  [196.0, 246.94, 293.66, 392.0], // G6
  [130.81, 196.0, 246.94, 293.66], // Cmaj9
];

const ISLAND_CHORDS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 220.0, 261.63, 329.63], // Dm9
  [130.81, 196.0, 246.94, 329.63], // Cmaj7
];

const MELODY_NOTES = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
];

const WISH_CHIMES = [523.25, 587.33, 659.25, 783.99];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private echoIn: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private breezeGain: GainNode | null = null;
  private breezeSrc: AudioBufferSourceNode | null = null;
  private breezeLfo: OscillatorNode | null = null;

  private muted = false;
  private unlocked = false;
  private mode: AmbienceMode = 'off';
  private chordIdx = 0;
  private loopTimer: number | null = null;
  private noteTimers: number[] = [];
  private listeners = new Set<() => void>();

  constructor() {
    try {
      this.muted = window.localStorage.getItem('ei_gift_muted') === '1';
    } catch {
      this.muted = false;
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx || !this.master) return;
        const now = this.ctx.currentTime;
        if (document.hidden) {
          this.stopScheduler();
          this.master.gain.setTargetAtTime(0, now, 0.12);
        } else if (!this.muted && this.unlocked) {
          this.master.gain.setTargetAtTime(0.46, now, 0.18);
          this.syncAmbience();
        }
      });
    }
  }

  subscribe = (cb: () => void): (() => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };

  isMuted = (): boolean => this.muted;

  private emit() {
    this.listeners.forEach((cb) => cb());
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as AudioWindow).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();
      this.ctx = ctx;

      // Gentle master chain: low-pass warm tilt -> limiter -> output
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 3400;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 24;
      comp.ratio.value = 4;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.46;

      // Lightweight warm feedback delay (zero ConvolverNode cost on mobile)
      const echoIn = ctx.createGain();
      echoIn.gain.value = 0.42;
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const echoTone = ctx.createBiquadFilter();
      echoTone.type = 'lowpass';
      echoTone.frequency.value = 1450;

      echoIn.connect(delay);
      delay.connect(echoTone);
      echoTone.connect(fb);
      fb.connect(delay);
      echoTone.connect(master);

      master.connect(tone);
      tone.connect(comp);
      comp.connect(ctx.destination);

      this.master = master;
      this.echoIn = echoIn;

      // Shared mono soft noise buffer (1.6s) for paper, silk cord, breeze
      const len = Math.floor(ctx.sampleRate * 1.6);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + w * 0.06;
        b1 = 0.92 * b1 + w * 0.14;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + w * 0.22) * 1.4));
      }
      this.noiseBuf = buf;
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.syncAmbience();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem('ei_gift_muted', this.muted ? '1' : '0');
    } catch {
      // ignore private storage blocks
    }
    const ctx = this.ensureContext();
    if (ctx && this.master) {
      if (!this.muted) {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        this.unlocked = true;
        this.master.gain.setTargetAtTime(0.46, ctx.currentTime, 0.08);
        this.syncAmbience();
        this.playClick();
      } else {
        this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        this.stopScheduler();
        if (this.breezeGain) {
          this.breezeGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        }
      }
    }
    this.emit();
    return this.muted;
  }

  setAmbience(mode: AmbienceMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.chordIdx = 0;
    this.syncAmbience();
  }

  private stopScheduler(): void {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    this.noteTimers.forEach((id) => window.clearTimeout(id));
    this.noteTimers = [];
  }

  private ensureBreeze(active: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuf) return;

    if (!this.breezeGain && active) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 300;
      filter.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.075;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 115;
      lfo.connect(lfoDepth);
      lfoDepth.connect(filter.frequency);

      const g = ctx.createGain();
      g.gain.value = 0;

      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);

      src.start();
      lfo.start();
      this.breezeSrc = src;
      this.breezeLfo = lfo;
      this.breezeGain = g;
    }

    if (this.breezeGain) {
      const target = active && !this.muted && this.unlocked ? 0.048 : 0;
      this.breezeGain.gain.setTargetAtTime(target, ctx.currentTime, 0.7);
    }
  }

  private syncAmbience(): void {
    this.stopScheduler();
    const ctx = this.ctx;
    if (!ctx || !this.unlocked || this.muted || this.mode === 'off' || document.hidden) {
      this.ensureBreeze(false);
      return;
    }

    this.ensureBreeze(this.mode === 'island');

    const tick = () => {
      if (!this.ctx || !this.unlocked || this.muted || this.mode === 'off' || document.hidden) {
        return;
      }
      const isIsland = this.mode === 'island';
      const chords = isIsland ? ISLAND_CHORDS : SEAL_CHORDS;
      const chord = chords[this.chordIdx % chords.length];
      this.chordIdx = (this.chordIdx + 1) % chords.length;

      // Soft swelling warm pad chord
      const padDur = isIsland ? 5.2 : 5.8;
      const padVol = isIsland ? 0.022 : 0.015;
      chord.forEach((f) => {
        this.playPadTone(f, padDur, padVol);
      });

      // Gentle sparse music box & koto plucks drifting over the chord
      const count = isIsland ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const delayMs = 350 + i * (isIsland ? 1200 : 1900) + Math.random() * 480;
        const note = MELODY_NOTES[(this.chordIdx * 2 + i * 2 + Math.floor(Math.random() * 2)) % MELODY_NOTES.length];
        const t = window.setTimeout(() => {
          if (this.mode === 'off' || this.muted || document.hidden) return;
          this.playMusicBoxNote(note, isIsland ? 0.052 : 0.036, i % 2 === 1 && isIsland);
        }, delayMs);
        this.noteTimers.push(t);
      }

      this.loopTimer = window.setTimeout(tick, isIsland ? 4400 : 5200);
    };

    tick();
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.unlocked) return null;
    const ctx = this.ctx;
    if (!ctx || !this.master || ctx.state !== 'running') return null;
    return ctx;
  }

  private playPadTone(freq: number, dur: number, peak: number): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 1.4);
    g.gain.linearRampToValueAtTime(peak * 0.65, now + dur - 1.5);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(g);
    g.connect(this.master);
    if (this.echoIn) g.connect(this.echoIn);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  private playMusicBoxNote(freq: number, peak: number, isKoto = false, whenOffset = 0): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime + whenOffset;
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const g = ctx.createGain();
    const og = ctx.createGain();

    osc.type = isKoto ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * (isKoto ? 2 : 3), now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isKoto ? 1.85 : 2.5));

    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(peak * (isKoto ? 0.25 : 0.16), now + 0.008);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(g);
    over.connect(og);
    og.connect(g);
    g.connect(this.master);
    if (this.echoIn) g.connect(this.echoIn);

    osc.start(now);
    over.start(now);
    osc.stop(now + 2.6);
    over.stop(now + 0.45);
  }

  private playNoiseSweep(
    startFreq: number,
    endFreq: number,
    dur: number,
    peak: number,
    q = 1.2
  ): void {
    const ctx = this.ready();
    if (!ctx || !this.master || !this.noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + dur * 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now, Math.random() * 0.4, dur + 0.04);
  }

  // --- Action Sound Effects ---

  /** Quiet tactile click for UI buttons */
  playClick(): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Hanko stamp pressing softly into wax/paper */
  playStampPress(): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.18);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.26);
    this.playNoiseSweep(1600, 620, 0.06, 0.08, 2.0);
  }

  /** Silk mizuhiki cord drawing apart */
  playCordUntie(): void {
    this.playNoiseSweep(950, 2600, 0.65, 0.075, 2.4);
    this.playMusicBoxNote(587.33, 0.065, true, 0.08);
    this.playMusicBoxNote(880.0, 0.055, true, 0.24);
  }

  /** Washi gatefold doors sliding open onto the dusk island */
  playGatefoldOpen(): void {
    this.playNoiseSweep(240, 780, 0.9, 0.14, 0.85);
    const bloom = [349.23, 440.0, 523.25, 659.25, 783.99];
    bloom.forEach((f, i) => {
      this.playMusicBoxNote(f, 0.072, i % 2 === 0, 0.12 + i * 0.11);
    });
  }

  /** Opening the cover note sheet into the kinetic edit */
  playCoverOpen(): void {
    this.playNoiseSweep(600, 1750, 0.16, 0.095, 1.4);
    this.playMusicBoxNote(783.99, 0.08, false, 0.02);
    this.playMusicBoxNote(1046.5, 0.09, false, 0.11);
  }

  /** Transition cue per kinetic beat (subtle page brush + harmonic accent) */
  playSceneTransition(sceneIndex: number): void {
    if (sceneIndex === 0) {
      this.playMusicBoxNote(523.25, 0.055, false, 0.06);
      return;
    }
    this.playNoiseSweep(520, 1280, 0.13, 0.052, 1.5);
    if (sceneIndex >= 5 && sceneIndex <= 8) {
      // Wishes 01..04 ascend gently up the pentatonic scale
      this.playMusicBoxNote(WISH_CHIMES[sceneIndex - 5], 0.065, false, 0.04);
    } else if (sceneIndex === 9) {
      // Letter sheet settling gently
      this.playNoiseSweep(320, 760, 0.28, 0.075, 0.9);
      this.playMusicBoxNote(440.0, 0.05, true, 0.08);
    } else if (sceneIndex === 10) {
      // Finale receipt arrival
      this.playMusicBoxNote(659.25, 0.06, false, 0.04);
      this.playMusicBoxNote(783.99, 0.065, false, 0.14);
    }
  }

  /** Split-flap odometer digit rolling 6 -> 7 */
  playOdometerFlip(): void {
    this.playNoiseSweep(1300, 480, 0.055, 0.09, 2.2);
    this.playMusicBoxNote(783.99, 0.058, true, 0.03);
  }

  /** Flipping a keepsake memory card */
  playCardFlip(opening: boolean): void {
    this.playNoiseSweep(opening ? 700 : 1200, opening ? 1900 : 620, 0.12, 0.095, 1.8);
    this.playMusicBoxNote(opening ? 659.25 : 523.25, 0.055, true, 0.02);
  }

  /** Advancing to next paragraph in letter */
  playPageTurn(): void {
    this.playNoiseSweep(480, 1450, 0.2, 0.085, 1.3);
    this.playMusicBoxNote(587.33, 0.05, false, 0.05);
  }

  /** Finale gift reveal + confetti sparkle cascade */
  playGiftReveal(): void {
    // Soft confetti pop
    this.playNoiseSweep(280, 2200, 0.22, 0.15, 0.9);
    const sparkle = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    sparkle.forEach((f, i) => {
      this.playMusicBoxNote(f, 0.088, i < 2, i * 0.075);
    });
  }

  destroy(): void {
    this.stopScheduler();
    try {
      this.breezeSrc?.stop();
      this.breezeLfo?.stop();
    } catch {
      // ignore already stopped
    }
    this.ctx?.close().catch(() => {});
  }
}

export const sound = new SoundEngine();
