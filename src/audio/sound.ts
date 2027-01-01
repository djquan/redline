import { type DamageType, SeededRng } from '../rules/core';
import { SEAT_TAPS } from './knocks';
import { type Mood, Music } from './music';
import type { TimeOfDay } from '../world/scenes';

// Cosmetic variation has its own stream and never advances the dice.
const variation = new SeededRng(1234);

/** The two things every sound here is made of: a sliding tone and a sweep of filtered noise. */
class Kit {
  private static hiss = new WeakMap<BaseAudioContext, AudioBuffer>();
  /** `bend` shifts every pitch, so the same sound twice in a row isn't identical. */
  constructor(readonly ctx: BaseAudioContext, readonly out: AudioNode, private readonly bend = 1) {}

  static noise(ctx: BaseAudioContext) {
    let b = Kit.hiss.get(ctx);
    if (!b) { b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = variation.next() * 2 - 1; Kit.hiss.set(ctx, b); }
    return b;
  }
  private envelope(at: number, length: number, gain: number, attack: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    g.connect(this.out);
    return g;
  }
  tone(from: number, to: number, length: number, gain: number, o: { type?: OscillatorType; delay?: number; attack?: number } = {}) {
    const at = this.ctx.currentTime + (o.delay ?? 0), osc = this.ctx.createOscillator();
    osc.type = o.type ?? 'sine'; osc.frequency.setValueAtTime(from * this.bend, at); osc.frequency.exponentialRampToValueAtTime(to * this.bend, at + length);
    osc.connect(this.envelope(at, length, gain, o.attack ?? 0.005)); osc.start(at); osc.stop(at + length + 0.02);
  }
  sweep(from: number, to: number, length: number, gain: number, o: { filter?: BiquadFilterType; q?: number; delay?: number; attack?: number } = {}) {
    const at = this.ctx.currentTime + (o.delay ?? 0), src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter();
    src.buffer = Kit.noise(this.ctx); f.type = o.filter ?? 'bandpass'; f.Q.value = o.q ?? 1;
    f.frequency.setValueAtTime(from * this.bend, at); f.frequency.exponentialRampToValueAtTime(to * this.bend, at + length);
    src.connect(f).connect(this.envelope(at, length, gain, o.attack ?? 0.004)); src.start(at, variation.next()); src.stop(at + length + 0.02);
  }
}

const HITS: Partial<Record<DamageType, (k: Kit) => void>> = {
  slashing: (k) => { k.sweep(4200, 1200, 0.14, 0.5, { q: 1.5 }); k.tone(190, 80, 0.13, 0.4); },
  piercing: (k) => { k.sweep(3000, 900, 0.07, 0.5, { q: 2 }); k.tone(240, 90, 0.1, 0.4); },
  fire: (k) => k.sweep(1600, 300, 0.45, 0.6, { filter: 'lowpass' }),
  acid: (k) => k.sweep(2800, 6800, 0.42, 0.23, { q: 1.6, attack: 0.035 }),
  cold: (k) => { for (const [i, f] of [2100, 2800, 3500].entries()) k.tone(f, f * 0.94, 0.3, 0.12, { delay: i * 0.03 }); },
  electricity: (k) => { for (let i = 0; i < 4; i++) k.sweep(5200, 1800, 0.05, 0.5, { delay: i * 0.045, q: 3 }); },
  void: (k) => k.tone(130, 45, 0.5, 0.5, { type: 'triangle' }),
};

function bell(k: Kit, delay: number) {
  k.sweep(750, 170, 0.09, 0.11, { delay });
  for (const [hz, length, gain] of [[228, 3.2, 0.20], [471, 2.4, 0.13], [592, 1.8, 0.07], [926, 1, 0.055], [1251, 0.47, 0.035]] as const) {
    k.tone(hz + 1, hz, length, gain, { attack: 0.006, delay });
  }
}

