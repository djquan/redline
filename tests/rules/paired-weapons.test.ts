import { expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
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
