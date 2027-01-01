import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { toCreature } from '../../src/rules/character';
import { SPELLS, spellText } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const wizard = PREMADES.find(b => b.id === 'ilyrene')!;
const volley = (cost: number) => 'cast:force-barrage:' + (cost - 1);
const rolls = (n: number, die: number) => Array.from({ length: n }, (): [number, number] => [die, 4]);

test.each([1, 3, 5, 7, 8, 9, 10])('Force Bolt heightens at the same ranks but always fires one bolt at level %i', level => {
  const mage = toCreature({ ...wizard, level }), a = foe('wight'), b = foe('wight', 1);
  const n = level < 5 ? 1 : level < 9 ? 2 : 3, dice = new LoadedDice(rolls(n, 4));
  const e = arena([[mage, 2, 2], [a, 8, 2], [b, 2, 7]], dice);
  const bolt = actionsFor(e, mage).find(x => x.spell === 'force-bolt')!;
  expect(bolt.desc).toContain(`${n}d4+${n} force`);
  expect(bolt.effect!(a)).toContain(`${2 * n}–${5 * n} damage`);
  const focus = mage.caster!.focus;
  expect(act(e, mage, bolt.id, { creatures: [a.id, b.id] }).events).toEqual([]);
  const { events } = act(e, mage, bolt.id, { creatures: [a.id] });
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [a.id] }));
  expect(a.maxHp - a.hp).toBe(n * 5);
  expect(mage.caster!.focus).toBe(focus - 1);
  expect(mage.caster!.spent).toEqual([]);
  expect(mage.turn.actions).toBe(2);
  expect(dice.left).toBe(0);
});

test.each([1, 2, 3])('every level advertises and fires the right number of shards for %i actions', cost => {
  for (let level = 1; level <= 10; level++) for (const die of [1, 4]) {
    const mage = toCreature({ ...wizard, level }), x = foe('wight');
    const n = cost * (level < 5 ? 1 : level < 9 ? 2 : 3);
    const dice = new LoadedDice(rolls(n, die));
    const e = arena([[mage, 2, 2], [x, 10, 2]], dice);
    const spell = actionsFor(e, mage).find(a => a.id === volley(cost))!;
    expect(spell.variant).toBe(n + (n === 1 ? ' shard' : ' shards'));
    expect(spell.desc).toBe(spellText(SPELLS['force-barrage']!, level));
    expect(spell.effect!(x)).toContain(`${2 * n}–${5 * n} damage`);
    expect(act(e, mage, spell.id, { creatures: Array(n + 1).fill(x.id) }).events).toEqual([]);
    expect(dice.left).toBe(n);
    const { events } = act(e, mage, spell.id, { creatures: [x.id] });
    expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: Array(n).fill(x.id) }));
    expect(events).toContainEqual(expect.objectContaining({ t: 'hurt', amount: n * (die + 1) }));
    expect(mage.turn.actions).toBe(3 - cost);
    expect(mage.turn.attacks).toBe(0);
    expect(mage.caster!.spent).toEqual(['force-barrage']);
    expect(dice.left).toBe(0);
  }
});

test('all 512 ways to aim nine shards at two foes keep the roll order and apply defenses once per foe', () => {
  const faces = [3, 2, 1, 4, 3, 1, 1, 2, 4];
  for (let mask = 0; mask < 512; mask++) {
    const mage = toCreature({ ...wizard, level: 9 }), a = foe('wight'), b = foe('wight', 1);
    a.weak = { force: 4 };
    b.resist = { all: 3, force: 5 };
    const dice = new LoadedDice(faces.map(n => [n, 4]));
    const e = arena([[mage, 2, 2], [a, 8, 2], [b, 2, 8]], dice);
    const ids = faces.map((_, i) => (mask & (1 << i)) ? a.id : b.id);
    const { events } = act(e, mage, volley(3), { creatures: ids });
    const sum = (id: string) => faces.reduce((n, face, i) => n + (ids[i] === id ? face + 1 : 0), 0);
    expect(a.maxHp - a.hp).toBe(mask ? sum(a.id) + 4 : 0);
    expect(b.maxHp - b.hp).toBe(Math.max(0, sum(b.id) - 5));
    expect(events.filter(x => x.t === 'hurt')).toHaveLength(new Set(ids).size);
    expect(dice.left).toBe(0);
  }
});

test('Courageous Anthem adds one damage per target, even with a second status bonus', () => {
  const mage = toCreature({ ...wizard, level: 5 }), bard = hero('fizzwick'), a = foe('wight'), b = foe('wight', 1);
  const e = arena([[mage, 2, 2], [bard, 3, 2], [a, 9, 2], [b, 2, 9]], new LoadedDice(rolls(6, 1)));
  act(e, bard, 'cast:courageous-anthem:0');
  e.apply(mage, { id: 'busker', name: 'A good tune', source: 'busker', mods: [{ stat: 'damage', type: 'status', value: 1, label: 'busker' }] });
  e.active = mage;
  const spell = actionsFor(e, mage).find(a => a.id === volley(3))!;
  expect(spell.effect!(a)).toContain('13–31 damage');
  const { events } = act(e, mage, spell.id, { creatures: [a.id, a.id, b.id] });
  expect(a.maxHp - a.hp).toBe(9);
  expect(b.maxHp - b.hp).toBe(5);
  expect(events).toContainEqual(expect.objectContaining({ detail: '9 force (8 rolled, +1 anthem)' }));
});