const SOUNDS = {
  step: (k: Kit) => { k.sweep(1100, 380, 0.07, 0.3, { filter: 'lowpass' }); k.tone(120, 70, 0.05, 0.1); },
  swing: (k: Kit) => k.sweep(500, 1700, 0.19, 0.75, { q: 0.9, attack: 0.07 }),
  bite: (k: Kit) => {
    k.sweep(345, 895, 0.156, 0.38, { q: 3, attack: 0.05 });
    k.sweep(2700, 640, 0.067, 0.32, { delay: 0.146 });
  },
  sting: (k: Kit) => k.sweep(650, 3900, 0.217, 0.39, { q: 2.7, attack: 0.13 }),
  surge: (k: Kit) => {
    k.sweep(410, 1060, 0.34, 0.54, { filter: 'lowpass', attack: 0.134 });
    for (const [i, f] of [230, 340, 190].entries()) k.tone(f, f * 2.6, 0.083, 0.14, { delay: i * 0.062 });
  },
  draw: (k: Kit) => k.sweep(550, 1280, 0.18, 0.085, { q: 6, attack: 0.056 }),
  bolt: (k: Kit) => { k.sweep(5100, 940, 0.074, 0.46, { q: 2.5 }); k.tone(228, 104, 0.084, 0.31, { type: 'triangle' }); k.sweep(780, 2250, 0.13, 0.14, { delay: 0.027 }); },
  glass: (k: Kit) => {
    k.sweep(6200, 1900, 0.16, 0.42, { q: 1.5 });
    for (const [i, hz] of [2630, 4470, 1940, 3280].entries()) k.tone(hz, hz * 0.92, 0.13, 0.075, { delay: i * 0.021 });
  },
  cups: (k: Kit) => {
    for (const delay of [0.06, 0.14]) {
      k.tone(1240, 1220, 0.14, 0.068, { delay });
      k.tone(2875, 2840, 0.11, 0.036, { delay });
      k.sweep(1650, 518, 0.043, 0.2, { delay });
    }
  },
  pages: (k: Kit) => {
    for (const delay of [0.025, 0.144, 0.26]) k.sweep(5100, 1230, 0.132, 0.16, { delay, attack: 0.051, q: 1.75 });
  },
  strum: (k: Kit) => {
    k.sweep(720, 3320, 0.176, 0.1, { attack: 0.041 });
    for (const [i, f] of [196, 294, 392, 494].entries()) k.tone(f * 1.014, f, 0.53, 0.084, { type: 'triangle', delay: i * 0.026 });
  },
  shot: (k: Kit) => { k.tone(420, 130, 0.09, 0.3, { type: 'triangle' }); k.sweep(1500, 3000, 0.16, 0.16, { delay: 0.02 }); },
  thud: (k: Kit) => { k.tone(150, 55, 0.16, 0.65); k.sweep(900, 250, 0.08, 0.35, { filter: 'lowpass' }); },
  crit: (k: Kit) => { k.tone(95, 34, 0.5, 0.8); k.sweep(2600, 300, 0.3, 0.5, { filter: 'lowpass' }); k.tone(880, 860, 0.45, 0.12, { type: 'triangle' }); },
  miss: (k: Kit) => k.sweep(1300, 600, 0.17, 0.5, { q: 0.9, attack: 0.05 }),
  block: (k: Kit) => { for (const f of [620, 1130, 1790]) k.tone(f, f * 0.98, 0.35, 0.14, { type: 'triangle' }); k.sweep(3000, 1500, 0.05, 0.3); },
  cast: (k: Kit) => { for (const [i, f] of [330, 495, 660].entries()) k.tone(f, f * 1.02, 0.5, 0.1, { delay: i * 0.05, attack: 0.08 }); k.sweep(700, 4200, 0.4, 0.07, { q: 2, attack: 0.2 }); },
  heal: (k: Kit) => { for (const [i, f] of [523, 659, 784, 1047].entries()) k.tone(f, f, 0.5, 0.11, { delay: i * 0.07, attack: 0.02 }); },
  arrive: (k: Kit) => { k.tone(98, 92, 0.7, 0.4, { type: 'sawtooth', attack: 0.05 }); k.tone(147, 139, 0.7, 0.25, { type: 'sawtooth', attack: 0.05, delay: 0.06 }); },
  fall: (k: Kit) => { k.tone(110, 40, 0.3, 0.6, { delay: 0.12 }); k.sweep(500, 140, 0.25, 0.35, { filter: 'lowpass', delay: 0.12 }); },
  turn: (k: Kit) => { k.tone(587, 587, 0.22, 0.12); k.tone(880, 880, 0.3, 0.1, { delay: 0.09 }); },
  prompt: (k: Kit) => { k.tone(740, 740, 0.14, 0.16, { type: 'triangle' }); k.tone(740, 740, 0.2, 0.16, { type: 'triangle', delay: 0.16 }); },
  click: (k: Kit) => k.tone(520, 340, 0.045, 0.1, { type: 'triangle' }),
  'two-rings': (k: Kit) => {
    for (const delay of [0.14, 0.76]) for (const hz of [440, 480]) k.tone(hz, hz, 0.39, 0.082, { delay, attack: 0.035 });
    k.sweep(1460, 380, 0.067, 0.18, { delay: 1.33 });
  },
  ringback: (k: Kit) => {
    for (let i = 0; i < 6; i++) {
      const hz = i % 2 ? 1460 : 1130;
      k.tone(hz, hz - 8, 0.18, 0.088, { delay: i * 0.052 });
      k.tone(hz * 2.42, hz * 2.41, 0.13, 0.029, { delay: i * 0.052 });
    }
  },
  service: (k: Kit) => {
    k.sweep(3150, 1250, 0.035, 0.13);
    for (const hz of [1292, 1311, 2548, 3542]) k.tone(hz, hz - 2, 1.3, hz < 1500 ? 0.095 : 0.028, { attack: 0.003 });
  },
  whistle: (k: Kit) => {
    k.sweep(1800, 570, 0.55, 0.18, { q: 1.5 });
    for (const f of [977, 995]) k.tone(f, f * 1.09, 0.48, 0.066, { attack: 0.07 });
  },
  bell: (k: Kit) => bell(k, 0),
  'three-bells': (k: Kit) => { for (const delay of [0, 0.5, 1]) bell(k, delay); },
  'all-clear': (k: Kit) => { bell(k, 0); bell(k, 0.38); },
  'glass-taps': (k: Kit) => {
    for (const delay of [0, 0.16, 0.35]) {
      k.sweep(2100, 450, 0.065, 0.21, { delay });
      k.tone(1136, 1104, 0.15, 0.078, { delay });
    }
    k.sweep(740, 1920, 0.18, 0.16, { delay: 0.59, q: 7 });
    k.sweep(1920, 620, 0.29, 0.14, { delay: 0.735, q: 7 });
  },
  'seat-taps': (k: Kit) => {
    for (const delay of SEAT_TAPS) {
      k.sweep(1350, 230, 0.074, 0.21, { delay });
      k.tone(615, 529, 0.11, 0.13, { delay });
    }
  },
  knock: (k: Kit) => {
    for (const delay of [0, 0.19]) {
      k.sweep(1350, 230, 0.074, 0.21, { delay });
      k.tone(615, 529, 0.11, 0.13, { delay });
    }
    k.sweep(1700, 480, 0.44, 0.21, { delay: 0.5, attack: 0.08, q: 2 });
  },
  watch: (k: Kit) => {
    k.sweep(1450, 1190, 1.1, 0.13, { q: 4, attack: 0.1 });
    k.tone(1440, 1384, 1.02, 0.07, { attack: 0.095 });
    k.tone(1450, 1396, 0.92, 0.04, { attack: 0.12 });
  },
  doors: (k: Kit) => { for (const [f, delay] of [[659, 0], [523, 0.42]] as const) { k.tone(f, f, 0.95, 0.2, { delay, attack: 0.01 }); k.tone(f * 2, f * 2, 0.6, 0.05, { delay, attack: 0.01 }); } },
  express: (k: Kit) => { for (const f of [311, 392]) k.tone(f, f * 0.94, 1.1, 0.16, { type: 'sawtooth', attack: 0.05 }); k.tone(62, 38, 1.4, 0.7, { attack: 0.1 }); k.sweep(260, 2200, 1.1, 0.6, { q: 0.7, attack: 0.35 }); },
  won: (k: Kit) => { for (const [i, f] of [392, 523, 659, 784].entries()) k.tone(f, f, i === 3 ? 1.2 : 0.3, 0.17, { type: 'triangle', delay: i * 0.14 }); },
  lost: (k: Kit) => { for (const [i, f] of [330, 294, 247, 165].entries()) k.tone(f, f * 0.99, i === 3 ? 1.6 : 0.5, 0.17, { type: 'triangle', delay: i * 0.3 }); },
};
export type SoundName = keyof typeof SOUNDS;
/** Sounds heard over and over get a little variety. The ones that carry a tune stay in key. */
const VARIED = new Set<SoundName>(['step', 'swing', 'bite', 'sting', 'surge', 'draw', 'bolt', 'shot', 'thud', 'crit', 'miss', 'block', 'fall']);
const bend = () => 0.9 + variation.next() * 0.2;

