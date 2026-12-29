import { describe, expect, test } from 'vitest';
import { Timeline, type FightPlan, type SavedFight } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { PREMADES } from '../../src/rules/premades';
import { SeededRng } from '../../src/rules/core';
import { SCENES, seat } from '../../src/world/scenes';
import { type Entry, encounterKey, journaled } from '../../src/story/journal';
import type { Director } from '../../src/story/director';
import { STORY } from '../../src/story/story';
import { MATES, World, newTale } from '../../src/story/world';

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

test('a host checks a proposed move without advancing the fight or rolling dice', () => {
  const line = new Timeline(plan('crypt', 3));
  while (toAsk(line)?.kind === 'reaction') line.answer(false);
  const before = facts(line);
  expect(line.canAnswer({ action: 'end' })).toBe(true);
  expect(line.canAnswer({ action: 'not-a-move' })).toBeFalsy();
  expect(line.canAnswer({ action: 'stride', target: { point: { x: -500, y: 0 } } })).toBeFalsy();
  expect(line.canAnswer(true)).toBeFalsy();
  expect(facts(line)).toBe(before);
});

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
  });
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
  /** Plays a chapter, leaving after `stopAt` live moments, and returns what the player saw. */
  const play = async (id: string, log: Entry[], stopAt = Infinity) => {
    const seen: string[] = [], views: unknown[] = [], world = new World(newTale(PREMADES[0]!)), local = id === 'local';
    if (local) for (const m of MATES) world.join(m);
    let visits = 0, restored = 0;
    const live = (what: string) => {
      if (seen.length >= stopAt) throw new Error('left');
      if (seen.length >= 1000) throw new Error(`Stalled in ${id} after ${seen.slice(-6).join(' / ')}`);
      seen.push(what);
    };
    const d: Director = {
      scene: async (s) => live(`scene ${s}`), say: async (_, ...lines) => live(lines[0]!), fight: async (f) => { live(`fight ${f.length}`); return { falls: 0, fallen: [], living: 0 }; }, meet: async () => {}, gather: async () => {}, walk: async () => live('walk'), regroup: async () => live('regroup'), circleFire: async () => live('circle'), cue: async sound => live(sound), showObject: async item => live(item), lid: async () => live('lid'), openExit: async () => live('exit'), signals: async () => live('signals'), ferry: async n => live('ferry ' + n), departures: async () => live('departures'), crowd: async () => {}, grow: async () => ({}), muster: async () => { live('muster'); return { who: [] }; },
      look: async (at, wide) => { views.push([at, wide]); }, choose: async (_, line, choices) => { live(line); return { id: choices.at(local || id === 'window' ? 0 : -1)!.id }; },
      roam: async (spots) => {
        live(`roam ${spots.length}`);
        const open = spots.filter(s => !s.done);
        return open[visits++ % open.length]!.id;
      },
    };
    try { await STORY.find((c) => c.id === id)!.play(journaled(d, log, { hero: () => toCreature(PREMADES[0]!), spots: () => [{ x: 1, y: 1 }], restore: async () => { restored++; }, wrote: () => {} }), world); } catch (e) { if ((e as Error).message !== 'left') throw e; }
    return { seen, restored, views };
  };
  test('returning after an old platform win keeps the gate open without repeating the fight', async () => {
    const log: Entry[] = [];
    await play('farragut', log);
    const index = log.findIndex(e => e.k === 'fight');
    const win = log[index]!;
    if (win.k !== 'fight') throw new Error('No platform battle');
    win.encounter = encounterKey([
      { id: 'plague-zombie' }, { id: 'zombie-shambler' }, { id: 'giant-rat', round: 2 },
      { id: 'giant-rat', round: 2 }, { id: 'zombie-shambler', round: 3 },
    ], { kind: 'hold', rounds: 6 }, 'wet');
    log.length = index + 1;
    const { seen } = await play('farragut', log);
    expect(seen[0]).toContain('Gate’s up');
    expect(seen.some(s => s.startsWith('fight '))).toBe(false);
  });

  test('a fight result from a different cast cannot skip the new encounter', async () => {
    const log: Entry[] = [];
    await play('mall', log);
    const old = log.find(e => e.k === 'fight')!;
    old.encounter = 'different cast';
    expect((await play('mall', log)).seen.some(line => line.startsWith('fight '))).toBe(true);
    expect(log).not.toContain(old);
  });
  test('the camera goes back to what the story was showing', async () => {
    const log: Entry[] = [], { seen, views } = await play('mall', log);
    expect(views).toEqual([
      [{ x: 5.2, y: -3.12 }, 2.22],
      [{ x: 5, y: 12 }, undefined],
      [{ x: 7.93, y: -4.5 }, 1.88],
      [{ x: 10.1, y: 7.65 }, 0.58],
    ]);
    // Once the party has walked to Denise, Continue follows the party and
    // skips the establishing shot of the lawn.
    const cues = [
      ['Sky, at last', 0], ['roam 2', 1], ['That’s the Monument', 2],
      ['It hangs in the dusk', 2], ['One of them opens at the edge of the pool', 3],
    ] as const;
    for (const [cue, i] of cues) {
      const part: Entry[] = [];
      const stop = seen.findIndex(l => l.startsWith(cue));
      expect(stop).toBeGreaterThan(0);
      await play('mall', part, stop);
      expect((await play('mall', part)).views).toEqual(views.slice(i));
    }
  });
  test('the scene is put back once, and only when there is something left to see', async () => {
    const log: Entry[] = [], { seen } = await play('mall', log);
    for (let cut = 1; cut < seen.length; cut++) { const part: Entry[] = []; await play('mall', part, cut); expect((await play('mall', part)).restored).toBe(1); }
    expect((await play('mall', log)).restored).toBe(0);
  });
  test.each(STORY.map((c) => c.id))('%s keeps its place in a save from before a line was added or cut', async (id) => {
    const log: Entry[] = [], { seen: whole } = await play(id, log), beats = log.filter((e) => e.k !== 'say'), acted = (r: { seen: string[] }) => r.seen.filter((s) => /^(fight|scene|roam|muster)/.test(s));
    expect(whole.length).toBeGreaterThan(5);
    expect(acted(await play(id, [...beats, { k: 'say' }]))).toEqual([]);
    expect(acted(await play(id, log.flatMap((e): Entry[] => (e.k === 'say' ? [e, e] : [e]))))).toEqual([]);
  });
});

test('an obsolete action, different target or wrong prompt cannot silently change a replay', () => {
  const t = new Timeline(plan('metro', 7, ['giant-rat']));
  expect(toAsk(t)?.kind).toBe('turn');
  const c = t.e.active!, walks = [...t.e.walks(c, t.e.speed(c)).values()].filter(w => w.path.length > 1);
  t.answer({ action: 'stride', target: { point: walks.at(-1)!.path.at(-1)! } });
  for (const answer of [{ action: 'retired' }, { action: 'stride', target: { point: { x: -1, y: 0 } } }, true, { action: 'stride', target: { point: walks[0]!.path.at(-1)! } }]) {
    const save = stored(t);
    save.answers[0] = answer;
    expect(Timeline.resume(save).answers).toEqual([]);
  }
});

test('a replay must consume every answer before victory', () => {
  const t = new Timeline(plan('metro', 7, ['giant-rat']));
  while (toAsk(t)) choose(t);
  const save = stored(t);
  save.answers.push({ action: 'end' });
  expect(Timeline.resume(save).answers).toEqual([]);
});
