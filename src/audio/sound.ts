export type AmbienceMode = 'seal' | 'island' | 'off';

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

// Note lookup (C major / A minor, warm dusk anime-lofi palette)
const N = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5,
} as const;

interface SongBar {
  bass: number;
  chord: number[];
  // [beatOffset (0..4), freq, durBeats, velocity]
  melody: Array<[number, number, number, number]>;
}

// 16-bar nostalgic dusk song (IV - V - iii - vi - ii - V - I phrasing)
const ISLAND_SONG: SongBar[] = [
  // Section A — gentle twilight verse
  { bass: N.F3, chord: [N.A3, N.C4, N.E4, N.G4], melody: [[0.5, N.E5, 1.5, 0.9], [2.5, N.C5, 1.0, 0.72], [3.5, N.G5, 0.9, 0.65]] },
  { bass: N.G3, chord: [N.B3, N.D4, N.E4, N.A4], melody: [[0.0, N.E5, 1.5, 0.85], [2.0, N.D5, 1.8, 0.76]] },
  { bass: N.E3, chord: [N.G3, N.B3, N.D4, N.G4], melody: [[0.5, N.D5, 1.2, 0.82], [2.0, N.B4, 1.0, 0.68], [3.0, N.E5, 1.1, 0.74]] },
  { bass: N.A3, chord: [N.C4, N.E4, N.G4], melody: [[0.0, N.C5, 1.2, 0.78], [1.5, N.D5, 0.8, 0.65], [2.5, N.E5, 1.6, 0.82]] },
  { bass: N.D3, chord: [N.F3, N.A3, N.C4, N.E4], melody: [[0.0, N.F5, 1.5, 0.88], [2.0, N.E5, 0.9, 0.7], [3.0, N.C5, 1.1, 0.66]] },
  { bass: N.G3, chord: [N.B3, N.D4, N.E4], melody: [[0.0, N.D5, 1.0, 0.78], [1.5, N.E5, 1.0, 0.72], [2.5, N.G5, 1.6, 0.86]] },
  { bass: N.C3, chord: [N.E3, N.G3, N.B3, N.D4], melody: [[0.0, N.G5, 1.8, 0.84], [2.5, N.E5, 1.3, 0.68]] },
  { bass: N.C3, chord: [N.E3, N.G3, N.B3, N.D4], melody: [[1.0, N.D5, 1.2, 0.62], [2.5, N.E5, 1.6, 0.66]] },

  // Section B — warm chorus lift
  { bass: N.F3, chord: [N.A3, N.C4, N.E4, N.G4], melody: [[0.0, N.A5, 1.5, 0.92], [2.0, N.G5, 1.0, 0.76], [3.0, N.E5, 1.2, 0.74]] },
  { bass: N.G3, chord: [N.B3, N.D4, N.E4, N.A4], melody: [[0.0, N.G5, 1.2, 0.84], [1.5, N.A5, 0.9, 0.72], [2.5, N.G5, 1.4, 0.78]] },
  { bass: N.A3, chord: [N.C4, N.E4, N.G4, N.B4], melody: [[0.0, N.E5, 1.5, 0.82], [2.0, N.D5, 1.0, 0.68], [3.0, N.C5, 1.1, 0.66]] },
  { bass: N.E3, chord: [N.G3, N.B3, N.D4], melody: [[0.5, N.E5, 1.3, 0.76], [2.0, N.G5, 1.8, 0.8]] },
  { bass: N.F3, chord: [N.A3, N.C4, N.E4], melody: [[0.0, N.C5, 0.9, 0.72], [1.0, N.E5, 0.9, 0.76], [2.0, N.G5, 1.0, 0.82], [3.0, N.A5, 1.1, 0.86]] },
  { bass: N.G3, chord: [N.B3, N.D4, N.E4], melody: [[0.0, N.G5, 1.5, 0.8], [2.0, N.E5, 1.0, 0.68], [3.0, N.D5, 1.1, 0.64]] },
  { bass: N.C3, chord: [N.E3, N.G3, N.B3, N.D4], melody: [[0.0, N.E5, 1.5, 0.78], [2.0, N.G5, 1.6, 0.74]] },
  { bass: N.C3, chord: [N.E3, N.G3, N.B3, N.D4], melody: [[0.5, N.C6, 2.2, 0.58]] },
];

