import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { condition } from '../../src/rules/creature';
import { act, arena, drive, foe, hero, LoadedDice, d20 } from './harness';

function rescue(roll: number) {
  const patient = hero('pip'), rescuer = hero('brannoch'), enemy = foe('skeleton-guard');
  const e = arena([[rescuer, 4, 5], [patient, 5, 5], [enemy, 8, 5]], new LoadedDice([d20(roll)]));
  drive(e.harm(patient, [{ amount: patient.hp, type: 'slashing' }], enemy));
  const aid = () => act(e, rescuer, 'first-aid', { creatures: [patient.id] }, () => false);
  return { e, rescuer, patient, enemy, aid };
}

test('First Aid stabilizes a dying companion but cannot get them up or add a second wound on healing', () => {
  const { e, patient, rescuer, aid } = rescue(20);
  expect(patient.dying).toBe(1);
  aid();
  expect(rescuer.turn.actions).toBe(3);
  act(e, rescuer, 'swap');
  const a = actionsFor(e, rescuer).find(a => a.id === 'first-aid');
  expect(a?.blocked).toBeNull();
  expect(a!.preview!(patient)).toMatchObject({ dc: 16, risk: 'Dying +1', also: 'Stabilizes at 0 HP. Still unconscious.' });
  aid();
  expect(rescuer.turn.actions).toBe(0);
  expect([patient.wounded, patient.dying, patient.hp, condition(patient, 'unconscious')]).toEqual([1, 0, 0, 1]);
  expect(actionsFor(e, rescuer).some(a => a.id === 'first-aid')).toBe(false);
  drive(e.heal(patient, 5));
  expect([patient.wounded, patient.dying, patient.hp, condition(patient, 'unconscious')]).toEqual([1, 0, 5, 0]);
});

test('Toughness lowers the recovery and aid checks, while Diehard raises the death threshold', () => {
  const { e, patient, rescuer, aid } = rescue(1);
  patient.feats.add('toughness'); patient.feats.add('diehard'); patient.dying = 3;
  act(e, rescuer, 'swap');
  expect(actionsFor(e, rescuer).find(a => a.id === 'first-aid')!.preview!(patient)).toMatchObject({ dc: 17, risk: 'Dying +1' });
  aid();
  expect(patient.dying).toBe(4);
  expect(patient.dead).toBe(false);
});

test('a critical failure risks a real death, with the ordinary Hero Point decision', () => {
  const { e, patient, rescuer, aid } = rescue(1);
  patient.dying = 3; patient.heroPoints = 1;
  act(e, rescuer, 'swap');
  expect(actionsFor(e, rescuer).find(a => a.id === 'first-aid')!.preview!(patient).risk).toBe('Can kill');
  expect(aid().asks).toMatchObject([{ kind: 'reaction', name: 'Hero Point', id: patient.id }]);
  expect(patient.dead).toBe(true);
  expect(patient.heroPoints).toBe(1);
});

test('distant and healthy patients cannot consume a First Aid attempt', () => {
  const { e, patient, rescuer, enemy, aid } = rescue(10);
  act(e, rescuer, 'swap');
  patient.pos = { x: 7, y: 6 };
  aid();
  for (const c of [enemy, rescuer]) act(e, rescuer, 'first-aid', { creatures: [c.id] });
  expect(rescuer.turn.actions).toBe(2);
  expect(patient.dying).toBe(1);
});
