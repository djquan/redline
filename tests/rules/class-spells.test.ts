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
import { act, arena, d20, drive, foe, LoadedDice } from './harness';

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

test('Still Point spares friends in the preview and actual burst, and trips foes drawn to the center', () => {
  const w = student('ilyrene', 7), m = student('maren', 7), o = foe('orc-veteran');
  w.feats.add('still-point');
  o.maxHp = o.hp = 160;
  const e = arena([[w, 2, 5], [m, 8, 6], [o, 10, 5]], new LoadedDice([[2, 6], [3, 6], [4, 6], [1, 6], [2, 6], d20(3)]));
  const point = { x: 8, y: 5 }, spell = SPELLS['gravity-well']!;
  const cast = actionsFor(e, w).find(a => a.id === action(spell.id))!;
  expect(cast.desc).toContain('foes only');
  expect(cast.desc).not.toContain('friends and foes');
  expect(caughtIn(e, w, spell, cast.aim, areaCells(e, w, cast.aim, point)).friends).toHaveLength(0);
  const { events } = act(e, w, cast.id, { point });
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [o.id] }));
  expect(m.hp).toBe(m.maxHp);
  expect(condition(m, 'prone')).toBe(0);
  expect(o.pos).toEqual(point);
  expect(condition(o, 'prone')).toBe(1);
});

test('Morning Call ends persistent damage, keeps Fox Stitch in reserve and respects a grip', () => {
  const b = student('brannoch', 7), m = student('maren', 7), p = student('pip', 7), x = foe('orc-veteran');
  b.feats.add('morning-call');
  m.feats.add('fox-stitch');
  const e = arena([[b, 4, 4], [m, 6, 4], [p, 5, 4], [x, 6, 5]]);
  m.hp = 0; m.dying = 1;
  for (const f of [m, p]) e.apply(f, { id: 'prone', name: 'Prone', condition: { id: 'prone', value: 1 }, source: x.id });
  e.apply(p, { id: 'grabbed', name: 'Grabbed', condition: { id: 'grabbed', value: 1 }, source: x.id });
  b.persistent = { bleed: '1d4', fire: '1d6' }; x.persistent = { fire: '1d6' };
  const id = action('dawn-bell');
  expect(actionsFor(e, b).find(a => a.id === id)?.desc).toContain('persistent damage');
  act(e, b, id);
  expect(m.hp).toBeGreaterThan(0);
  expect(m.used.has('fox-stitch')).toBe(false);
  expect(condition(m, 'prone')).toBe(0);
  expect(condition(p, 'prone')).toBe(1);
  expect(b.persistent).toEqual({});
  expect(x.persistent).toEqual({ fire: '1d6' });
});

test('Counterpoint starts a two-round anthem with Miss a Beat and never shortens a longer one', () => {
  const b = student('fizzwick', 7), m = student('maren', 7), p = student('pip', 7), x = foe('orc-veteran');
  b.feats.add('counterpoint'); b.feats.add('rallying-anthem');
  const e = arena([[b, 2, 4], [m, 6, 4], [p, 16, 4], [x, 5, 5]]);
  const anthem = (c: Creature) => c.effects.find(f => f.id === 'anthem')?.expires;
  b.turn.lingering = 3;
  act(e, b, action('courageous-anthem'));
  expect(anthem(m)?.turns).toBe(3);
  e.drop(b, 'anthem');
  const id = action('miss-a-beat');
  expect(actionsFor(e, b).find(a => a.id === id)?.desc).toContain('Courageous Anthem');
  act(e, b, id, { creatures: [x.id] });
  expect(b.turn.actions).toBe(0);
  expect(anthem(b)).toEqual({ when: 'start', who: b.id, turns: 2 });
  expect(anthem(m)?.turns).toBe(3);
  expect(anthem(p)).toBeUndefined();
  expect(anthem(x)).toBeUndefined();
  expect(e.mods(b, 'ac').total).toBe(1);
});

const apprentice = (i: number, lesson: string) => toCreature({ ...PREMADES[i]!, level: 9, learned: [lesson] });