/** Room tone: noise through a filter that drifts, plus an optional hum. */
interface Air { low: number; drift: number; gain: number; hum?: [hz: number, gain: number] }
const AIR: Record<string, Air> = {
  siding: { low: 300, drift: 190, gain: 0.05, hum: [98, 0.02] }, carriage: { low: 210, drift: 90, gain: 0.08, hum: [60, 0.045] },
  tavern: { low: 420, drift: 160, gain: 0.05 }, crypt: { low: 190, drift: 70, gain: 0.09, hum: [55, 0.035] }, metro: { low: 260, drift: 60, gain: 0.07, hum: [120, 0.018] }, rift: { low: 320, drift: 210, gain: 0.07, hum: [73, 0.05] },
};
const OUTDOORS: Record<TimeOfDay, Air> = { day: { low: 620, drift: 260, gain: 0.05 }, dusk: { low: 480, drift: 220, gain: 0.05 }, night: { low: 340, drift: 180, gain: 0.05 } };

/** Every sound in the game is synthesized. Browsers keep audio off until the first click or key press. */
export class Sound {
  context: AudioContext | null = null;
  master: GainNode | null = null;
  score: { gain: GainNode; music: Music } | null = null;
  private mooded: Mood = 'calm';
  private air: { gain: GainNode; stop: () => void } | null = null;
  private place: Air | null = null;
  private volume: number;

