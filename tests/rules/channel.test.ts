import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import type { Channel } from '../../src/rules/channel';
import { toCreature } from '../../src/rules/character';
import type { Creature } from '../../src/rules/creature';
import { SPELLS, spellText } from '../../src/rules/data/spells';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { areaCells, caughtIn } from '../../src/rules/spellcasting';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const cleric = (font: Channel, level = 1) => toCreature({ ...PREMADES.find(b => b.id === 'brannoch')!, font, level });
const guest = () => spawnGroup([{ id: 'zombie-brute', guest: true }])[0]!;
const target = (c: Creature) => ({ creatures: [c.id] });

for (const font of ['heal', 'harm'] as const) {
  test.each([1, 3, 5, 7, 9])(`${font} scales only the healing bonus · level %i`, level => {
    const c = cleric(font, level), ally = font === 'heal' ? hero('maren') : guest();
    const rank = (level + 1) / 2;
    ally.hp = 1;
    ally.maxHp = 120;
    const rolls = new LoadedDice(Array.from({ length: 2 * rank }, () => [3, 8]));
    const e = arena([[c, 5, 5], [ally, 5, 6]], rolls);
    const two = actionsFor(e, c).find(a => a.id === `cast:${font}:1`)!;
    expect(two.effect!(ally)).toContain(`${rank}d8+${rank * 8}`);
    expect(two.desc).toContain(`+${rank * 8} HP`);
    act(e, c, two.id, target(ally));
    expect(ally.hp).toBe(1 + 11 * rank);
    act(e, c, `cast:${font}:0`, target(ally));
    expect(ally.hp).toBe(1 + 14 * rank);
    expect(rolls.left).toBe(0);
    expect(c.caster!.font!.left).toBe(2);
    expect(c.turn.actions).toBe(0);
  });

  test(`${font} uses its Hands feat on damage, adds no flat bonus and respects a Fortitude save`, () => {
    const c = cleric(font, 3), enemy = foe(font === 'heal' ? 'wight' : 'orc-veteran');
    c.feats.add(font === 'heal' ? 'healing-hands' : 'harming-hands');
    const die = c.caster!.dc - enemy.saves.fort;
    const e = arena([[c, 5, 5], [enemy, 9, 5]], new LoadedDice([[10, 10], [9, 10], d20(die)]));
    const two = actionsFor(e, c).find(a => a.id === `cast:${font}:1`)!;
    expect(spellText(SPELLS[font]!, c.level, c.feats)).toContain('2d10');
    expect(two.preview!(enemy).damage?.[0]).toBe(11 + (enemy.weak.vitality ?? 0));
    act(e, c, two.id, target(enemy));
    expect(enemy.hp).toBe(enemy.maxHp - 9 - (enemy.weak.vitality ?? 0));
  });

  test(`${font} keeps single-target spells from healing an enemy, attacking a friend or targeting constructs`, () => {
    const c = cleric(font), friend = font === 'heal' ? guest() : hero('maren');
    const enemy = foe(font === 'heal' ? 'cultist' : 'skeleton-guard', 1), construct = foe('ticket-hound', 2);
    enemy.hp--;
    const e = arena([[c, 5, 5], [friend, 5, 6], [enemy, 6, 5], [construct, 7, 5]], new LoadedDice([]));
    const two = actionsFor(e, c).find(a => a.id === `cast:${font}:1`)!;
    if (two.aim.kind !== 'creature') throw Error('Expected a single target');
    expect(two.aim.why(friend)).toBe('It would hurt a friend');
    expect(two.aim.why(enemy)).toBe('It would heal them');
    expect(two.aim.why(construct)).toContain('Constructs');
    for (const x of [friend, enemy, construct]) act(e, c, two.id, target(x));
    act(e, c, `cast:${font}:2`);
    expect(c.turn.actions).toBe(3);
    expect(c.caster!.font!.left).toBe(4);
  });
}

test('area Heal shares one roll across both sides, skips full HP and constructs, and stops at walls', () => {
  const c = cleric('heal'), ally = hero('maren'), enemy = foe('cultist'), z = foe('zombie-shambler', 1);
  const safe = foe('ghoul-stalker', 2), machine = foe('ticket-hound', 3);
  c.hp -= 3; ally.hp -= 8; enemy.hp -= 5; machine.hp--;
  const dice = new LoadedDice([[6, 8], d20(2)]);
  const e = arena([[c, 5, 5], [ally, 4, 5], [enemy, 6, 5], [z, 5, 7], [safe, 5, 1], [machine, 6, 7], [hero('grukka'), 6, 6]], dice);
  e.grid.at({ x: 5, y: 3 })!.sight = true;
  const a = actionsFor(e, c).find(a => a.id === 'cast:heal:2')!;
  const cells = areaCells(e, c, a.aim, c.pos);
  expect(caughtIn(e, c, SPELLS.heal!, a.aim, cells)).toEqual({ friends: [c, ally], foes: [enemy, z] });
  const { events } = act(e, c, a.id);
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [c.id, ally.id, enemy.id, z.id] }));
  expect(c.hp).toBe(c.maxHp);
  expect(ally.hp).toBe(ally.maxHp - 2);
  expect(enemy.hp).toBe(enemy.maxHp);
  expect(machine.hp).toBe(machine.maxHp - 1);
  expect(z.hp).toBe(z.maxHp - 11);
  expect(safe.hp).toBe(safe.maxHp);
  expect(dice.left).toBe(0);
});

