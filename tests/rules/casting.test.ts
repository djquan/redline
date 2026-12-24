import { test, expect } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { act, arena, foe, hero } from './harness';

test('a multi-target arc cannot hit the same creature twice or consume a turn on a bad target', () => {
  const w = hero('ilyrene'), a = foe('zombie-shambler');
  const e = arena([[w, 2, 2], [a, 5, 2]]);
  for (const ids of [[a.id, a.id], ['ghost']]) {
    expect(act(e, w, 'cast:electric-arc:0', { creatures: ids }).events).toEqual([]);
    expect(w.turn.actions).toBe(3);
    expect(a.hp).toBe(a.maxHp);
  }
});

test('a single target still receives all three Force Barrage shards', () => {
  const w = hero('ilyrene'), a = foe('zombie-shambler');
  const e = arena([[w, 2, 2], [a, 5, 2]]);
  act(e, w, 'cast:force-barrage:2', { creatures: [a.id] });
  expect(w.turn.actions).toBe(0);
  expect(a.maxHp - a.hp).toBeGreaterThanOrEqual(6);
});

test('every variable casting names a distinct choice, including a spell with extra reach', () => {
  const c = hero('brannoch'), w = hero('ilyrene');
  const e = arena([[w, 2, 2], [c, 2, 4]]);
  const labels = (id: string) => actionsFor(e, c).filter(a => a.spell === id).map(a => a.variant);
  expect(labels('heal')).toEqual(['Touch', '30 ft', 'All']);
  c.turn.shape = 'reach';
  expect(labels('heal')).toEqual(['35 ft', '60 ft', 'All']);
  expect(actionsFor(e, w).filter(a => a.spell === 'force-barrage').map(a => a.variant)).toEqual(['1 shard', '2 shards', '3 shards']);
});
