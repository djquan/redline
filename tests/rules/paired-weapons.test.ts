import { expect, test } from 'vitest';
import { actionsFor, strikeBlocked } from '../../src/rules/actions';
import { attackLimit } from '../../src/rules/creature';
import { pairedCopy } from '../../src/ui/words';
import { act, arena, foe, hero } from './harness';

test('paired hatchets share controls while old off-hand commands still work', () => {
  const grukka = hero('grukka'), wolf = foe('wolf');
  const e = arena([[grukka, 2, 2], [wolf, 3, 2]]);
  const strikes = actionsFor(e, grukka).filter(a => a.id.startsWith('strike:') && a.id.includes('hatchet'));
  expect(strikes).toHaveLength(4);
  expect(strikes.filter(a => !pairedCopy(a.attack!, grukka.attacks)).map(a => a.name)).toEqual(['Hatchet', 'Throw hatchet']);
  const off = grukka.attacks.find(a => a.id === 'off:hatchet')!;
  expect(pairedCopy({ ...off, bonus: off.bonus + 1 }, grukka.attacks)).toBe(false);
  expect(pairedCopy({ ...off, reload: 1 }, grukka.attacks)).toBe(false);
  act(e, grukka, 'strike:off:hatchet', { creatures: [wolf.id] });
  expect(grukka.turn.actions).toBe(2);
  expect(grukka.turn.attacks).toBe(1);
  act(e, grukka, 'swap');
  expect(actionsFor(e, grukka).find(a => a.id === 'swap')?.desc).toBe('Switch to Hatchet ×2.');
});

test('the equipment preview includes the shield that comes out with the sidearm', () => {
  const maren = hero('maren'), pip = hero('pip');
  const e = arena([[maren, 2, 2], [foe('wolf'), 10, 10]]);
  maren.altAttacks = pip.altAttacks!;
  act(e, maren, 'swap');
  expect(actionsFor(e, maren).find(a => a.id === 'swap')?.desc).toBe('Switch to Longsword and Steel Shield.');
});

test('the printed maximum matches the last legal square for a thrown hatchet and a bow', () => {
  const grukka = hero('grukka'), wolf = foe('wolf');
  const e = arena([[grukka, 2, 2], [wolf, 3, 2]], undefined, 76);
  const hatchet = grukka.attacks.find(a => a.id === 'main:hatchet:thrown')!;
  const bow = grukka.altAttacks![0]!;
  expect([attackLimit(hatchet), attackLimit(bow)]).toEqual([60, 360]);
  for (const attack of [hatchet, bow]) {
    wolf.pos.x = grukka.pos.x + attackLimit(attack) / 5;
    expect(strikeBlocked(e, grukka, attack, wolf)).toBeNull();
    wolf.pos.x++;
    expect(strikeBlocked(e, grukka, attack, wolf)).toBe('Out of range');
  }
});