test('Harm spares its living caster but can burn a friend and restore an undead foe', () => {
  const c = cleric('harm'), ally = hero('maren'), enemy = foe('cultist'), z = foe('zombie-brute', 1);
  z.hp -= 10;
  const e = arena([[c, 5, 5], [ally, 4, 5], [enemy, 6, 5], [z, 5, 7]], new LoadedDice([[7, 8], d20(10), d20(9)]));
  const { events } = act(e, c, 'cast:harm:2');
  expect(events).toContainEqual(expect.objectContaining({ t: 'cast', targets: [ally.id, enemy.id, z.id] }));
  expect(c.hp).toBe(c.maxHp);
  expect(ally.hp).toBe(ally.maxHp - 3);
  expect(enemy.hp).toBe(enemy.maxHp - 7);
  expect(z.hp).toBe(z.maxHp - 3);
});

test('an area Heal can revive a friend without triggering Shared Light on the caster', () => {
  const c = cleric('heal'), ally = hero('maren'), enemy = foe('orc-veteran');
  const e = arena([[c, 5, 5], [ally, 6, 5], [enemy, 8, 5]], new LoadedDice([[4, 8]]));
  c.feats.add('shared-light');
  drive(e.harm(ally, [{ amount: 23, type: 'fire' }], enemy));
  expect(ally.dying).toBe(1);
  const { events } = act(e, c, 'cast:heal:2');
  expect(ally.hp).toBe(4);
  expect(ally.dying).toBe(0);
  expect(ally.wounded).toBe(1);
  expect(events.filter(x => x.t === 'healed')).toHaveLength(1);
});

test('an undead friend can receive Harm from a sickened cleric without making a save', () => {
  const c = cleric('harm'), ally = guest(), enemy = foe('cultist', 1);
  ally.hp -= 14;
  const e = arena([[c, 5, 5], [ally, 7, 5], [enemy, 4, 5]], new LoadedDice([[6, 8]]));
  drive(e.afflict(c, 'sickened', 1, enemy));
  const { events } = act(e, c, 'cast:harm:1', target(ally));
  expect(ally.hp).toBe(ally.maxHp);
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('Spell DC'))).toBe(false);
});

test('Healer’s Blessing adds to the forecast and Shared Light returns half the heightened spell', () => {
  const c = cleric('heal', 3), ally = hero('maren');
  c.feats.add('shared-light');
  c.hp = ally.hp = 1;
  ally.maxHp = 60;
  const e = arena([[c, 5, 5], [ally, 6, 5]], new LoadedDice([[4, 8], [3, 8]]));
  e.apply(ally, { id: 'healers-blessing', name: 'Healer’s Blessing', source: c.id, good: true });
  const spell = actionsFor(e, c).find(a => a.id === 'cast:heal:1')!;
  expect(spell.effect!(ally)).toContain('2d8+18');
  act(e, c, spell.id, target(ally));
  expect(ally.hp).toBe(26);
  expect(c.hp).toBe(12);
});

test('a cleric can spend a last action channeling vitality against a nearby shambler', () => {
  const c = cleric('heal'), z = foe('zombie-shambler');
  const e = arena([[c, 5, 5], [z, 6, 5]]);
  c.turn.actions = 1;
  c.turn.attacks = 2;
  expect(decide(e, c)).toEqual({ action: 'cast:heal:0', target: target(z) });
});

test.each([true, false])('an area Heal and its replay agree on enemy healing · modern %s', modern => {
  const { channels, ...prior } = FIGHT_RULES;
  const line = new Timeline({
    ...prior, ...(modern && { channels }), scene: 'metro', time: 'night', seed: 24, challenge: 'easy',
    party: [{ build: PREMADES[2]!, at: { x: 9, y: 6 } }, { build: PREMADES[0]!, at: { x: 8, y: 6 }, state: { hp: 14 } }],
    foes: [{ id: 'cultist', at: { x: 8, y: 5 } }, { id: 'zombie-shambler', at: { x: 9, y: 5 } }],
  }, [{ action: 'strike:main:longsword', target: { creatures: ['foe-0'] } }, { action: 'end' }]);
  expect(line.e.get('foe-0').hp).toBe(10);
  line.answer({ action: 'cast:heal:2' });
  const copy = Timeline.resume(structuredClone(line.save()));
  for (const t of [line, copy]) {
    while ('event' in t.step && t.e.get('foe-1').hp === 15) t.proceed();
    expect(t.e.get('maren').hp).toBe(17);
    expect(t.e.get('foe-0').hp).toBe(modern ? 13 : 10);
    expect(t.e.get('foe-1').hp).toBe(7);
    expect(t.report.healed).toBe(3);
  }
  expect(copy.save()).toEqual(line.save());
});
