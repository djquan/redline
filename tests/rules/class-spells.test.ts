import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { carried, carry } from '../../src/rules/carry';
import { toCreature } from '../../src/rules/character';
import { condition, type Creature } from '../../src/rules/creature';
import { SPELLS, spellsFor } from '../../src/rules/data/spells';
import { trainingFor } from '../../src/rules/data/training';
import { PREMADES } from '../../src/rules/premades';
import { areaCells, caughtIn, castingsLeft } from '../../src/rules/spellcasting';
import { act, arena, d20, foe, LoadedDice } from './harness';

const student = (id: string, level = 5) => toCreature({ ...PREMADES.find(b => b.id === id)!, level });
const action = (spell: string) => 'cast:' + spell + ':0';

test.each([
  ['ilyrene', 'gravity-well'],
  ['brannoch', 'dawn-bell'],
  ['fizzwick', 'miss-a-beat'],
] as const)('%s gets one class spell at five, separate from all expendable slots', (id, spell) => {
  const c = student(id), old = student(id, 4), x = foe('orc-veteran');
  const e = arena([[c, 5, 5], [x, 5, 8]]);
  const top = trainingFor({ ...PREMADES.find(b => b.id === id)!, level: 5 });
  expect(top?.id).toBe(spell);
  expect(top?.cost).toBe(2);
  expect(SPELLS[spell]!.rank).toBe(3);
  expect(spellsFor('arcane', 1).some(s => s.id === spell)).toBe(false);
  const card = (who: Creature) => actionsFor(e, who).find(a => a.id === action(spell));
  expect(card(old)).toBeUndefined();
  expect(card(c)?.badge).toBe('×1');
  c.feats.add('overflow');
  const start = carried(c);
  const result = act(e, c, action(spell), spell === 'gravity-well' ? { point: x.pos } : spell === 'miss-a-beat' ? { creatures: [x.id] } : {});
  expect(result.events).toContainEqual(expect.objectContaining({ t: 'cast', spell }));
  expect(c.turn.actions).toBe(1);
  expect(c.used.has('overflow')).toBe(false);
  expect(carried(c)).toEqual(start);
  expect(card(c)?.blocked).toContain('Used');
  expect(actionsFor(e, c).some(a => a.id === 'bond:' + spell)).toBe(false);
  const rested = carry(student(id), carried(c));
  expect(castingsLeft(rested, SPELLS[spell]!)).toBe(1);
});

test('Gravity Well pulls toward its chosen square and warns about friends in its path', () => {
  const w = student('ilyrene'), m = student('maren'), o = foe('orc-veteran'), p = { x: 9, y: 5 };
  const e = arena([[w, 2, 5], [o, 11, 5], [m, 9, 6]], new LoadedDice([[2, 6], [3, 6], [4, 6], [1, 6], d20(4), d20(20)]));
  const id = 'gravity-well';
  const cast = actionsFor(e, w).find(a => a.id === action(id))!;
  expect(cast?.preview?.(o).damage).toEqual([14, 28]);
  const cells = areaCells(e, w, cast.aim, p);
  const preview = caughtIn(e, w, SPELLS[id]!, cast.aim, cells);
  expect(preview.foes).toEqual([o]);
  expect(preview.friends).toEqual([m]);
  const start = o.hp;
  const result = act(e, w, cast.id, { point: p });
  expect(o.hp).toBeLessThanOrEqual(start - 10);
  expect(o.pos).toEqual(p);
  expect(m.pos).toEqual({ x: 9, y: 6 });
  expect(m.hp).toBe(m.maxHp);
  expect(result.events.filter(x => x.t === 'step')).toHaveLength(2);
  const senior = student('ilyrene', 10);
  expect(actionsFor(e, senior).find(a => a.id === cast.id)?.preview?.(o).damage).toEqual([21, 42]);
});

test('Dawn Bell restores the fallen, clears fear and only burns hostile undead', () => {
  const b = student('brannoch'), m = student('maren'), p = student('pip'), z = foe('zombie-shambler'), o = foe('orc-veteran', 1);
  const e = arena([[b, 4, 4], [m, 6, 4], [p, 4, 2], [o, 7, 4], [z, 4, 7]], new LoadedDice([[1, 8], [4, 8], [5, 8], d20(5)]));
  m.hp = 0; m.dying = 1;
  p.hp = 2;
  e.grid.at({ x: 4, y: 3 })!.sight = true;
  e.apply(b, { id: 'frightened', condition: { id: 'frightened', value: 2 }, name: 'Fear', source: z.id });
  const start = z.hp;
  const bell = actionsFor(e, b).find(a => a.id === action('dawn-bell'))!;
  expect(bell?.effect?.(m)).toContain('3d8');
  const preview = caughtIn(e, b, SPELLS['dawn-bell']!, bell.aim, areaCells(e, b, bell.aim, b.pos));
  expect(preview.foes).toEqual([z]);
  expect(preview.friends).toEqual([b, m]);
  expect(decide(e, b).action).toBe(bell.id);
  act(e, b, bell.id);
  expect(m.hp).toBe(10);
  expect(m.dying).toBe(0);
  expect(p.hp).toBe(2);
  expect(condition(b, 'frightened')).toBe(0);
  expect(o.hp).toBe(o.maxHp);
  expect(z.hp).toBeLessThanOrEqual(start - 10);
});

test('Miss a Beat denies one action next turn only to foes who miss the Will save', () => {
  const bard = student('fizzwick'), x = foe('orc-veteran'), y = foe('orc-veteran', 1);
  const e = arena([[bard, 3, 6], [x, 6, 6], [y, 8, 6]], new LoadedDice([[2, 6], [2, 6], [2, 6], d20(5), d20(20)]));
  const id = action('miss-a-beat');
  act(e, bard, id, { creatures: [x.id, x.id] });
  expect(bard.turn.actions).toBe(3);
  act(e, bard, id, { creatures: [x.id, y.id] });
  expect(condition(x, 'slowed')).toBe(1);
  expect(x.effects.find(f => f.id === 'slowed')?.expires).toEqual({ when: 'end', who: x.id, turns: 1 });
  expect(x.hp).toBeLessThanOrEqual(x.maxHp - 6);
  expect(condition(y, 'slowed')).toBe(0);
  expect(y.hp).toBe(y.maxHp);
});
