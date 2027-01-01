import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { type Creature, condition } from '../../src/rules/creature';
import { LoadedDice, act, arena, d20, drive, foe, hero } from './harness';

const watching = (c: Creature) => c.effects.some(x => x.id === 'watch');
const left = (x: number, end: number) => Array.from({ length: x - end + 1 }, (_, i) => ({ x: x - i, y: 5 }));

test('a hero can watch their own approach and use one reaction before the enemy can strike', () => {
  const m = hero('maren'), w = foe('wolf');
  const e = arena([[m, 5, 5], [w, 8, 5]], new LoadedDice([d20(14), [5, 8]]));
  act(e, m, 'watch', { creatures: [m.id] });
  expect([watching(m), m.turn.actions, m.reaction]).toEqual([true, 2, true]);
  e.active = w;
  const { events, asks } = drive(e.walk(w, left(8, 6)));
  expect(asks).toMatchObject([{ name: 'Keep Watch', id: m.id }]);
  expect(events.some(ev => ev.t === 'swing' && ev.id === m.id && ev.target === w.id)).toBe(true);
  expect([watching(m), m.reaction, m.turn.attacks]).toEqual([false, false, 0]);
  expect(w.hp).toBeLessThan(w.maxHp);
});

test('declining once lets the next target through the same watched approach trigger a new offer', () => {
  const m = hero('maren'), a = foe('wolf'), b = foe('wolf', 1), pip = hero('pip');
  const e = arena([[m, 5, 4], [pip, 5, 5], [a, 8, 5], [b, 8, 4]]);
  act(e, m, 'watch', { creatures: [pip.id] });
  const first = drive(e.walk(a, left(8, 6)), () => false);
  expect(first.asks).toHaveLength(1);
  expect(watching(m) && m.reaction).toBe(true);
  const second = drive(e.walk(b, left(8, 6).map(p => ({ ...p, y: 4 }))));
  expect(second.asks).toHaveLength(1);
  expect(m.reaction).toBe(false);
});

test('Steps, forced movement, leaving a square and an approach beyond the weapon are safe', () => {
  for (const mode of ['step', 'forced', 'leaving', 'far', 'restrained']) {
    const m = hero('maren'), w = foe('wolf'), pip = hero('pip');
    const holder = foe('wolf', 1);
    const e = arena([[m, mode === 'far' ? 4 : 5, 4], [pip, 5, 5], [w, 7, 5], [holder, 5, 3]]);
    m.feats.delete('reactive-strike');
    act(e, m, 'watch', { creatures: [pip.id] });
    expect(watching(m)).toBe(true);
    if (mode === 'restrained') e.apply(m, { id: 'bound', name: 'Bound', source: holder.id, condition: { id: 'restrained', value: 1 } });
    const route = left(7, 6);
    if (mode === 'leaving') { route.reverse(); w.pos = route[0]!; }
    expect(drive(e.walk(w, route, { step: mode === 'step', forced: mode === 'forced' })).asks, mode).toEqual([]);
  }
});

test('a bow covers a distant friend and uses the penalty for attacks already taken', () => {
  const g = hero('grukka'), pip = hero('pip'), w = foe('wolf');
  const e = arena([[g, 1, 4], [pip, 7, 5], [w, 10, 5]]);
  act(e, g, 'swap');
  g.turn.attacks = 1;
  act(e, g, 'watch', { creatures: [pip.id] });
  expect(watching(g)).toBe(true);
  const { asks } = drive(e.walk(w, left(10, 8)));
  expect(asks[0]).toMatchObject({ id: g.id, name: 'Keep Watch', prompt: expect.stringContaining('−5') });
  expect(g.turn.attacks).toBe(1);
});

test('a weapon swap or another reaction cancels a watch and an enemy cannot be the ward', () => {
  for (const method of ['swap', 'block']) {
    const m = hero(method === 'swap' ? 'grukka' : 'maren'), w = foe('wolf'), e = arena([[m, 5, 5], [w, 7, 5]]);
    act(e, m, 'watch', { creatures: [w.id] });
    expect(m.turn.actions).toBe(3);
    act(e, m, 'watch', { creatures: [m.id] });
    expect(actionsFor(e, m).find(x => x.id === 'watch')?.blocked).toBeTruthy();
    if (method === 'swap') act(e, m, 'swap');
    else {
      act(e, m, 'raise-shield');
      drive(e.harm(m, [{ type: 'slashing', amount: 4 }], w, { strike: true }));
      expect(condition(m, 'prone')).toBe(0);
      expect(m.reaction).toBe(false);
    }
    expect(watching(m)).toBe(false);
    expect(drive(e.walk(w, left(7, 6))).asks).toEqual([]);
  }
});
