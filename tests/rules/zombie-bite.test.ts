import { expect, test } from 'vitest';
import { playable } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, strikeBlocked } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { condition, freshTurn } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

test.each(['zombie-shambler', 'plague-zombie'])('%s can only bite a creature in its own grip', id => {
  const z = foe(id), other = foe(id, 1), m = hero('maren'), pip = hero('pip');
  const dice = new LoadedDice([d20(1)]);
  const e = arena([[z, 5, 5], [m, 5, 6], [other, 6, 6], [pip, 6, 5]], dice);
  const jaws = z.attacks.find(a => a.requiresHold)!;
  drive(e.afflict(m, 'grabbed', 1, other));
  drive(e.afflict(pip, 'restrained', 1, z));
  expect(strikeBlocked(e, z, jaws, pip)).toBeNull();
  expect(strikeBlocked(e, z, jaws, m)).toMatch(/grab/);
  act(e, z, 'strike:' + jaws.id, { creatures: [m.id] });
  expect(drive(e.strike(z, jaws, m)).events).toEqual([]);
  expect(z.turn).toMatchObject({ actions: 3, attacks: 0 });
  expect(dice.left).toBe(1);
  drive(e.afflict(m, 'grabbed', 1, z));
  act(e, z, 'strike:' + jaws.id, { creatures: [m.id] });
  expect(z.turn).toMatchObject({ actions: 2, attacks: 1 });
  expect(dice.left).toBe(0);
  e.releaseBy(z);
  expect(condition(pip, 'restrained')).toBe(0);
  expect(condition(m, 'grabbed')).toBe(1);
  expect(strikeBlocked(e, z, jaws, m)).toMatch(/grab/);
});

test('a fist sets up a one-action Grab without another attack penalty, then Jaws on the next turn', () => {
  const z = foe('zombie-shambler'), m = hero('maren');
  const dice = new LoadedDice([d20(14), [1, 6], d20(10)]);
  const e = arena([[z, 5, 5], [m, 5, 6]], dice);
  z.turn = freshTurn(2);
  const first = decide(e, z);
  expect(first.action).toBe('strike:m0');
  act(e, z, first.action, first.target);
  expect(decide(e, z).action).toBe('follow-up');
  act(e, z, 'follow-up');
  expect(condition(m, 'grabbed')).toBe(1);
  expect(z.turn).toMatchObject({ actions: 0, attacks: 1 });
  expect(dice.left).toBe(0);
  z.turn = freshTurn(2);
  expect(decide(e, z)).toEqual({ action: 'strike:m1', target: { creatures: [m.id] } });
});

test('a ghoul can still open with Jaws and its claw grip gives no bite warning', () => {
  const ghoul = foe('ghoul-stalker'), m = hero('maren');
  const e = arena([[ghoul, 5, 5], [m, 5, 6]]);
  expect(strikeBlocked(e, ghoul, ghoul.attacks[0]!, m)).toBeNull();
  drive(e.afflict(m, 'grabbed', 1, ghoul));
  expect(actionsFor(e, m).find(a => a.id === 'escape')!.desc).not.toMatch(/bite/);
});

function duel(seed: number, modern = true) {
  const line = new Timeline({
    ...(modern && { zombieBite: true as const }), scene: 'metro', time: 'night', seed, challenge: 'easy',
    party: [{ build: PREMADES.find(b => b.id === 'maren')!, at: { x: 9, y: 6 } }],
    foes: [{ id: 'zombie-shambler', at: { x: 9, y: 5 } }],
  });
  line.replay(undefined, 0, true);
  return line;
}

test.each([true, false])('escaping a restraint changes what the shambler can do next · escape %s', escape => {
  const line = duel(138);
  const m = line.heroes[0]!;
  expect(condition(m, 'restrained')).toBe(1);
  expect(m.hp).toBe(14);
  if (escape) {
    line.answer({ action: 'escape' });
    while ('event' in line.step) line.proceed();
    expect(condition(m, 'restrained')).toBe(0);
  }
  line.answer({ action: 'end' });
  const swings: string[] = [];
  while ('event' in line.step) {
    if (line.step.event.t === 'swing') swings.push(line.step.event.attack.name);
    line.proceed();
  }
  expect(swings).toEqual(escape ? ['Fist', 'Fist'] : ['Jaws', 'Jaws']);
  expect(m.hp).toBe(escape ? 14 : 8);
});

test.each([true, false])('replaying and undoing a decision keep the original bite rule · modern %s', modern => {
  const line = duel(10, modern);
  line.answer({ action: 'end' });
  const save = structuredClone(line.save());
  expect(playable(save)).toBe(true);
  expect(playable({ ...save, plan: { ...save.plan, zombieBite: 'yes' } } as unknown as typeof save)).toBe(false);
  const back = Timeline.resume(save);
  expect(back.answers).toEqual([{ action: 'end' }]);
  back.replay(undefined, 0, true);
  expect(back.heroes[0]!.hp).toBe(modern ? 13 : 11);
  expect(back.canAnswer({ action: 'escape' })).toBe(modern);
  back.answer({ action: 'end' });
  expect(back.save()).toEqual(save);
});