// Quiet 4-bar music-box loop while envelope waits for midnight
const SEAL_SONG: SongBar[] = [
  { bass: N.F3, chord: [N.A3, N.C4, N.E4], melody: [[0.5, N.E5, 1.8, 0.62], [2.5, N.C5, 1.5, 0.52]] },
  { bass: N.D3, chord: [N.F3, N.A3, N.C4, N.E4], melody: [[1.0, N.A4, 1.8, 0.56], [3.0, N.C5, 1.2, 0.5]] },
  { bass: N.G3, chord: [N.B3, N.D4, N.E4], melody: [[0.5, N.D5, 1.8, 0.58], [2.5, N.E5, 1.5, 0.52]] },
  { bass: N.C3, chord: [N.E3, N.G3, N.B3, N.D4], melody: [[0.5, N.G5, 2.4, 0.56]] },
];

const WISH_CHIMES = [N.C5, N.D5, N.E5, N.G5];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private melodyBus: GainNode | null = null;
  private echoIn: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private rainGain: GainNode | null = null;
  private rainSrc: AudioBufferSourceNode | null = null;
  private rainLfo: OscillatorNode | null = null;

  private muted = false;
  private unlocked = false;
  private reading = false;
  private mode: AmbienceMode = 'off';
  private barIdx = 0;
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
          this.master.gain.setTargetAtTime(0.5, now, 0.18);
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

      // Gentle warm master tilt + soft limiter
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 3200;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 24;
      comp.ratio.value = 4;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.5;

      // Separate melody bus so reading mode ducks lead notes gently without muting rain/chords
      const melodyBus = ctx.createGain();
      melodyBus.gain.value = this.reading ? 0.58 : 1.0;

      // Warm ping-like stereo-feel feedback delay (zero ConvolverNode cost on mobile)
      const echoIn = ctx.createGain();
      echoIn.gain.value = 0.4;
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.38;
      const fb = ctx.createGain();
      fb.gain.value = 0.32;
      const echoTone = ctx.createBiquadFilter();
      echoTone.type = 'lowpass';
      echoTone.frequency.value = 1400;

      echoIn.connect(delay);
      delay.connect(echoTone);
      echoTone.connect(fb);
      fb.connect(delay);
      echoTone.connect(master);

      melodyBus.connect(master);
      melodyBus.connect(echoIn);

      master.connect(tone);
      tone.connect(comp);
      comp.connect(ctx.destination);

      this.master = master;
      this.melodyBus = melodyBus;
      this.echoIn = echoIn;

      // Shared mono soft pink-ish noise buffer (2.0s) for rain bed, paper, silk cord
      const len = Math.floor(ctx.sampleRate * 2.0);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + w * 0.055;
        b1 = 0.94 * b1 + w * 0.1;
        b2 = 0.8 * b2 + w * 0.18;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 1.45));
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
        this.master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.08);
        this.syncAmbience();
        this.playClick();
      } else {
        this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        this.stopScheduler();
        if (this.rainGain) {
          this.rainGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        }
      }
    }
    this.emit();
    return this.muted;
  }

  setAmbience(mode: AmbienceMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.barIdx = 0;
    this.syncAmbience();
  }

  /** Soften melody bus gently while reading cards or the letter */
  setReading(active: boolean): void {
    if (this.reading === active) return;
    this.reading = active;
    if (this.ctx && this.melodyBus) {
      this.melodyBus.gain.setTargetAtTime(active ? 0.56 : 1.0, this.ctx.currentTime, 0.45);
    }
  }

  private stopScheduler(): void {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    this.noteTimers.forEach((id) => window.clearTimeout(id));
    this.noteTimers = [];
  }

  private ensureRainBed(active: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuf) return;

    if (!this.rainGain && active) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      // Gentle drizzle shimmer filter (softer than wind, sits cleanly behind music)
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 420;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2100;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 280;
      lfo.connect(lfoDepth);
      lfoDepth.connect(lp.frequency);

      const g = ctx.createGain();
      g.gain.value = 0;

      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(this.master);

      src.start();
      lfo.start();
      this.rainSrc = src;
      this.rainLfo = lfo;
      this.rainGain = g;
    }

    if (this.rainGain) {
      const target = active && !this.muted && this.unlocked ? 0.038 : 0;
      this.rainGain.gain.setTargetAtTime(target, ctx.currentTime, 0.85);
    }
  }

  private syncAmbience(): void {
    this.stopScheduler();
    const ctx = this.ctx;
    if (!ctx || !this.unlocked || this.muted || this.mode === 'off' || document.hidden) {
      this.ensureRainBed(false);
      return;
    }

    const isIsland = this.mode === 'island';
    this.ensureRainBed(isIsland);

    const song = isIsland ? ISLAND_SONG : SEAL_SONG;
    const beatSec = isIsland ? 60 / 76 : 60 / 64; // 76 BPM dusk lofi / 64 BPM lullaby
    const barMs = Math.round(beatSec * 4 * 1000);

    const scheduleBar = () => {
      if (!this.ctx || !this.unlocked || this.muted || this.mode === 'off' || document.hidden) {
        return;
      }
      const bar = song[this.barIdx % song.length];
      this.barIdx = (this.barIdx + 1) % song.length;
      const barDur = beatSec * 4;

      // 1. Warm sub-bass root anchor
      this.playBassTone(bar.bass, barDur * 0.96, isIsland ? 0.075 : 0.048);

      // 2. Gently strummed felt Rhodes chord
      bar.chord.forEach((f, idx) => {
        this.playFeltChordTone(f, barDur * 1.05, isIsland ? 0.034 : 0.022, idx * 0.035);
      });

      // 3. Soft wordless airy vocal ("ooo/ahh") breath pad on island bars
      if (isIsland) {
        const vocalRoot = bar.chord[0] * 2;
        this.playVocalPad(vocalRoot, barDur * 1.1, 0.017);
        if (bar.chord[2]) {
          this.playVocalPad(bar.chord[2], barDur * 1.1, 0.012);
        }
      }

      // 4. Composed celesta / music-box melody phrasing
      for (const [beatOff, freq, durBeats, vel] of bar.melody) {
        const delayMs = Math.max(0, Math.round(beatOff * beatSec * 1000));
        const t = window.setTimeout(() => {
          if (this.mode === 'off' || this.muted || document.hidden) return;
          this.playCelestaNote(
            freq,
            (isIsland ? 0.056 : 0.038) * vel,
            durBeats * beatSec * 1.45
          );
        }, delayMs);
        this.noteTimers.push(t);
      }

      this.loopTimer = window.setTimeout(scheduleBar, barMs);
    };

    scheduleBar();
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.unlocked) return null;
    const ctx = this.ctx;
    if (!ctx || !this.master || ctx.state !== 'running') return null;
    return ctx;
  }

  private playBassTone(freq: number, dur: number, peak: number): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  /** Warm Rhodes / felt-piano tone with subtle gentle tine attack */
  private playFeltChordTone(freq: number, dur: number, peak: number, offset = 0): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime + offset;

    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    // Tiny pitch drift for analog tape warmth
    osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(freq * 3.8, now);
    filt.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.6), now + dur * 0.7);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    if (this.echoIn) g.connect(this.echoIn);

    osc.start(now);
    osc.stop(now + dur + 0.06);
  }

  /** Airy wordless "ooo/ahh" choir formant pad for soft vocal warmth without distracting words */
  private playVocalPad(freq: number, dur: number, peak: number): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const f1 = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime((Math.random() - 0.5) * 10, now);

    // Formant sweep gently breathing between "oo" (~360 Hz) and "ah" (~640 Hz)
    f1.type = 'bandpass';
    f1.Q.value = 3.2;
    f1.frequency.setValueAtTime(360, now);
    f1.frequency.linearRampToValueAtTime(620, now + dur * 0.48);
    f1.frequency.linearRampToValueAtTime(380, now + dur);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + dur * 0.34);
    g.gain.linearRampToValueAtTime(peak * 0.72, now + dur * 0.68);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(f1);
    f1.connect(g);
    g.connect(this.master);
    if (this.echoIn) g.connect(this.echoIn);

    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  /** Delicate celesta / music-box note routed through the duckable melody bus */
  private playCelestaNote(freq: number, peak: number, dur = 2.0, whenOffset = 0, useMaster = false): void {
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime + whenOffset;
    const target = useMaster || !this.melodyBus ? this.master : this.melodyBus;

    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const g = ctx.createGain();
    const og = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 2, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.4, dur));

    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(peak * 0.22, now + 0.008);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(g);
    over.connect(og);
    og.connect(g);
    g.connect(target);
    if (useMaster && this.echoIn) g.connect(this.echoIn);

    osc.start(now);
    over.start(now);
    osc.stop(now + Math.max(0.45, dur + 0.05));
    over.stop(now + 0.48);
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
    this.playCelestaNote(N.D5, 0.06, 1.8, 0.08, true);
    this.playCelestaNote(N.A5, 0.052, 1.8, 0.24, true);
  }

  /** Washi gatefold doors sliding open onto the dusk island */
  playGatefoldOpen(): void {
    this.playNoiseSweep(240, 780, 0.9, 0.14, 0.85);
    const bloom = [N.F4, N.A4, N.C5, N.E5, N.G5];
    bloom.forEach((f, i) => {
      this.playCelestaNote(f, 0.068, 2.2, 0.12 + i * 0.11, true);
    });
  }

  /** Opening the cover note sheet into the kinetic edit */
  playCoverOpen(): void {
    this.playNoiseSweep(600, 1750, 0.16, 0.095, 1.4);
    this.playCelestaNote(N.G5, 0.075, 1.8, 0.02, true);
    this.playCelestaNote(N.C6, 0.082, 2.2, 0.11, true);
  }

  /** Transition cue per kinetic beat (subtle page brush + harmonic accent) */
  playSceneTransition(sceneIndex: number): void {
    if (sceneIndex === 0) {
      this.playCelestaNote(N.C5, 0.052, 1.6, 0.06, true);
      return;
    }
    this.playNoiseSweep(520, 1280, 0.13, 0.052, 1.5);
    if (sceneIndex >= 5 && sceneIndex <= 8) {
      this.playCelestaNote(WISH_CHIMES[sceneIndex - 5], 0.062, 1.7, 0.04, true);
    } else if (sceneIndex === 9) {
      this.playNoiseSweep(320, 760, 0.28, 0.075, 0.9);
      this.playCelestaNote(N.A4, 0.048, 1.8, 0.08, true);
    } else if (sceneIndex === 10) {
      this.playCelestaNote(N.E5, 0.056, 1.8, 0.04, true);
      this.playCelestaNote(N.G5, 0.06, 2.1, 0.14, true);
    }
  }

  /** Split-flap odometer digit rolling 6 -> 7 */
  playOdometerFlip(): void {
    this.playNoiseSweep(1300, 480, 0.055, 0.09, 2.2);
    this.playCelestaNote(N.G5, 0.054, 1.5, 0.03, true);
  }

  /** Flipping a keepsake memory card */
  playCardFlip(opening: boolean): void {
    this.playNoiseSweep(opening ? 700 : 1200, opening ? 1900 : 620, 0.12, 0.095, 1.8);
    this.playCelestaNote(opening ? N.E5 : N.C5, 0.052, 1.4, 0.02, true);
  }

  /** Advancing to next paragraph in letter */
  playPageTurn(): void {
    this.playNoiseSweep(480, 1450, 0.2, 0.085, 1.3);
    this.playCelestaNote(N.D5, 0.048, 1.6, 0.05, true);
  }

  /** Finale gift reveal + confetti sparkle cascade */
  playGiftReveal(): void {
    this.playNoiseSweep(280, 2200, 0.22, 0.15, 0.9);
    const sparkle = [N.C5, N.E5, N.G5, N.B5, N.C6, 1318.51];
    sparkle.forEach((f, i) => {
      this.playCelestaNote(f, 0.082, 2.3, i * 0.075, true);
    });
  }

  destroy(): void {
    this.stopScheduler();
    try {
      this.rainSrc?.stop();
      this.rainLfo?.stop();
    } catch {
      // ignore already stopped
    }
    this.ctx?.close().catch(() => {});
  }
}

export const sound = new SoundEngine();
