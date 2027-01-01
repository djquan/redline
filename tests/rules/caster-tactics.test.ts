import { expect, test } from 'vitest';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { Encounter } from '../../src/rules/encounter';
import { PREMADES } from '../../src/rules/premades';
import { arena, foe } from './harness';

const wizard = PREMADES.find(b => b.id === 'ilyrene')!;

test('a wizard facing the Motorman values heightened damage above a succession of weak staff swings', () => {
  const c = toCreature({ ...wizard, id: 'you', level: 4, subclass: 'unified',
    cantrips: ['daze', 'light', 'void-warp', 'caustic-blast', 'electric-arc'], spells: ['sure-strike', 'enfeeble'] });
  const driver = foe('wight');
  const a = arena([[c, 5, 5], [driver, 6, 5]]);
  const e = new Encounter(a.grid, a.creatures, a.rng, undefined, { goal: { kind: 'leader', id: driver.id } });
  e.active = c;
  expect(decide(e, c)).toEqual({ action: 'cast:caustic-blast:0', target: { point: driver.pos } });
});

test('a caster spends one prepared barrage for a full volley and saves actions on the finishing shot', () => {
  const c = toCreature({ ...wizard, id: 'you', level: 10 });
  const target = foe('wight');
  const e = arena([[c, 1, 5], [target, 17, 5]]);
  const volley = () => decide(e, c).action;
  expect(volley()).toBe('cast:force-barrage:2');
  target.hp = 16;
  expect(volley()).toBe('cast:force-barrage:1');
  target.hp = 5;
  expect(volley()).toBe('cast:force-barrage:0');
});

test('a single action can finish two distant foes and concentrate enough shards to beat resistance', () => {
  const c = toCreature({ ...wizard, id: 'you', level: 9 });
  const a = foe('wight'), b = foe('wight', 1), immune = foe('wight', 2);
  const e = arena([[c, 1, 5], [a, 17, 5], [b, 17, 7], [immune, 17, 8]]);
  c.turn.actions = 1;
  a.hp = b.hp = 3;
  a.resist = { force: 4 };
  immune.hp = 1;
  immune.immune = [...immune.immune, 'force'];
  expect(decide(e, c)).toEqual({ action: 'cast:force-barrage:0', target: { creatures: [a.id, a.id, b.id] } });
});
