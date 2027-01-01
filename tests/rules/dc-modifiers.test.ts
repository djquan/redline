import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { toCreature } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import { condition } from '../../src/rules/creature';
import { spawnGroup, toughen } from '../../src/rules/monster';
import { PREMADES, settle } from '../../src/rules/premades';
import { stenchAt } from '../../src/rules/sickness';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

test('only the worst status penalty counts on each side of a spell save', () => {
  const wizard = hero('ilyrene'), orc = foe('orc-veteran');
  const e = arena([[wizard, 4, 6], [orc, 7, 6]], new LoadedDice([d20(12)]));
  drive(e.afflict(wizard, 'sickened', 1, orc));
  drive(e.afflict(wizard, 'frightened', 2, orc));
  drive(e.afflict(orc, 'sickened', 1, wizard));
  const fear = actionsFor(e, wizard).find(a => a.spell === 'fear')!;
  const preview = fear.preview!(orc);
  expect(preview).toMatchObject({ dc: 15, bonus: 3, dcNotes: ['−2 frightened'], notes: ['−1 sickened'] });
  expect(preview.odds[0] + preview.odds[1]).toBeCloseTo(0.55);
  const { events } = act(e, wizard, fear.id, { creatures: [orc.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'Spell DC 15 (−2 frightened)' }));
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 12 +4 (−1 sickened) = 15 vs 15' }));
  expect(condition(orc, 'frightened')).toBe(1);
  e.drop(wizard, 'frightened');
  expect(fear.preview!(orc).dc).toBe(16);
  expect(wizard.caster!.dc).toBe(17);
});

test('healing a friend shows no saving throw DC and still restores the full roll', () => {
  const cleric = hero('brannoch'), ally = hero('maren'), orc = foe('orc-veteran');
  const e = arena([[cleric, 4, 6], [ally, 5, 6], [orc, 9, 6]], new LoadedDice([[5, 8]]));
  ally.hp -= 10;
  drive(e.afflict(cleric, 'sickened', 1, orc));
  const { events } = act(e, cleric, 'cast:heal:0', { creatures: [ally.id] });
  expect(ally.hp).toBe(ally.maxHp - 5);
  expect(events.some(ev => ev.t === 'log' && ev.detail?.includes('Spell DC'))).toBe(false);
});

test('a spell attack takes the attack penalty once and still targets AC', () => {
  const wizard = hero('ilyrene'), orc = foe('orc-veteran');
  const e = arena([[wizard, 4, 6], [orc, 7, 6]]);
  drive(e.afflict(wizard, 'frightened', 2, orc));
  const spell = actionsFor(e, wizard).find(a => a.spell === 'ignition')!;
  expect(spell.preview!(orc)).toMatchObject({ kind: 'attack', dc: orc.ac, bonus: wizard.caster!.attack - 2, notes: ['−2 frightened'] });
});

test('physical penalties affect the right class DC without changing an innate spell DC', () => {
  const rng = new SeededRng(1);
  const fighter = toCreature(settle({ ...PREMADES[0]!, ancestry: 'elf', ancestryFeat: 'otherworldly-magic' }, () => rng.next()));
  const rogue = hero('pip'), orc = foe('orc-veteran');
  const e = arena([[fighter, 4, 6], [rogue, 4, 5], [orc, 7, 6]]);
  for (const c of [fighter, rogue]) {
    drive(e.afflict(c, 'clumsy', 3, orc));
    drive(e.afflict(c, 'enfeebled', 2, orc));
    drive(e.afflict(c, 'frightened', 1, orc));
  }
  expect(e.dc(fighter, 'class').total).toBe(fighter.classDc - 2);
  expect(e.dc(rogue, 'class').total).toBe(rogue.classDc - 3);
  expect(e.dc(fighter, 'spell').total).toBe(fighter.caster!.dc - 1);
});

test('a spell on the ground remembers the DC at casting after the caster recovers', () => {
  const wizard = hero('ilyrene'), orc = foe('orc-veteran');
  wizard.caster!.spells.push('grease');
  const e = arena([[wizard, 4, 6], [orc, 10, 6]], new LoadedDice([d20(8)]));
  drive(e.afflict(wizard, 'frightened', 2, orc));
  act(e, wizard, 'cast:grease:0', { point: { x: 8, y: 6 } });
  e.drop(wizard, 'frightened');
  expect(e.spills[0]?.dc).toBe(15);
  const { events } = act(e, orc, 'stride', { point: { x: 8, y: 6 } });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 8 +7 = 15 vs 15' }));
  expect(condition(orc, 'prone')).toBe(0);
});

