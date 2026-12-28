import { expect, test } from 'vitest';
import { SeededRng } from '../../src/rules/core';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { condition } from '../../src/rules/creature';
import { key } from '../../src/rules/grid';
import { toCreature } from '../../src/rules/character';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import { talent, talentsFor } from '../../src/rules/talents';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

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

function passage() {
  const p = toCreature({ ...PREMADES[1]!, level: 9, learned: ['cut-through'] });
  const a = foe('orc-veteran'), b = foe('orc-veteran', 1), m = hero('maren');
  a.reaction = b.reaction = true;
  a.feats.add('reactive-strike');
  b.feats.add('reactive-strike');
  const e = arena([[p, 2, 5], [a, 3, 5], [b, 4, 5], [m, 6, 5]]);
  for (let x = 0; x < 10; x++) for (const y of [4, 6]) e.grid.at({ x, y })!.blocked = true;
  const action = () => actionsFor(e, p).find(a => a.id === 'cut-through');
  const point = { x: 5, y: 5 };
  return { p, a, b, m, e, action, point };
}

test('Cut Through vaults a full blockade and leaves both guards open without provoking', () => {
  const { p, a, b, e, action, point } = passage();
  const move = action();
  expect(move?.aim.kind).toBe('move');
  if (move?.aim.kind !== 'move') throw new Error('Missing route');
  const paths = move.aim.walks();
  expect(paths.get(key(point))?.cost).toBe(15);
  expect(paths.has(key(a.pos))).toBe(false);
  expect(paths.has(key(b.pos))).toBe(false);
  expect(e.walks(p, 20).has(key(point))).toBe(false);
  const { asks, events } = act(e, p, move.id, { point });
  expect(asks).toHaveLength(0);
  expect(events.filter(ev => ev.t === 'step')).toMatchObject([{ over: a.id }, { over: b.id }, { to: point }]);
  expect(p.pos).toEqual(point);
  for (const foe of [a, b]) {
    expect(foe.reaction).toBe(true);
    expect(condition(foe, 'off-guard')).toBe(1);
    expect(foe.effects.find(x => x.id === 'off-guard')?.expires).toEqual({ when: 'start', who: p.id, turns: 1 });
  }
  expect(p.turn.actions).toBe(2);
  expect(action()?.blocked).toMatch(/Used/);
});

test('a wall, a hold or a costly landing can still stop Cut Through', () => {
  const { e, p, a, b, m, point, action } = passage();
  expect(action()).toBeDefined();
  const run = () => act(e, p, 'cut-through', { point });
  const gate = e.grid.at(b.pos)!;
  gate.blocked = true;
  run();
  gate.blocked = false;
  gate.difficult = 'water';
  e.grid.at(a.pos)!.difficult = 'water';
  run();
  delete gate.difficult;
  e.apply(p, { id: 'grabbed', name: 'Grabbed', source: a.id, condition: { id: 'grabbed', value: 1 } });
  expect(action()?.blocked).toContain('held');
  run();
  expect(p.turn.actions).toBe(3);
  expect(p.used.has('cut-through')).toBe(false);
  e.drop(p, 'grabbed');
  run();
  expect(p.pos).toEqual(point);
  expect(condition(m, 'off-guard')).toBe(0);
});

test('the rogue sees a way to set up a sneak attack when two guards block a narrow path', () => {
  const { e, p, point } = passage();
  p.used.add('light-fingers');
  expect(decide(e, p)).toEqual({ action: 'cut-through', target: { point } });
});

const hunter = (id = 'grukka') => toCreature({ ...PREMADES[4]!, id, level: 9, learned: ['bellwire'] });

