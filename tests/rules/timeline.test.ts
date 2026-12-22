import { describe, expect, test } from 'vitest';
import { Timeline, type FightPlan, type SavedFight } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { PREMADES } from '../../src/rules/premades';
import { SeededRng } from '../../src/rules/core';
import { SCENES, seat } from '../../src/world/scenes';
import { type Entry, journaled } from '../../src/story/journal';
import type { Director } from '../../src/story/director';
import { OPENING } from '../../src/story/opening';

const plan = (scene: string, seed: number, foes = ['plague-zombie', 'cultist', 'giant-rat', 'rift-adept']): FightPlan => {
  const rng = new SeededRng(seed), s = SCENES[scene]!, party = PREMADES.slice(0, 4), at = seat(s, 'party', party.map(() => 1), () => rng.next());
  return { scene, time: s.times[0]!, seed, party: party.map((build, i) => ({ build, at: at[i]! })), foes: seat(s, 'foes', foes.map(() => 1), () => rng.next(), at).map((p, i) => ({ id: foes[i]!, at: p })) };
};
/** Every fact about a fight that a player could notice. */
const facts = (t: Timeline) => JSON.stringify({ round: t.e.round, active: t.e.active?.id, mark: t.mark, step: t.step, who: t.e.creatures }, (_, v: unknown) => (v instanceof Set ? [...v] : v));
const stored = (t: Timeline) => JSON.parse(JSON.stringify(t.save())) as SavedFight;
/** Plays on to the next decision, or to the end. */
const toAsk = (t: Timeline) => { while ('event' in t.step) t.proceed(); return 'ask' in t.step ? t.step.ask : null; };
const choose = (t: Timeline) => { const ask = toAsk(t)!; t.answer(ask.kind === 'turn' ? decide(t.e, t.e.get(ask.id)) : t.answers.length % 3 !== 0); };

describe('a fight can be put down and picked up', () => {
  test.each(Object.keys(SCENES))('at any decision in %s, and it is the same fight', (scene) => {
    const t = new Timeline(plan(scene, 11));
    let decisions = 0;
    while (toAsk(t) && decisions < 60) {
      choose(t); decisions++;
      const saved = stored(t), back = Timeline.resume(saved);
      toAsk(t);
      expect(facts(back)).toBe(facts(t));
    }
    expect(decisions).toBeGreaterThan(5);
  }, 30_000);
  test('and carries on to the same ending', () => {
    const a = new Timeline(plan('metro', 5));
    for (let i = 0; i < 6 && toAsk(a); i++) choose(a);
    const b = Timeline.resume(stored(a));
    while (toAsk(a)) choose(a);
    while (toAsk(b)) choose(b);
    expect(facts(b)).toBe(facts(a));
  });
  test('a save from before a rules change starts that fight over instead of loading nonsense', () => {
    const t = new Timeline(plan('crypt', 3)), start = facts(new Timeline(plan('crypt', 3)));
    for (let i = 0; i < 4; i++) choose(t);
    expect(facts(Timeline.resume({ ...stored(t), mark: 1 }))).toBe(start);
  });
  test('taking decisions back returns to exactly how things stood', () => {
    const t = new Timeline(plan('ruin', 9)), history: string[] = [];
    for (let i = 0; i < 8 && toAsk(t); i++) { history.push(facts(t)); choose(t); }
    for (let n = history.length - 1; n >= 0; n--) { t.replay(undefined, n, true); expect(facts(t)).toBe(history[n]); }
  });
});

describe('a chapter can be put down and picked up', () => {
  test('the camera goes back to what the story was showing', async () => {
    const log: Entry[] = [], { seen, views } = await play('mall', log, new Set());
    expect(views).toHaveLength(3);
    const at = seen.findIndex((l) => l.startsWith('That’s the Monument')), part: Entry[] = [];
    await play('mall', part, new Set(), at);
    expect((await play('mall', part, new Set())).views).toEqual(views.slice(1));
  });
  /** Plays a chapter, leaving after `stopAt` live moments, and returns what the player saw. */
  const play = async (id: string, log: Entry[], flags: Set<string>, stopAt = Infinity) => {
    const seen: string[] = [], views: unknown[] = [];
    let visits = 0, restored = 0;
    const live = (what: string) => { if (seen.length >= stopAt) throw new Error('left'); seen.push(what); };
    const d: Director = {
      scene: async (s) => live(`scene ${s}`), say: async (_, ...lines) => live(lines[0]!), fight: async (f) => live(`fight ${f.length}`), meet: async () => {}, look: async (at, wide) => { views.push([at, wide]); },
      choose: async (_, line, choices) => { live(line); const c = choices.at(-1)!; return c.check ? { id: c.id, passed: true, by: { id: 'maren', name: 'Maren Holt' } as never } : { id: c.id }; },
      roam: async (spots) => { live(`roam ${spots.length}`); return spots[visits++ % spots.length]!.id; },
      flag: (f) => { flags.add(f); }, has: (f) => flags.has(f), worships: () => null,
    };
    const party = [{ id: 'maren', name: 'Maren Holt', pos: { x: 1, y: 1 } }] as never;
    try { await OPENING.find((c) => c.id === id)!.play(journaled(d, log, { heroes: () => party, restore: async () => { restored++; }, wrote: () => {} })); } catch (e) { if ((e as Error).message !== 'left') throw e; }
    return { seen, restored, views };
  };
  test.each(OPENING.map((c) => c.id))('%s never repeats or skips a line', async (id) => {
    const log: Entry[] = [], { seen: whole } = await play(id, log, new Set());
    for (let cut = 1; cut < whole.length; cut++) {
      const part: Entry[] = [], first = await play(id, part, new Set(), cut), saved = JSON.parse(JSON.stringify(part)) as Entry[];
      const visitsSoFar = saved.filter((e) => e.k === 'roam').length;
      const rest = await play(id, saved, new Set());
      expect(first.seen).toEqual(whole.slice(0, cut));
      if (!visitsSoFar) expect(rest.seen).toEqual(whole.slice(cut));
      expect(rest.seen[0]).toBe(whole[cut]);
      expect(rest.restored).toBe(whole[cut]!.startsWith('scene') ? 0 : 1);
    }
  });
  test.each(OPENING.map((c) => c.id))('%s keeps its place in a save from before a line was added or cut', async (id) => {
    const log: Entry[] = [], { seen: whole } = await play(id, log, new Set()), beats = log.filter((e) => e.k !== 'say');
    expect((await play(id, [...beats, { k: 'say' }], new Set())).seen.filter((s) => /^(fight|scene|roam)/.test(s))).toEqual([]);
    const padded = log.flatMap((e): Entry[] => (e.k === 'say' ? [e, e] : [e]));
    expect(whole.length).toBeGreaterThan(5);
    expect((await play(id, padded, new Set())).seen.filter((s) => /^(fight|scene|roam)/.test(s))).toEqual([]);
  });
});
