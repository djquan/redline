import { expect, test } from 'vitest';
import { toCreature } from '../../src/rules/character';
import { PREMADES } from '../../src/rules/premades';
import { talentsFor } from '../../src/rules/talents';
import { arena, drive, foe, hero } from './harness';

const fighter = (id = 'maren') => toCreature({ ...PREMADES[0]!, id, level: 9, learned: ['close-ranks'] });

test('Close Ranks can save a passenger two squares away, even without a shield', () => {
  const m = fighter(), passenger = foe('ruffian-foe'), attacker = foe('wolf', 1);
  m.shield = undefined;
  m.reaction = true;
  passenger.side = 'party';
  passenger.guest = true;
  passenger.hp = 6;
  const e = arena([[m, 5, 5], [passenger, 7, 5], [attacker, 8, 5]]);
  const strike = () => drive(e.harm(passenger, [{ type: 'piercing', amount: 8 }], attacker, { strike: true }));
  const result = strike();
  expect(result.asks).toEqual([expect.objectContaining({ name: 'Close Ranks', id: m.id, prompt: expect.stringContaining(passenger.name) })]);
  expect(result.events).toContainEqual({ t: 'block', id: m.id, target: passenger.id, amount: 8, source: attacker.id });
  expect(passenger.hp).toBe(6);
  expect(m.reaction).toBe(false);
  m.reaction = true;
  expect(strike().asks).toHaveLength(0);
  expect(passenger.hp).toBe(0);
});

test('a solo fighter can save their reaction for a bigger hit', () => {
  const m = fighter(), x = foe('wolf');
  m.reaction = true;
  const e = arena([[m, 5, 5], [x, 6, 5]]);
  const hit = (amount: number, answer = true) => drive(e.harm(m, [{ type: 'cold', amount }], x, { magical: true }), () => answer);
  expect(hit(10).asks).toHaveLength(0);
  expect(hit(12, false).asks).toHaveLength(1);
  expect(m.reaction).toBe(true);
  expect(m.used.has('close-ranks')).toBe(false);
  expect(hit(24).result).toBe(6);
  expect(m.used.has('close-ranks')).toBe(true);
});

test('Close Ranks waits for a dangerous hit it can actually help with', () => {
  const m = fighter(), p = hero('pip'), x = foe('wolf');
  m.reaction = true;
  const e = arena([[m, 5, 5], [p, 8, 5], [x, 9, 5]]);
  const ask = (amount = 12) => {
    p.hp = p.maxHp;
    return drive(e.harm(p, [{ type: 'fire', amount }], x)).asks;
  };
  expect(ask()).toHaveLength(0);
  p.pos.x--;
  e.grid.at({ x: 6, y: 5 })!.sight = true;
  expect(ask()).toHaveLength(0);
  e.grid.at({ x: 6, y: 5 })!.sight = false;
  m.reaction = false;
  expect(ask()).toHaveLength(0);
  m.reaction = true;
  expect(ask(80)).toHaveLength(0);
  expect(m.used.has('close-ranks')).toBe(false);
});

test('Close Ranks is a ninth-level option for fighters only', () => {
  const offered = (id: string, level: number) => talentsFor({ ...PREMADES.find(b => b.id === id)!, level }).map(t => t.id);
  expect(offered('maren', 7)).not.toContain('close-ranks');
  expect(offered('maren', 8)).toContain('close-ranks');
  expect(offered('pip', 8)).not.toContain('close-ranks');
});
