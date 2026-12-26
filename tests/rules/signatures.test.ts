import { describe, expect, test } from 'vitest';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { SeededRng } from '../../src/rules/core';
import { type Creature, condition } from '../../src/rules/creature';
import type { Encounter } from '../../src/rules/encounter';
import { PREMADES } from '../../src/rules/premades';
import { SIGNATURES } from '../../src/rules/signatures';
import { MATES, World, newTale } from '../../src/story/world';
import { LoadedDice, act, arena, autoplay, d20, drive, foe, hero } from './harness';

const friend = (id: string, bond: Creature['bond'] = 'trusting') => Object.assign(hero(id), { bond });
const offered = (e: Encounter, c: Creature) => actionsFor(e, c).find((a) => a.id === 'signature');

describe('a signature', () => {
  test('belongs to every companion, and waits for trust', () => {
    expect(Object.keys(SIGNATURES).sort()).toEqual([...MATES].sort());
    for (const m of MATES) { const c = hero(m), e = arena([[c, 5, 5], [foe('wolf'), 8, 5]]); expect(offered(e, c)).toBeUndefined(); c.bond = 'trusting'; expect(offered(e, c)?.cost).toBe(1); c.bond = 'devoted'; expect(offered(e, c)?.cost).toBe(0); }
  });
  test('works once a fight', () => {
    const c = friend('maren'), e = arena([[c, 5, 5], [foe('wolf'), 8, 5]]);
    act(e, c, 'signature');
    expect(offered(e, c)?.blocked).toBe('Used this fight');
  });
  test('comes with trust in the story, and goes with it', () => {
    const w = new World(newTale(PREMADES[0]!));
    w.join('pip'); w.regard('pip', 2); w.hear();
    expect(w.tie('pip')).toBeUndefined();
    w.regard('pip', 1);
    expect(w.hear()).toContain('Pip trusts you, and will use Change Places in a fight.');
    expect(w.tie('pip')).toBe('trusting');
    w.regard('pip', 3);
    expect(w.tie('pip')).toBe('devoted');
    w.regard('pip', -5);
    expect(w.tie('pip')).toBeUndefined();
    expect(w.tie('you')).toBeUndefined();
  });
});

test('Encore promises one extra action and warns when Call Ahead already granted it', () => {
  const f = friend('fizzwick'), m = hero('maren'), e = arena([[f, 5, 5], [m, 6, 5], [foe('wolf'), 15, 15]]);
  const preview = () => offered(e, f)?.effect?.(m);
  expect(preview()).toContain('One extra action');
  e.apply(m, { id: 'encore', name: 'Call Ahead', source: m.id, good: true });
  expect(preview()).toContain('already waiting');
});

test('Hold the Gate covers whoever is close, until Maren’s next turn', () => {
  const m = friend('maren'), near = hero('pip'), far = hero('grukka'), wolf = foe('wolf'), e = arena([[m, 5, 5], [near, 6, 5], [far, 12, 5], [wolf, 7, 5]]), before = [m, near, far, wolf].map((c) => e.ac(c).total);
  const { events } = act(e, m, 'signature');
  expect(events).toContainEqual({ t: 'signature', id: m.id, move: 'gate', targets: [m.id, near.id] });
  expect([m, near, far, wolf].map((c, i) => e.ac(c).total - before[i]!)).toEqual([2, 2, 0, 0]);
  const flow = e.run(); let step = flow.next();
  while (!step.done && !('event' in step.value && step.value.event.t === 'turn' && step.value.event.id === m.id)) step = flow.next('ask' in step.value ? { action: 'end' } : undefined);
  flow.next();
  expect(near.effects.some((x) => x.id === 'gate')).toBe(false);
});

test('Two Cups heals both of them, and wakes somebody who is down', () => {
  const b = friend('brannoch'), p = hero('pip'), e = arena([[b, 5, 5], [p, 8, 5], [foe('wolf'), 15, 5]]);
  drive(e.harm(p, [{ amount: p.maxHp, type: 'slashing' }], undefined)); b.hp = 3;
  expect(p.dying).toBeGreaterThan(0);
  const { events } = act(e, b, 'signature', { creatures: [p.id] });
  expect(events).toContainEqual({ t: 'signature', id: b.id, move: 'cups', targets: [b.id, p.id] });
  expect(p.hp).toBeGreaterThanOrEqual(5); expect(p.dying).toBe(0); expect(b.hp).toBeGreaterThanOrEqual(8);
});

test('Nobody Gets Away leaves a foe off-guard to everyone', () => {
  const g = friend('grukka'), m = hero('maren'), o = foe('orc-veteran'), e = arena([[g, 5, 5], [m, 9, 5], [o, 10, 5]]), before = strikePreview(e, m, m.attacks[0]!, o).dc;
  act(e, g, 'signature', { creatures: [o.id] });
  expect(condition(o, 'off-guard')).toBe(1);
  expect(strikePreview(e, m, m.attacks[0]!, o).dc).toBe(before - 2);
});