test('Whistle Stop drives the far foe first so the nearer one has room, leaving friends alone', () => {
  const id = 'whistle-stop', b = apprentice(5, id), m = student('maren'), o = foe('orc-veteran'), p = foe('orc-veteran', 1);
  const dice = new LoadedDice([[2, 8], [3, 8], [4, 8], [3, 8], [2, 8], d20(1), d20(1)]);
  const e = arena([[b, 3, 5], [m, 5, 6], [o, 4, 5], [p, 5, 5]], dice);
  o.hp = p.hp = 80;
  m.reaction = o.reaction = p.reaction = true;
  const card = () => actionsFor(e, b).find(a => a.id === action(id))!;
  expect(b.caster!.classSpells).toEqual(['miss-a-beat', id]);
  expect(card().provokes).toBe(false);
  const cells = areaCells(e, b, card().aim, p.pos);
  expect(cells).toContainEqual(m.pos);
  expect(caughtIn(e, b, SPELLS[id]!, card().aim, cells)).toEqual({ friends: [], foes: [o, p] });
  const before = carried(b);
  const result = act(e, b, action(id), { point: p.pos });
  expect(result.asks).toEqual([]);
  expect([o.pos.x, p.pos.x, o.hp, p.hp]).toEqual([6, 7, 52, 52]);
  expect([m.hp, m.reaction, o.reaction, p.reaction]).toEqual([m.maxHp, true, false, false]);
  expect(carried(b)).toEqual(before);
  expect(card().blocked).toBe('Used this fight');
  expect(b.turn.actions).toBe(1);
  expect(dice.left).toBe(0);
});

test('a save halves the sound wave and holds ground, a critical save keeps the reaction too', () => {
  const id = 'whistle-stop', b = apprentice(5, id), x = foe('orc-veteran'), y = foe('orc-veteran', 1);
  const e = arena([[b, 3, 5], [x, 5, 5], [y, 6, 5]], new LoadedDice([[4, 8], [4, 8], [4, 8], [4, 8], [4, 8], d20(20), d20(12)]));
  x.saves.fort = y.saves.fort = b.caster!.dc - 10;
  x.hp = y.hp = 50;
  x.reaction = y.reaction = true;
  act(e, b, action(id), { point: x.pos });
  expect([x.pos.x, x.hp, x.reaction, y.pos.x, y.hp, y.reaction]).toEqual([5, 40, false, 6, 50, true]);
});

test('an automated bard picks the safe cone when a passenger is standing in the middle', () => {
  const b = apprentice(5, 'whistle-stop'), m = student('maren'), o = foe('orc-veteran'), p = foe('orc-veteran', 1);
  const e = arena([[b, 3, 5], [m, 5, 6], [o, 4, 5], [p, 5, 5]]);
  o.hp = p.hp = 100;
  expect(decide(e, b).action).toBe(action('whistle-stop'));
});

test('Promised Return holds until a blow would drop the rider, even if the cleric is down by then', () => {
  const id = 'promised-return', b = apprentice(2, id), g = student('grukka', 9), x = foe('wolf');
  const e = arena([[b, 1, 5], [g, 7, 5], [x, 8, 5]]);
  const hit = (t: Creature, amount: number) => drive(e.harm(t, [{ type: 'force', amount }], x));
  g.hp = 10;
  const card = () => actionsFor(e, b).find(a => a.id === action(id))!;
  expect(card().effect?.(g)).toContain('Stay at 1 HP');
  act(e, b, action(id), { creatures: [g.id] });
  expect(card().blocked).toBe('Used this fight');
  expect(b.turn.actions).toBe(2);
  hit(g, 9);
  expect(g.hp).toBe(1);
  expect(g.effects.some(f => f.id === id)).toBe(true);
  hit(b, b.hp);
  expect(b.hp).toBe(0);
  const saved = hit(g, 77);
  expect(saved.events.some(f => f.t === 'down' || f.t === 'revived')).toBe(false);
  expect(saved.events).toContainEqual({ t: 'healed', id: g.id, source: b.id, amount: 24 });
  expect([g.hp, g.wounded, g.used.has('orc-ferocity'), g.effects.some(f => f.id === id)]).toEqual([25, 0, false, false]);
  hit(g, 77);
  expect([g.hp, g.wounded, g.used.has('orc-ferocity')]).toEqual([1, 1, true]);
});

test('Promised Return brings a fallen ally around immediately instead of warding them', () => {
  const id = 'promised-return', b = apprentice(2, id), m = student('maren', 9), x = foe('wolf');
  const e = arena([[b, 1, 5], [m, 7, 5], [x, 8, 5]]);
  drive(e.harm(m, [{ type: 'piercing', amount: m.hp }], x));
  const card = actionsFor(e, b).find(a => a.id === action(id))!;
  expect(card.effect?.(m)).toMatch(/24 HP/);
  expect(decide(e, b)).toEqual({ action: action(id), target: { creatures: [m.id] } });
  act(e, b, action(id), { creatures: [m.id] });
  expect([m.hp, m.dying, m.wounded, m.effects.some(f => f.id === id)]).toEqual([24, 0, 1, false]);
});