test('Bellwire stays where the ranger set it even when they change prey', () => {
  const g = hunter(), x = foe('orc-veteran'), y = foe('wolf', 1);
  const dice = new LoadedDice([d20(1), [4, 6], [6, 6], [2, 6], d20(1)]);
  const e = arena([[g, 4, 5], [x, 5, 5], [y, 6, 5]], dice);
  const hunt = () => actionsFor(e, g).find(a => a.id === 'hunt-prey')!;
  const bonus = () => e.attackBonus(x, x.attacks[0]!, g).total;
  const normal = bonus(), hp = x.hp;
  expect(hunt().effect?.(x)).toContain('Bellwire');
  act(e, g, 'hunt-prey', { creatures: [x.id] });
  expect(hunt().effect?.(y)).toBeUndefined();
  act(e, g, 'hunt-prey', { creatures: [y.id] });
  expect(y.effects.some(f => f.id === 'bellwire')).toBe(false);
  expect(bonus()).toBe(normal - 4);
  const strike = () => drive(e.strike(x, x.attacks[0]!, g, { reaction: true })).events;
  expect(strike()).toContainEqual(expect.objectContaining({ t: 'hurt', source: g.id, id: x.id, type: 'sonic', amount: 12 }));
  expect(bonus()).toBe(normal);
  strike();
  expect(x.hp).toBe(hp - 12);
  expect(dice.left).toBe(0);
});

test('two rangers rig successive Strikes, even a miss from being blinded', () => {
  const g = hunter(), h = hunter('second'), x = foe('orc-veteran');
  const dice = new LoadedDice([d20(2), [2, 6], [2, 6], [2, 6], d20(3), [1, 6], [2, 6], [3, 6]]);
  const e = arena([[g, 4, 5], [x, 5, 5], [h, 6, 5]], dice);
  drive(e.afflict(x, 'blinded', 1, g));
  const bonus = () => e.attackBonus(x, x.attacks[0]!, g).total;
  const normal = bonus();
  for (const c of [g, h]) { e.active = c; act(e, c, 'hunt-prey', { creatures: [x.id] }); }
  for (const c of [g, h]) {
    expect(bonus()).toBe(normal - 4);
    const events = drive(e.strike(x, x.attacks[0]!, g, { reaction: true })).events;
    expect(events.filter(f => f.t === 'hurt')).toEqual([expect.objectContaining({ source: c.id, amount: 6 })]);
  }
  expect(bonus()).toBe(normal);
});

test('a hit breaks the wire without ringing the bell', () => {
  const g = hunter(), x = foe('orc-veteran');
  const e = arena([[g, 4, 5], [x, 5, 5]], new LoadedDice([d20(20), ...Array.from({ length: 8 }, () => d20(1))]));
  const hp = x.hp;
  act(e, g, 'hunt-prey', { creatures: [x.id] });
  expect(g.used.has('bellwire')).toBe(true);
  expect(drive(e.strike(x, x.attacks[0]!, g)).result.degree).toBeGreaterThanOrEqual(2);
  expect(x.effects.some(f => f.id === 'bellwire')).toBe(false);
  expect(x.hp).toBe(hp);
});

test('a snared enemy still risks one low-odds swing instead of passing forever', () => {
  const g = hunter(), x = foe('orc-veteran');
  const e = arena([[g, 4, 5], [x, 5, 5]]);
  act(e, g, 'hunt-prey', { creatures: [x.id] });
  e.active = x;
  expect(decide(e, x)).toEqual({ action: expect.stringMatching(/^strike:/), target: { creatures: [g.id] } });
});

test.each([
  ['fighter', 'close-ranks', 'Reaction'], ['rogue', 'cut-through', 'Move · 1 action'],
  ['courier', 'round-trip', 'Move · Free'], ['ranger', 'bellwire', 'Attack · Hunt Prey'],
  ['wizard', 'fold-the-map', 'Magic · 1 action'], ['cleric', 'promised-return', 'Magic · 1 action'],
  ['bard', 'whistle-stop', 'Magic · 2 actions'],
])('a %s sees where to use the new field lesson before choosing it', (cls, id, use) => {
  const rng = new SeededRng(11);
  const before = PREMADES.find(b => b.cls === cls) ?? randomBuild('you', () => rng.next(), { cls: 'courier' });
  const b = { ...before, level: 8 };
  const first = talentsFor(b)[0]!;
  expect(first.id).toBe(id);
  expect(first.use).toContain(use);
  expect(talent(first.id).use).toBe(first.use);
});