describe('Change Places', () => {
  test('swaps with a friend, even one who is down, and frees whoever was held', () => {
    const p = friend('pip'), m = hero('maren'), o = foe('orc-veteran'), e = arena([[p, 5, 5], [m, 9, 5], [o, 10, 5]]);
    e.apply(m, { id: 'grabbed', name: 'Grabbed', source: o.id, condition: { id: 'grabbed', value: 1 } }); m.hp = 0; m.dying = 1;
    const { events } = act(e, p, 'signature', { creatures: [m.id] });
    expect(events.filter(ev => ev.t === 'exchange' || ev.t === 'step')).toEqual([
      { t: 'exchange', id: p.id, target: m.id },
    ]);
    expect([p.pos, m.pos]).toEqual([{ x: 9, y: 5 }, { x: 5, y: 5 }]);
    expect(condition(m, 'grabbed')).toBe(0);
  });
  test('a foe gets a save, and draws no Reactive Strikes either way', () => {
    for (const [die, moved] of [[1, true], [20, false]] as const) {
      const p = friend('pip'), o = foe('orc-veteran'), other = foe('skeletal-champion', 1), e = arena([[p, 5, 5], [o, 8, 5], [other, 5, 6]], new LoadedDice([d20(die)]));
      other.feats.add('reactive-strike'); other.reaction = true;
      const { events } = act(e, p, 'signature', { creatures: [o.id] });
      expect(p.pos.x).toBe(moved ? 8 : 5); expect(o.pos.x).toBe(moved ? 5 : 8);
      expect(events.some((x) => x.t === 'swing')).toBe(false);
    }
  });
  test('puts a foe in the fire Pip was next to', () => {
    const p = friend('pip'), o = foe('orc-veteran'), e = arena([[p, 5, 5], [o, 8, 5]], new LoadedDice([d20(1), [4, 6]])), hp = o.hp;
    e.spills.push({ kind: 'oil', cells: new Set(['5,5']), dc: 15, until: 9 });
    act(e, p, 'signature', { creatures: [o.id] });
    expect(o.hp).toBe(hp - 4); expect(p.hp).toBe(p.maxHp);
  });
  test('won’t take on something twice his size', () => { const p = friend('pip'), big = foe('skeletal-giant'), e = arena([[p, 5, 5], [big, 8, 5]]), { aim } = offered(e, p)!; expect(aim.kind === 'creature' && aim.why(big)).toBe('Too big'); });
});

test('Encore gives a friend four actions, once', () => {
  const f = friend('fizzwick'), m = hero('maren'), wolf = foe('wolf'), e = arena([[f, 5, 5], [m, 6, 5], [wolf, 15, 15]]), most: number[] = [];
  wolf.hp = wolf.maxHp = 9999;
  act(e, f, 'signature', { creatures: [m.id] });
  const flow = e.run(); let step = flow.next();
  while (!step.done && most.length < 2) { if ('ask' in step.value) { if (step.value.ask.id === m.id && step.value.ask.kind === 'turn') most.push(m.turn.actions); step = flow.next(step.value.ask.kind === 'turn' ? { action: 'end' } : false); } else step = flow.next(); }
  expect(most).toEqual([4, 3]);
});

test('I’ve Read Ahead spoils one roll, and the odds say so', () => {
  const i = friend('ilyrene'), o = foe('orc-veteran'), m = hero('maren'), e = arena([[i, 5, 5], [o, 8, 5], [m, 9, 5]], new LoadedDice([d20(19), d20(2)])), miss = strikePreview(e, o, o.attacks[0]!, m).odds[2];
  act(e, i, 'signature', { creatures: [o.id] });
  expect(strikePreview(e, o, o.attacks[0]!, m).odds[2]).toBeCloseTo(1 - (1 - miss) ** 2);
  const { result } = drive(e.save(o, 'will', 15, []));
  expect(result).toBeLessThan(2);
  expect(o.effects.some((x) => x.id === 'foretold')).toBe(false);
});

test('the computer finds a use for each of them, sooner or later', () => {
  for (const id of MATES) {
    let used = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const c = friend(id), all = [c, hero(id === 'maren' ? 'grukka' : 'maren'), hero(id === 'brannoch' ? 'pip' : 'brannoch')], foes = [foe('orc-veteran'), foe('orc-scrapper', 1), foe('orc-scrapper', 2)];
      const e = arena([[all[0]!, 4, 4], [all[1]!, 5, 5], [all[2]!, 4, 6], [foes[0]!, 8, 4], [foes[1]!, 8, 5], [foes[2]!, 8, 6]], new SeededRng(seed));
      drive(e.run(), autoplay(e));
      if (c.used.has('signature')) used++;
    }
    expect(used, id).toBeGreaterThan(0);
  }
});
