import { type TimeOfDay, type Weather } from './palette';

class IslandAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private chimeTimer: number | null = null;
  private enabled = false;
  private weather: Weather = 'clear';
  private time: TimeOfDay = 'noon';

  private ensure() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      // Shared soft pink-like noise buffer
      const bufSize = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
        data[i] *= 2.0;
      }

      // Layer 1: Gentle breeze & water stream bed
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'lowpass';
      this.windFilter.frequency.value = 380;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.7;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      // Layer 2: Soft pattering rain bed (active when raining)
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = buf;
      rainSrc.loop = true;
      this.rainFilter = this.ctx.createBiquadFilter();
      this.rainFilter.type = 'bandpass';
      this.rainFilter.frequency.value = 1850;
      this.rainFilter.Q.value = 0.55;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      rainSrc.connect(this.rainFilter);
      this.rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      rainSrc.start();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyMood() {
    if (!this.ctx || !this.windFilter || !this.windGain || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const isRain = this.weather === 'rain';
    const isWindy = this.weather === 'windy';
    const isSnow = this.weather === 'snow';
    this.windFilter.frequency.setTargetAtTime(
      isWindy ? 680 : isSnow ? 240 : this.time === 'night' ? 300 : 410,
      now,
      0.5
    );
    this.windGain.gain.setTargetAtTime(isWindy ? 1.0 : isSnow ? 0.45 : 0.65, now, 0.5);
    this.rainGain.gain.setTargetAtTime(isRain ? 0.68 : 0, now, 0.4);
  }

  setScene(weather: Weather, time: TimeOfDay) {
    this.weather = weather;
    this.time = time;
    if (this.enabled) this.applyMood();
  }

  private scheduleChime() {
    if (this.chimeTimer !== null) window.clearTimeout(this.chimeTimer);
    if (!this.enabled) return;
    const delay = 4200 + Math.random() * 5200;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.enabled) return;
      this.playWindChime();
      this.scheduleChime();
    }, delay);
  }

  private playWindChime() {
    const ctx = this.ensure();
    if (!ctx || !this.masterGain) return;
    // Soft Japanese Yo pentatonic notes (D5, E5, G5, A5, B5, D6)
    const notes = [587.3, 659.3, 784.0, 880.0, 987.8, 1174.7];
    const freq = notes[(Math.random() * notes.length) | 0];
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.2);
    o.connect(g);
    g.connect(this.masterGain);
    o.start();
    o.stop(ctx.currentTime + 2.3);
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    const ctx = this.ensure();
    if (ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? 0.16 : 0, ctx.currentTime, 0.25);
      this.applyMood();
    }
    if (this.enabled) {
      this.playUi();
      this.scheduleChime();
    } else if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    return this.enabled;
  }

  playUi() {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(660, ctx.currentTime);
    g.gain.setValueAtTime(0.035, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.1);
  }
}

export const islandAudio = new IslandAudio();
