import { expect, test } from 'vitest';
import { board, clear, rider } from '../../src/game/run';
import { Timeline } from '../../src/game/timeline';
import { PREMADES } from '../../src/rules/premades';
import { arena, drive, foe } from './harness';

const alone = (id: string) => board([PREMADES.find(p => p.id === id)!], 13);

test('a single fare protects the rider until their first decision, including repeated incoming damage', () => {
  const wizard = rider(alone('ilyrene').riders[0]!), enemy = foe('orc-veteran');
  const e = arena([[wizard, 3, 3], [enemy, 3, 4]]);
  for (let i = 0; i < 2; i++) {
    drive(e.harm(wizard, [{ type: 'force', amount: 40 }], enemy));
    expect(wizard.hp).toBe(1);
    expect(wizard.wounded).toBe(0);
    expect(wizard.dying).toBe(0);
  }
});

test('a lone rider who has had a decision can fall even before the turn ends', () => {
  const r = alone('ilyrene').riders[0]!;
  const t = new Timeline({ scene: 'metro', time: 'night', seed: 55,
    party: [{ ...r, at: { x: 4, y: 6 } }], foes: [{ id: 'orc-veteran', at: { x: 5, y: 6 } }] });
  while ('event' in t.step || ('ask' in t.step && t.step.ask.kind !== 'turn')) {
    if ('event' in t.step) t.proceed(); else t.answer(false);
  }
  expect(t.step).toHaveProperty('ask.kind', 'turn');
  drive(t.e.harm(t.heroes[0]!, [{ type: 'force', amount: 40 }], t.e.get('foe-0')));
  expect(t.heroes[0]!.hp).toBe(0);
});

test('an older lone rider and a full party retain their original combat rules', () => {
  const run = alone('ilyrene'), legacy = run.riders[0]!;
  const { build, state, boons } = legacy;
  for (const r of [{ build, state, boons }, ...board(PREMADES.slice(0, 4), 13).riders]) {
    const c = rider(r), enemy = foe('orc-veteran');
    const e = arena([[c, 2, 2], [enemy, 2, 3]]);
    drive(e.harm(c, [{ type: 'force', amount: 50 }], enemy));
    expect(c.hp).toBe(0);
  }
});

test.each(['ilyrene', 'fizzwick', 'brannoch'])('%s gets one spent spell back, even on a ticket with a find', id => {
  const run = alone(id), seat = run.riders[0]!, c = rider(seat);
  const k = c.caster!;
  if (k.kind === 'prepared') k.spent = k.spells.slice(0, 2);
  else k.slots = 0;
  const left = (x: typeof k) => x.slots - x.spent.length;
  const before = left(k);
  run.at = 1;
  clear(run, [c]);
  expect(left(rider(seat).caster!)).toBe(before + 1);
  expect(left(k)).toBe(before);
});
