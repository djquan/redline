export type Mood = 'calm' | 'fight' | 'busk' | 'danger';

const TEMPO = 92, STEP = 60 / TEMPO / 4, STEPS_IN_BAR = 16;
/** Four bars in D minor, as semitones above D: the bass note, then the chord. */
const BARS = [[0, 3, 7], [-4, 0, 3], [-7, 0, 5], [-5, -1, 2]] as const;
/** Two bars of tune on sixteenth notes, answered by the next two. Numbers are semitones above D. */
const TUNE: Record<number, number> = { 0: 12, 6: 15, 8: 14, 14: 10, 16: 12, 22: 7, 32: 12, 38: 15, 40: 17, 46: 15, 48: 14, 56: 11 };
const LAYERS: Record<Mood, { pad: number; tune: number; pulse: number; drums: number; alarm: number }> = {
  calm: { pad: 1, tune: 0.8, pulse: 0, drums: 0, alarm: 0 }, fight: { pad: 0.7, tune: 0.35, pulse: 1, drums: 1, alarm: 0 }, busk: { pad: 0.4, tune: 1, pulse: 0.7, drums: 1, alarm: 0 }, danger: { pad: 0.5, tune: 0, pulse: 1, drums: 1, alarm: 1 },
};
type Layer = keyof (typeof LAYERS)['calm'];
const D2 = 73.42, hz = (semitones: number) => D2 * 2 ** (semitones / 12);

/** A short loop in five layers. Moods fade layers in and out over the same beat, so the change never jars. */
export class Music {
  private step = 0;
  private next: number;
  private readonly layers: Record<Layer, GainNode>;
  private levels: Record<Layer, number>;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode, private readonly noise: AudioBuffer, mood: Mood) {
    this.next = ctx.currentTime + 0.1;
    const layer = (level: number) => { const g = ctx.createGain(); g.gain.value = level; g.connect(out); return g; }, now = LAYERS[mood];
    this.levels = now;
    this.layers = { pad: layer(now.pad), tune: layer(now.tune), pulse: layer(now.pulse), drums: layer(now.drums), alarm: layer(now.alarm) };
  }

  mood(m: Mood) { this.levels = LAYERS[m]; for (const [id, g] of Object.entries(this.layers)) g.gain.setTargetAtTime(LAYERS[m][id as Layer], this.ctx.currentTime, 0.7); }

  /** Writes out every note due before `until`. Called often with a time slightly ahead of now. */
  fill(until: number) {
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
    for (; this.next < until; this.next += STEP, this.step = (this.step + 1) % (STEPS_IN_BAR * BARS.length)) this.play(this.step, this.next);
  }

  private play(step: number, at: number) {
    const beat = step % STEPS_IN_BAR, [root, third, fifth] = BARS[Math.floor(step / STEPS_IN_BAR)]!, bar = STEP * STEPS_IN_BAR, tune = TUNE[step];
    if (beat === 0) for (const n of [root, third + 12, fifth + 12]) this.voice('pad', 'sawtooth', hz(n), at, bar * 1.15, 0.035, bar * 0.3, 420);
    if (tune !== undefined) this.voice('tune', 'triangle', hz(tune + 12), at, 1.3, 0.09, 0.008, 2400);
    if (beat % 2 === 0) this.voice('pulse', 'sawtooth', hz(root), at, STEP * 1.7, beat % 8 === 0 ? 0.16 : 0.1, 0.006, 300);
    if (beat === 0 || beat === 8 || beat === 11) this.voice('drums', 'sine', 95, at, 0.22, 0.32, 0.003, 900, 42);
    if (beat === 4 || beat === 12) this.brush(at, 0.14, 0.13, 1700);
    if (beat % 4 === 2) this.brush(at, 0.04, 0.05, 6500);
    this.voice('alarm', 'square', hz((step % 4 === 0 ? fifth : step % 4 === 2 ? third : root) + 24), at, STEP * 0.9, 0.022, 0.004, 1300);
  }

  private envelope(layer: Layer, at: number, length: number, gain: number, attack: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    g.connect(this.layers[layer]);
    return g;
  }
  private voice(layer: Layer, type: OscillatorType, from: number, at: number, length: number, gain: number, attack: number, dark: number, to = from) {
    if (!this.levels[layer]) return;
    const o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
    f.type = 'lowpass'; f.frequency.value = dark;
    o.connect(f).connect(this.envelope(layer, at, length, gain, attack)); o.start(at); o.stop(at + length + 0.02);
  }
  private brush(at: number, length: number, gain: number, pitch: number) {
    if (!this.levels.drums) return;
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = 0.8;
    s.connect(f).connect(this.envelope('drums', at, length, gain, 0.002)); s.start(at, (at * 7) % 1); s.stop(at + length + 0.02);
  }
}