test('Charming Push reduces only its caster’s share of the volley, once', () => {
  const mage = toCreature(wizard), b = foe('cultist');
  const a = toCreature({ ...wizard, id: 'rival', subclass: 'mentalism' });
  a.side = 'foe';
  const save = d20(a.caster!.dc - mage.saves.will);
  const e = arena([[mage, 2, 2], [a, 6, 2], [b, 2, 6]], new LoadedDice([save, ...rolls(3, 2)]));
  act(e, a, 'cast:charming-push:0', { creatures: [mage.id] });
  e.active = mage;
  const spell = actionsFor(e, mage).find(a => a.id === volley(3))!;
  expect(spell.effect!(a, 2)).toContain('3–9 damage');
  expect(spell.effect!(b, 1)).toContain('2–5 damage');
  act(e, mage, spell.id, { creatures: [a.id, b.id] });
  expect(a.maxHp - a.hp).toBe(5);
  expect(b.maxHp - b.hp).toBe(3);
});

test('a single failed sight check loses a four-shard stack without moving it onto another foe', () => {
  const mage = toCreature({ ...wizard, level: 10 }), a = foe('wight'), b = foe('wight', 1);
  const dice = new LoadedDice([d20(2), d20(3), ...rolls(2, 4)]);
  const e = arena([[mage, 2, 2], [a, 8, 2], [b, 2, 8]], dice);
  drive(e.afflict(mage, 'dazzled', 1, a));
  const { events } = act(e, mage, volley(2), { creatures: [a.id, a.id, b.id] });
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [b.id, b.id] }));
  expect(a.hp).toBe(a.maxHp);
  expect(b.hp).toBe(b.maxHp - 10);
  expect(dice.left).toBe(0);
});

test('an enemy caster keeps its rank cap and a single Shield reaction blocks the combined roll', () => {
  const adept = foe('rift-adept'), target = hero('ilyrene');
  adept.level = 9;
  const e = arena([[adept, 8, 2], [target, 2, 2]], new LoadedDice(rolls(3, 3)));
  target.reaction = true;
  act(e, target, 'cast:shield:0');
  e.active = adept;
  expect(actionsFor(e, adept).find(a => a.id === volley(3))!.variant).toBe('3 shards');
  const { asks } = act(e, adept, volley(3), { creatures: [target.id] });
  expect(asks).toMatchObject([{ name: 'Shield Block', prompt: expect.stringContaining('12 damage incoming') }]);
  expect(target.maxHp - target.hp).toBe(7);
  expect(target.reaction).toBe(false);
});

test.each([false, true])('a level 8 split resumes and undoes with its own dice and shard limit · new rules %s', modern => {
  const { barrage, ...old } = FIGHT_RULES;
  const t = new Timeline({
    ...old, ...(modern && { barrage }), seed: 3, challenge: 'normal', scene: 'metro', time: 'night',
    party: [{ build: { ...wizard, level: 8 }, at: { x: 9, y: 6 } }],
    foes: [
      { id: 'cultist', at: { x: 9, y: 4 }, against: 8 },
      { id: 'goblin-warrior', at: { x: 7, y: 6 }, against: 8 },
      { id: 'wight', at: { x: 11, y: 6 }, against: 8 },
    ],
  });
  while ('event' in t.step) t.proceed();
  const before = t.mark;
  const action = volley(2), targets = ['foe-0', 'foe-1'];
  expect(t.canAnswer({ action, target: { creatures: [...targets, 'foe-2'] } })).toBe(modern);
  t.answer({ action, target: { creatures: targets } });
  const resumed = Timeline.resume(structuredClone(t.save()));
  expect(resumed.mark).toBe(modern ? 1767624619 : 1135788949);
  expect(targets.map(id => resumed.e.get(id).hp)).toEqual(modern ? [47, 12] : [46, 10]);
  const bolt = actionsFor(resumed.e, resumed.heroes[0]!).find(a => a.spell === 'force-bolt')!;
  expect(bolt.desc).toContain(modern ? '2d4+2' : '4d4+1');
  resumed.answer({ action: bolt.id, target: { creatures: ['foe-2'] } });
  const replayed = Timeline.resume(structuredClone(resumed.save()));
  expect(replayed.answers).toHaveLength(2);
  expect(replayed.e.get('foe-2').hp).toBe(modern ? 103 : 102);
  resumed.replay(undefined, 0, true);
  expect(resumed.mark).toBe(before);
  expect(targets.map(id => resumed.e.get(id).hp)).toEqual([55, 17]);
});