test('the ward respects line of sight and works on the cleric and escorted passengers', () => {
  for (const self of [true, false]) {
    const id = 'promised-return', b = apprentice(2, id), guest = foe('ruffian-foe'), x = foe('wolf', 1);
    guest.side = 'party'; guest.guest = true;
    const e = arena([[b, 5, 5], [guest, 7, 5], [x, 8, 5]]);
    e.grid.at({ x: 6, y: 5 })!.sight = true;
    act(e, b, action(id), { creatures: [guest.id] });
    act(e, b, action(id), { creatures: [x.id] });
    expect(b.used.has(id)).toBe(false);
    e.grid.at({ x: 6, y: 5 })!.sight = false;
    const target = self ? b : guest;
    act(e, b, action(id), { creatures: [target.id] });
    drive(e.harm(target, [{ type: 'force', amount: target.hp }], undefined));
    expect(target.hp).toBe(Math.min(25, target.maxHp));
    expect(target.dead).toBe(false);
  }
});

test('Fold the Map frees the wizard and only hits foes at the departure point', () => {
  const id = 'fold-the-map', w = apprentice(3, id), m = student('maren'), x = foe('orc-veteran'), y = foe('orc-veteran', 1);
  const e = arena([[w, 3, 5], [m, 3, 6], [x, 4, 5], [y, 9, 6]],
    new LoadedDice([[2, 6], [4, 6], [3, 6], [1, 6], d20(1)]));
  const to = { x: 9, y: 5 };
  x.reaction = true;
  drive(e.afflict(w, 'grabbed', 1, x));
  e.grid.at({ x: 6, y: 5 })!.blocked = true;
  const cast = actionsFor(e, w).find(a => a.id === action(id))!;
  expect(cast.aim.kind).toBe('move');
  expect(cast.provokes).toBe(false);
  const cells = areaCells(e, w, cast.aim, to);
  expect(caughtIn(e, w, SPELLS[id]!, cast.aim, cells)).toEqual({ foes: [x], friends: [] });
  const hp = x.hp, before = carried(w);
  const result = act(e, w, action(id), { point: to });
  expect(result.events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [x.id], point: to }));
  expect(result.asks).toEqual([]);
  expect([x.hp, y.hp, m.hp, x.reaction, condition(w, 'grabbed')]).toEqual([hp - 20, y.maxHp, m.maxHp, true, 0]);
  expect(w.pos).toEqual(to);
  expect(carried(w)).toEqual(before);
  expect(w.turn.actions).toBe(2);
  expect(w.used.has(id)).toBe(true);
});

test('a wizard can cross a pit, but not a solid wall or a crowded landing, and fire still burns', () => {
  const id = 'fold-the-map', w = apprentice(3, id), x = foe('wolf');
  const e = arena([[w, 4, 5], [x, 8, 5]]);
  const pit = { x: 6, y: 5 }, wall = { x: 4, y: 7 }, to = { x: 10, y: 5 };
  e.grid.at(pit)!.blocked = true;
  e.grid.at(wall)!.sight = true;
  for (const point of [w.pos, pit, wall, x.pos, { x: 4, y: 8 }, { x: 11, y: 5 }]) {
    act(e, w, action(id), { point });
    expect(w.used.has(id)).toBe(false);
  }
  e.slicken([to], 15, 'oil');
  drive(e.ignite([to]));
  act(e, w, action(id), { point: to });
  expect(w.pos).toEqual(to);
  expect(w.hp).toBeLessThan(w.maxHp);
});

test('a cornered wizard jumps into clear casting range without drawing strikes', () => {
  const id = 'fold-the-map', w = apprentice(3, id), x = foe('orc-veteran'), y = foe('orc-veteran', 1);
  const e = arena([[w, 4, 5], [x, 4, 4], [y, 4, 6]]);
  x.reaction = y.reaction = true;
  const pick = decide(e, w);
  expect(pick.action).toBe(action(id));
  expect([x, y].every(v => e.gap(w, v, pick.target!.point) > 10)).toBe(true);
  expect([x, y].some(v => e.gap(w, v, pick.target!.point) <= 30 && e.sees(w, v, pick.target!.point))).toBe(true);
});