  constructor(volume: number, private loudness: number) {
    this.volume = volume;
    const wake = () => { this.start(); if (this.context?.state === 'suspended') void this.context.resume(); };
    addEventListener('pointerdown', wake); addEventListener('keydown', wake);
    addEventListener('click', (e) => { if ((e.target as Element).closest?.('button')) this.play('click'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void this.context?.suspend(); else void this.context?.resume(); });
  }

  private start() {
    if (this.context || !this.volume) return;
    this.context = new AudioContext();
    const limiter = this.context.createDynamicsCompressor(); limiter.connect(this.context.destination);
    this.master = this.context.createGain(); this.master.gain.value = this.volume; this.master.connect(limiter);
    const gain = this.context.createGain(); gain.gain.value = this.loudness; gain.connect(this.master);
    this.score = { gain, music: new Music(this.context, gain, Kit.noise(this.context), this.mooded) };
    setInterval(() => { if (this.context?.state === 'running' && this.loudness > 0 && this.volume > 0) this.score!.music.fill(this.context.currentTime + 0.6); }, 200);
    this.breathe();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
    else this.start();
  }
  setMusic(v: number) { this.loudness = v; if (this.score) this.score.gain.gain.value = v; }
  mood(m: Mood) { if (m === this.mooded) return; this.mooded = m; this.score?.music.mood(m); }
  private kit(varied: boolean) { return this.context && this.master && new Kit(this.context, this.master, varied ? bend() : 1); }
  /** Fizzwick answers the train on plucked strings. The door signal is still audible with music off. */
  answerChime() {
    this.play('doors');
    if (!this.context || !this.score || !this.loudness) return;
    const k = new Kit(this.context, this.score.gain);
    for (const [note, delay, length] of [[587.33, 1.02, 0.82], [880, 1.33, 1.05], [739.99, 1.79, 0.74], [587.33, 2.31, 2.46]] as const) {
      k.tone(note * 1.008, note, length, 0.45, { delay, type: 'triangle' });
      k.tone(note * 2.005, note * 2, length * 0.56, 0.14, { delay, attack: 0.003 });
      k.tone(note / 2, note / 2, length, 0.21, { delay: delay + 0.025, attack: 0.035 });
    }
  }

  play(name: SoundName) { const k = this.kit(VARIED.has(name)); if (k) SOUNDS[name](k); }
  hit(type: DamageType, crit: boolean) { const k = this.kit(true); if (!k) return; (HITS[type] ?? SOUNDS.thud)(k); if (crit) SOUNDS.crit(k); }

  scene(id: string, time: TimeOfDay) { this.place = AIR[id] ?? OUTDOORS[time]; this.breathe(); }

  private breathe() {
    if (!this.context || !this.master || !this.place) return;
    const c = this.context, a = this.place, old = this.air;
    if (old) { old.gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.8); setTimeout(old.stop, 900); }
    const gain = c.createGain(); gain.gain.setValueAtTime(0, c.currentTime); gain.gain.linearRampToValueAtTime(1, c.currentTime + 1.5); gain.connect(this.master);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), level = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
    src.buffer = Kit.noise(c); src.loop = true; f.type = 'lowpass'; f.frequency.value = a.low; level.gain.value = a.gain; lfo.frequency.value = 0.09; depth.gain.value = a.drift;
    lfo.connect(depth).connect(f.frequency); src.connect(f).connect(level).connect(gain);
    const running: AudioScheduledSourceNode[] = [src, lfo];
    if (a.hum) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = a.hum[0]; g.gain.value = a.hum[1]; o.connect(g).connect(gain); running.push(o); }
    for (const n of running) n.start();
    this.air = { gain, stop: () => { for (const n of running) n.stop(); gain.disconnect(); } };
  }
}