test('Change Places shows and uses the reduced class DC, including the target’s fortune', () => {
  const pip = hero('pip'), orc = foe('orc-veteran');
  pip.bond = 'trusting';
  const e = arena([[pip, 4, 6], [orc, 7, 6]], new LoadedDice([d20(1), d20(8)]));
  drive(e.afflict(pip, 'clumsy', 2, orc));
  const signature = actionsFor(e, pip).find(a => a.id === 'signature')!;
  expect(signature.effect!(orc)).toBe('35% to swap squares');
  e.apply(orc, { id: 'inspired', source: orc.id, name: 'Hero Point' });
  expect(signature.effect!(orc)).toBe('12% to swap squares');
  const { events } = act(e, pip, 'signature', { creatures: [orc.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 8 +7 = 15 vs 15' }));
  expect(pip.pos.x).toBe(4);
});

test('the rope from Reel In records the weakened hunter’s class DC for Escape', () => {
  const g = toCreature({ ...PREMADES.find(b => b.id === 'grukka')!, level: 5 }), prey = foe('orc-veteran');
  const e = arena([[g, 5, 5], [prey, 9, 6]]);
  drive(e.afflict(g, 'enfeebled', 2, prey));
  act(e, g, 'hunt-prey', { creatures: [prey.id] });
  const { events } = act(e, g, 'reel-in', { creatures: [prey.id] });
  const dc = g.classDc - 2;
  expect(events).toContainEqual(expect.objectContaining({ text: expect.stringContaining('Escape DC ' + dc) }));
  e.drop(g, 'enfeebled');
  expect(actionsFor(e, prey).find(a => a.id === 'escape')?.desc).toContain('vs DC ' + dc);
});

test('Playback uses the Receiver’s DC when it discharges', () => {
  const c = hero('maren'), source = foe('receiver');
  const e = arena([[c, 4, 6], [source, 12, 6]], new LoadedDice([[1, 6], [2, 6], d20(10)]));
  drive(e.playback.record(e));
  drive(e.afflict(source, 'sickened', 1, c));
  const { events } = drive(e.playback.discharge(e));
  expect(events).toContainEqual(expect.objectContaining({ detail: expect.stringContaining('vs ' + (source.classDc - 1)) }));
});

test('Electric Arc uses the reduced enemy spell DC and ignores greater cover', () => {
  const c = hero('maren'), mage = foe('rift-adept');
  const e = arena([[c, 4, 6], [mage, 7, 6]], new LoadedDice([[2, 4], [2, 4], d20(10)]));
  e.grid.at({ x: 5, y: 6 })!.cover = true;
  act(e, c, 'take-cover');
  drive(e.afflict(mage, 'frightened', 2, c));
  const arc = actionsFor(e, mage).find(a => a.spell === 'electric-arc')!;
  expect(arc.preview!(c)).toMatchObject({ dc: 16, bonus: 6, notes: [] });
  const { events } = act(e, mage, arc.id, { creatures: [c.id] });
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 10 +6 = 16 vs 16' }));
  expect(c.hp).toBe(c.maxHp - 2);
});

test('a frightened ghoul exposes a lower Stench DC, even after story growth', () => {
  const c = hero('maren'), ghoul = spawnGroup([{ id: 'ghoul-stalker', against: 4 }])[0]!;
  const e = arena([[c, 4, 6], [ghoul, 6, 6]]);
  expect(stenchAt(e, c, c.pos)?.dc).toBe(17);
  drive(e.afflict(ghoul, 'frightened', 2, c));
  expect(stenchAt(e, c, c.pos)?.dc).toBe(15);
});

test('Imp venom uses the difficulty setting and current penalties', () => {
  const c = hero('maren'), imp = toughen(foe('imp'), 'easy');
  const e = arena([[c, 4, 6], [imp, 5, 6]], new LoadedDice([d20(14), [4, 4], d20(7)]));
  drive(e.afflict(imp, 'frightened', 1, c));
  const { events } = drive(e.strike(imp, imp.attacks[0]!, c));
  expect(events).toContainEqual(expect.objectContaining({ detail: 'd20 7 +7 = 14 vs 14' }));
  expect(condition(c, 'clumsy')).toBe(0);
});

test('Filth Wave uses the same difficulty-adjusted DC for its description and every target', () => {
  const c = hero('maren'), ally = hero('ilyrene'), ooze = toughen(foe('sewer-ooze'), 'hard');
  const e = arena([[c, 4, 6], [ally, 4, 5], [ooze, 6, 6]], new LoadedDice([d20(20), d20(20)]));
  expect(actionsFor(e, ooze).find(a => a.id === 'filth-wave')!.desc).toContain('DC 18 Reflex');
  const { events } = act(e, ooze, 'filth-wave');
  expect(events.filter(ev => ev.t === 'log' && ev.detail?.endsWith('vs 18'))).toHaveLength(2);
});

test.each([true, false])('saving mid-cast and replaying preserves the original DC rules · modern %s', modern => {
  const { dcModifiers, ...prior } = FIGHT_RULES;
  const line = new Timeline({
    ...prior, ...(modern && { dcModifiers }), scene: 'metro', time: 'night', seed: 2, challenge: 'easy',
    party: [{ build: PREMADES.find(b => b.id === 'ilyrene')!, at: { x: 9, y: 6 } }],
    foes: [{ id: 'ghoul-stalker', at: { x: 9, y: 5 } }],
  });
  line.replay(undefined, 0, true);
  line.answer({ action: 'cast:frostbite:0', target: { creatures: ['foe-0'] } });
  const copy = Timeline.resume(structuredClone(line.save()));
  expect(copy.save()).toEqual(line.save());
  for (const t of [line, copy]) {
    while ('event' in t.step) t.proceed();
    expect(t.e.get('foe-0').hp).toBe(modern ? 9 : 5);
  }
  expect(line.mark).toBe(copy.mark);
});
