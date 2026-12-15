import type { Settings } from '../types';

type MusicMode = 'menu' | 'game';

const midiToFreq = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

const CHORDS: number[][] = [
  [45, 52, 60, 64, 67, 71], // Am9
  [41, 48, 57, 60, 64, 67], // Fmaj9
  [48, 55, 60, 64, 67, 74], // Cadd9
  [43, 50, 59, 62, 64, 69], // G6/9
];
const PLUCK_PATTERNS: Record<MusicMode, number[]> = {
  menu: [0, -1, 2, 1, -1, 3, 2, -1],
  game: [0, 1, -1, 2, 3, -1, 2, 1],
};
const STEP_DURATION: Record<MusicMode, number> = { menu: 0.34, game: 0.265 };
const MUSIC_LOOKAHEAD = 0.14;

/**
 * Zero-asset audio: every sound effect and the ambient generative music bed
 * are synthesised with the Web Audio API. No files to download, tiny footprint.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private soundEnabled = true;
  private musicEnabled = true;
  private vibrationEnabled = true;
  private unlocked = false;
  private musicPaused = false;

  private nextMusicTime = 0;
  private musicStep = 0;

  constructor(settings: Settings) {
    this.soundEnabled = settings.sound;
    this.musicEnabled = settings.music;
    this.vibrationEnabled = settings.vibration;
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.sfxBus = ctx.createGain();
      this.musicBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.master.connect(ctx.destination);
      this.master.gain.value = 0.85;
      this.applyBusLevels(true);
      this.noiseBuffer = this.createNoiseBuffer(ctx);
    }
    this.unlocked = true;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    this.nextMusicTime = this.ctx.currentTime + 0.12;
  }

  get isUnlocked(): boolean {
    return this.unlocked;
  }

  setSettings(settings: Settings): void {
    const musicWasEnabled = this.musicEnabled;
    this.soundEnabled = settings.sound;
    this.musicEnabled = settings.music;
    this.vibrationEnabled = settings.vibration;
    this.applyBusLevels(false);
    if (!musicWasEnabled && this.musicEnabled && this.ctx) {
      this.nextMusicTime = this.ctx.currentTime + 0.08;
    }
  }

  setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    if (!paused && this.ctx) this.nextMusicTime = this.ctx.currentTime + 0.08;
  }

  vibrate(pattern: number | number[]): void {
    if (!this.vibrationEnabled) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Vibration is a progressive enhancement only.
    }
  }

  private applyBusLevels(immediate: boolean): void {
    if (!this.ctx || !this.master || !this.sfxBus || !this.musicBus) return;
    const t = this.ctx.currentTime;
    const set = (node: GainNode, value: number) => {
      if (immediate) {
        node.gain.value = value;
      } else {
        node.gain.cancelScheduledValues(t);
        node.gain.setTargetAtTime(value, t, 0.04);
      }
    };
    set(this.master, 0.85);
    set(this.sfxBus, this.soundEnabled ? 1 : 0.0001);
    set(this.musicBus, this.musicEnabled ? 0.62 : 0.0001);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i += 1) channel[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private canPlaySfx(): boolean {
    // Note: scheduled tones also play right after resume(), so we don't gate
    // on state === 'running' here (the first click must make a sound).
    return Boolean(this.ctx && this.unlocked && this.soundEnabled);
  }

  // ── Low level synth helpers ────────────────────────────────────────────
  private tone(options: {
    freq: number;
    endFreq?: number;
    type?: OscillatorType;
    dur: number;
    vol: number;
    delay?: number;
    attack?: number;
    bus?: GainNode | null;
  }): void {
    const ctx = this.ctx;
    const bus = options.bus ?? this.sfxBus;
    if (!ctx || !bus) return;
    const t0 = ctx.currentTime + (options.delay ?? 0);
    const attack = Math.max(0.004, options.attack ?? 0.008);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(20, options.freq), t0);
    if (options.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFreq), t0 + options.dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.vol), t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + options.dur + attack);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(t0);
    osc.stop(t0 + options.dur + attack + 0.04);
  }

  private noise(options: {
    dur: number;
    vol: number;
    delay?: number;
    type?: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
  }): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus || !this.noiseBuffer) return;
    const t0 = ctx.currentTime + (options.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = options.type ?? 'lowpass';
    filter.Q.value = options.q ?? 0.8;
    filter.frequency.setValueAtTime(options.freqStart, t0);
    if (options.freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(30, options.freqEnd), t0 + options.dur);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.vol), t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + options.dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + options.dur + 0.05);
  }

  // ── Sound effects ──────────────────────────────────────────────────────
  playClick(): void {
    if (!this.canPlaySfx()) return;
    this.tone({ freq: 620, endFreq: 820, type: 'triangle', dur: 0.06, vol: 0.065, attack: 0.004 });
    this.tone({ freq: 1240, endFreq: 1500, type: 'sine', dur: 0.04, vol: 0.025, delay: 0.01 });
  }

  playEatSmall(combo = 1): void {
    if (!this.canPlaySfx()) return;
    const jitter = 1 + (Math.random() - 0.5) * 0.08;
    const base = (360 + Math.min(combo, 14) * 16) * jitter;
    this.tone({ freq: base, endFreq: base * 2.05, type: 'sine', dur: 0.06, vol: 0.085, attack: 0.008 });
    this.tone({ freq: base * 2.05, endFreq: base * 1.08, type: 'triangle', dur: 0.085, vol: 0.045, delay: 0.05, attack: 0.006 });
    this.tone({ freq: base * 0.55, endFreq: base * 0.72, type: 'sine', dur: 0.09, vol: 0.045, attack: 0.008 });
  }

  playEatMedium(): void {
    if (!this.canPlaySfx()) return;
    const base = 240 + Math.random() * 30;
    this.tone({ freq: base, endFreq: base * 1.7, type: 'sine', dur: 0.1, vol: 0.11, attack: 0.01 });
    this.tone({ freq: base * 1.7, endFreq: base * 0.9, type: 'triangle', dur: 0.13, vol: 0.06, delay: 0.085, attack: 0.008 });
    this.noise({ dur: 0.18, vol: 0.035, type: 'bandpass', freqStart: 420, freqEnd: 1100, q: 0.9 });
  }

  playEatBig(): void {
    if (!this.canPlaySfx()) return;
    this.tone({ freq: 165, endFreq: 44, type: 'sine', dur: 0.42, vol: 0.26, attack: 0.012 });
    this.tone({ freq: 82, endFreq: 52, type: 'triangle', dur: 0.5, vol: 0.1, attack: 0.02 });
    this.noise({ dur: 0.46, vol: 0.095, type: 'lowpass', freqStart: 1100, freqEnd: 130, q: 0.9 });
    this.noise({ dur: 0.24, vol: 0.03, type: 'highpass', freqStart: 1800, freqEnd: 600 });
    this.tone({ freq: 523, type: 'sine', dur: 0.2, vol: 0.035, delay: 0.08 });
    this.tone({ freq: 784, type: 'sine', dur: 0.24, vol: 0.03, delay: 0.17 });
  }

  playLevelUp(): void {
    if (!this.canPlaySfx()) return;
    const notes = [72, 76, 79, 84, 88, 91];
    notes.forEach((midi, index) => {
      const delay = index * 0.075;
      this.tone({ freq: midiToFreq(midi), type: 'triangle', dur: 0.34, vol: 0.085, delay, attack: 0.008 });
      this.tone({ freq: midiToFreq(midi + 12), type: 'sine', dur: 0.22, vol: 0.03, delay: delay + 0.01 });
    });
    this.tone({ freq: midiToFreq(48), type: 'sine', dur: 0.8, vol: 0.09, attack: 0.08 });
    this.noise({ dur: 0.5, vol: 0.025, type: 'highpass', freqStart: 3000, freqEnd: 7000 });
  }

  playCoin(): void {
    if (!this.canPlaySfx()) return;
    this.tone({ freq: midiToFreq(88), type: 'triangle', dur: 0.16, vol: 0.075, attack: 0.005 });
    this.tone({ freq: midiToFreq(93), type: 'triangle', dur: 0.26, vol: 0.075, delay: 0.075, attack: 0.005 });
    this.tone({ freq: midiToFreq(100), type: 'sine', dur: 0.2, vol: 0.03, delay: 0.075 });
  }

  playPurchase(): void {
    if (!this.canPlaySfx()) return;
    this.playCoin();
    const notes = [84, 88, 91, 96];
    notes.forEach((midi, index) => {
      this.tone({ freq: midiToFreq(midi), type: 'sine', dur: 0.3, vol: 0.05, delay: 0.14 + index * 0.055 });
    });
  }

  playGameOver(): void {
    if (!this.canPlaySfx()) return;
    const notes = [72, 69, 67, 64, 60, 57];
    notes.forEach((midi, index) => {
      this.tone({ freq: midiToFreq(midi), type: 'triangle', dur: 0.46, vol: 0.085, delay: index * 0.13, attack: 0.015 });
      this.tone({ freq: midiToFreq(midi - 12), type: 'sine', dur: 0.5, vol: 0.035, delay: index * 0.13 });
    });
    this.tone({ freq: midiToFreq(45), type: 'sine', dur: 1.4, vol: 0.08, delay: 0.1, attack: 0.1 });
  }

  playDenied(): void {
    if (!this.canPlaySfx()) return;
    this.tone({ freq: 210, endFreq: 150, type: 'triangle', dur: 0.12, vol: 0.07, attack: 0.006 });
    this.tone({ freq: 170, endFreq: 120, type: 'sine', dur: 0.14, vol: 0.05, delay: 0.1, attack: 0.006 });
  }

  playTick(): void {
    if (!this.canPlaySfx()) return;
    this.tone({ freq: 980, endFreq: 760, type: 'triangle', dur: 0.045, vol: 0.028, attack: 0.004 });
  }

  // ── Generative music ───────────────────────────────────────────────────
  update(_deltaMs: number, mode: MusicMode): void {
    const ctx = this.ctx;
    if (
      !ctx ||
      !this.unlocked ||
      !this.musicEnabled ||
      this.musicPaused ||
      ctx.state !== 'running'
    ) {
      return;
    }
    const now = ctx.currentTime;
    if (this.nextMusicTime < now - 0.25 || this.nextMusicTime > now + 1.2) {
      // Tab was suspended / just resumed: snap the scheduler back to now.
      this.nextMusicTime = now + 0.06;
    }
    let guard = 0;
    while (this.nextMusicTime < now + MUSIC_LOOKAHEAD && guard < 6) {
      this.scheduleStep(this.musicStep, this.nextMusicTime, mode);
      this.musicStep += 1;
      this.nextMusicTime += STEP_DURATION[mode];
      guard += 1;
    }
  }

  private scheduleStep(step: number, time: number, mode: MusicMode): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const stepInBar = step % 8;
    const bar = Math.floor(step / 8) % CHORDS.length;
    const chord = CHORDS[bar];
    const stepDur = STEP_DURATION[mode];

    if (stepInBar === 0) {
      // Warm, slow pad + soft bass.
      const padNotes = [chord[0], chord[1], chord[2], chord[3] + 0];
      padNotes.forEach((midi, index) => {
        this.padNote(midiToFreq(midi), time + index * 0.02, stepDur * 8, index === 0 ? 0.05 : 0.03, 'sine');
      });
      this.padNote(midiToFreq(chord[2] + 12), time + 0.04, stepDur * 8, 0.012, 'triangle');
    }

    const pattern = PLUCK_PATTERNS[mode];
    const pick = pattern[stepInBar];
    if (pick >= 0) {
      const upper = [chord[2], chord[3], chord[4], chord[5]];
      const midi = upper[pick] + (mode === 'game' && stepInBar % 4 === 3 ? 12 : 0);
      const freq = midiToFreq(midi + 12);
      this.musicTone(freq, time, 0.42, 0.036, 'sine');
      this.musicTone(freq * 2, time, 0.2, 0.012, 'triangle');
    }
    if (mode === 'game' && stepInBar % 2 === 0) {
      // Gentle pulse to keep the pace up during a run.
      this.musicTone(midiToFreq(chord[0] - 12), time, 0.17, 0.045, 'sine');
    }
  }

  private padNote(freq: number, time: number, dur: number, vol: number, type: OscillatorType): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.4;
    const attack = Math.min(0.9, dur * 0.28);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.setValueAtTime(vol, time + Math.max(attack, dur - 0.9));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private musicTone(freq: number, time: number, dur: number, vol: number, type: OscillatorType): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }
}
