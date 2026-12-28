import { expect, test } from 'vitest';
import { decide } from '../../src/rules/ai';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { uncorkStorm } from '../../src/rules/masterworks';
import { act, arena, d20, foe, hero, LoadedDice } from './harness';

test('a skeleton shows the resistance that applies to the chosen weapon', () => {
  const c = hero('maren'), target = foe('skeletal-champion'), e = arena([[c, 5, 5], [target, 6, 5]]);
  const [sword, fist] = c.attacks;
  expect(strikePreview(e, c, sword!, target).adjustments).toEqual([{ type: 'slashing', kind: 'resist', amount: 5 }]);
  expect(strikePreview(e, c, fist!, target).adjustments).toEqual([]);
  target.effects.push({ id: 'brittle', name: 'Brittle', source: c.id });
  expect(strikePreview(e, c, fist!, target).adjustments).toEqual([{ type: 'bludgeoning', kind: 'weak', amount: 1 }]);
});

test('a critical hit against ooze becomes a regular hit for weapons and spells, but it can critically fail a save', () => {
  const c = hero('ilyrene'), target = foe('sewer-ooze'), e = arena([[c, 5, 5], [target, 6, 5]]);
  const spell = (id: string) => actionsFor(e, c).find(a => a.spell === id)!.preview!(target);
  for (const p of [strikePreview(e, c, c.attacks[0]!, target), spell('ignition')]) {
    expect(p.odds[0]).toBe(0);
    expect(p.odds[1]).toBeGreaterThan(0.6);
    expect(p.damage![0]).toBe(p.damage![1]);
  }
  expect(spell('electric-arc').odds[0]).toBeGreaterThan(0);
  expect(spell('electric-arc').damage).toEqual([5, 10]);
});

test('the cold weakness applies once, after a save halves the roll', () => {
  const c = hero('ilyrene'), x = foe('wire-eel');
  const e = arena([[c, 5, 5], [x, 9, 5]], new LoadedDice([[3, 4], [2, 4], d20(12)]));
  const frost = actionsFor(e, c).find(a => a.spell === 'frostbite')!;
  const p = frost.preview!(x);
  expect(p.damage).toEqual([10, 15]);
  expect(p.adjustments).toEqual([{ type: 'cold', kind: 'weak', amount: 5 }]);
  expect(Math.round(p.onSave!)).toBe(7);
  act(e, c, frost.id, { creatures: [x.id] });
  expect(x.maxHp - x.hp).toBe(7);
});

test('Reflex previews count cover and explain electricity immunity even on a legal target', () => {
  const c = hero('ilyrene'), x = foe('wire-eel'), e = arena([[c, 5, 5], [x, 9, 5]]);
  const arc = actionsFor(e, c).find(a => a.spell === 'electric-arc')!;
  const clear = arc.preview!(x);
  e.grid.at({ x: 8, y: 5 })!.cover = true;
  expect(arc.preview!(x).bonus).toBe(clear.bonus + 2);
  expect(arc.preview!(x).notes).toContain('+2 cover');
  expect(clear.adjustments).toEqual([{ type: 'electricity', kind: 'immune' }]);
  expect(clear.damage).toEqual([0, 0]);
  expect(clear.immuneToDamage).toBe(true);
});

test('the storm jar distinguishes an immune target from an immune neighbour', () => {
  const c = hero('ilyrene'), eel = foe('wire-eel'), fish = foe('orc-veteran', 1);
  const e = arena([[c, 5, 5], [eel, 8, 5], [fish, 9, 5]]);
  const storm = uncorkStorm(e, c);
  expect(storm.effect!(eel)).toContain('Immune to electricity');
  expect(storm.effect!(eel)).toContain('Half to ' + fish.name);
  expect(storm.effect!(fish)).toContain(eel.name + ' is immune');
});

test('clearer hero previews preserve the spell and target order of a saved Rift Adept turn', () => {
  const caster = foe('rift-adept'), pip = hero('pip'), maren = hero('maren');
  const e = arena([[caster, 5, 5], [pip, 8, 5], [maren, 9, 4]]);
  e.grid.at({ x: 7, y: 5 })!.cover = true;
  expect(decide(e, caster)).toEqual({ action: 'cast:electric-arc:0', target: { creatures: [maren.id, pip.id] } });
});

test('a mixed spell keeps its sonic damage against an eel and counts the penalty for metal armor', () => {
  const c = hero('ilyrene'), x = foe('wire-eel');
  c.caster!.spells.push('thunderstrike');
  const e = arena([[c, 5, 5], [x, 9, 5]]);
  const spell = actionsFor(e, c).find(a => a.spell === 'thunderstrike')!;
  expect(spell.preview!(x).damage).toEqual([2.5, 5]);
  expect(spell.preview!(x).immuneToDamage).toBe(false);
  expect(spell.preview!(x).adjustments).toEqual([{ type: 'electricity', kind: 'immune' }]);
  x.metal = true;
  expect(spell.preview!(x).bonus).toBe(x.saves.ref - 1);
});

test('Phantom Pain changes the aftereffects on a save, not the immediate damage', () => {
  const c = hero('fizzwick'), x = foe('orc-veteran');
  c.caster!.spells.push('phantom-pain');
  const e = arena([[c, 5, 5], [x, 9, 5]]);
  const p = actionsFor(e, c).find(a => a.spell === 'phantom-pain')!.preview!(x);
  expect(p.damage).toEqual([5, 5]);
  expect(p.onSave).toBe(5);
});

test('bomb odds account for the fire bonus, undoubled splash and ooze immunity', () => {
  const c = hero('maren'), x = foe('sewer-ooze');
  c.items['alchemists-fire'] = 1;
  c.feats.add('burn-it');
  const e = arena([[c, 5, 5], [x, 9, 5]]);
  const p = actionsFor(e, c).find(a => a.id === 'item:alchemists-fire')!.preview!(x);
  expect(p.odds[0]).toBe(0);
  expect(p.damage).toEqual([6.5, 6.5]);
});

test('a hit that rounds down to zero can still slow and damage a skeleton', () => {
  const c = hero('ilyrene'), x = foe('skeleton-guard');
  c.caster!.spells.push('chilling-spray');
  const e = arena([[c, 5, 5], [x, 7, 5]], new LoadedDice([[4, 4], [4, 4], d20(6)]));
  const spell = actionsFor(e, c).find(a => a.spell === 'chilling-spray')!;
  const p = spell.preview!(x);
  expect(p.damage).toEqual([0, 5]);
  expect(p.immuneToDamage).toBe(false);
  act(e, c, spell.id, { point: { x: 6, y: 5 } });
  expect(x.maxHp - x.hp).toBe(3);
  expect(x.effects.some(f => f.id === 'chilled')).toBe(true);
});
