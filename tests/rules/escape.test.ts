import { expect, test } from 'vitest';
import { freeMove } from '../../src/game/auto-end';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, aimed } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { condition, freshTurn, type Creature } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

function grip(...rolls: number[]) {
  const c = hero('maren'), guard = foe('orc-veteran');
  const dice = new LoadedDice(rolls.map(d20));
  const e = arena([[c, 5, 5], [guard, 6, 5]], dice);
  drive(e.afflict(c, 'grabbed', 1, guard));
  const action = (id: string) => actionsFor(e, c).find(a => a.id === id);
  return { c, e, guard, action, dice };
}

test('Escape chooses the best modified check, counts as one attack and never spends a die in preview', () => {
  const { c, guard, e, action, dice } = grip(6);
  expect(action('escape')).toMatchObject({ badge: '65%', desc: expect.stringContaining('Unarmed +9 vs DC 17') });
  drive(e.afflict(guard, 'frightened', 2, c));
  expect(action('escape')?.badge).toBe('75%');
  expect(dice.left).toBe(1);
  expect(c.turn.attacks).toBe(0);
  const { events } = act(e, c, 'escape');
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: expect.stringContaining('= 15 vs 15') }));
  expect(condition(c, 'grabbed')).toBe(0);
  expect(c.turn).toMatchObject({ actions: 2, attacks: 1 });
  expect(e.mapPenalty(c, c.attacks[0]!)).toBe(-5);
  expect(c.pos).toEqual({ x: 5, y: 5 });
  expect(action('escape-stride')).toBeUndefined();
});

test('a normal failure allows another attempt with the current penalty, critical failure locks only this turn', () => {
  const { c, e, action, dice } = grip(7, 1);
  act(e, c, 'escape');
  expect(action('escape')).toMatchObject({ blocked: null, badge: '45%' });
  act(e, c, 'escape');
  expect(action('escape')?.blocked).toMatch(/next turn/);
  act(e, c, 'escape');
  expect(c.turn).toMatchObject({ actions: 1, attacks: 2 });
  expect(dice.left).toBe(0);
  c.turn = freshTurn();
  expect(action('escape')).toMatchObject({ blocked: null, badge: '65%' });
});

test('a critical Escape gives a choice of Stride, even with no actions left, and still provokes', () => {
  const { c, guard, e, action } = grip(18, 1);
  c.turn.actions = 1;
  act(e, c, 'escape');
  expect(c.pos).toEqual({ x: 5, y: 5 });
  const stride = action('escape-stride')!;
  expect(freeMove(e, c, stride)).toBe(true);
  const tooFar = { point: { x: 3, y: 5 } };
  expect(aimed(e, c, stride, tooFar)).toBe(false);
  act(e, c, stride.id, tooFar);
  expect(action(stride.id)).toBeDefined();
  const to = { x: 4, y: 5 };
  const { events } = act(e, c, stride.id, { point: to });
  expect(events).toContainEqual(expect.objectContaining({ t: 'step', kind: 'walk', to }));
  expect(c.pos).toEqual(to);
  expect(c.turn.actions).toBe(0);
  expect(guard.reaction).toBe(false);
  expect(action(stride.id)).toBeUndefined();
});

test('a prone rider gets loose but must still Stand before moving', () => {
  const { e, c, guard, action } = grip(20);
  drive(e.afflict(c, 'prone', 1, guard));
  act(e, c, 'escape');
  expect(action('escape-stride')).toBeUndefined();
  expect(action('stand')?.blocked).toBeNull();
  expect(condition(c, 'prone')).toBe(1);
});

test('the AI takes the free Stride out of a burning square without spending another action', () => {
  const { e, c } = grip(20, 1);
  c.turn.actions = 1;
  e.spills.push({ kind: 'oil', cells: new Set(['5,5']), dc: 15, until: e.round + 1 });
  act(e, c, 'escape');
  const command = decide(e, c);
  expect(command.action).toBe('escape-stride');
  act(e, c, command.action, command.target);
  expect(e.burning(c)).toBe(false);
  expect(c.turn.actions).toBe(0);
});

test('restraint prevents flanking and Reactive Strike, but leaves a Hero Point and Demoralize available', () => {
  const c = hero('maren'), guard = foe('orc-veteran'), ally = hero('pip');
  const e = arena([[c, 5, 5], [guard, 6, 5], [ally, 7, 5]]);
  expect(e.flanked(guard, ally, 5)).toBe(true);
  expect(e.threats(guard)).toContain(c);
  drive(e.afflict(c, 'restrained', 1, guard));
  expect(e.flanked(guard, ally, 5)).toBe(false);
  expect(e.threats(guard)).not.toContain(c);
  const ready = actionsFor(e, c).filter(a => !a.blocked).map(a => a.id);
  expect(ready).toEqual(expect.arrayContaining(['escape', 'hero-point', 'demoralize']));
  expect(ready.some(id => id.startsWith('strike:'))).toBe(false);
});

test('skill checks compete with unarmed after penalties and use existing fortune and Guidance once', () => {
  const { e, c, guard, action, dice } = grip(1, 14);
  drive(e.afflict(c, 'enfeebled', 6, guard));
  e.apply(c, { id: 'guidance', name: 'Guidance', source: c.id, mods: [{ stat: 'skill', value: 1, type: 'status', label: 'Guidance' }] });
  act(e, c, 'hero-point');
  const bonus = c.skills.acrobatics + 1;
  expect(action('escape')?.desc).toContain('Acrobatics +' + bonus);
  expect(action('escape')?.badge).toBe(Math.round(100 * (1 - ((16 - bonus) / 20) ** 2)) + '%');
  act(e, c, 'escape');
  expect(c.effects.map(x => x.id)).toEqual(['enfeebled']);
  expect(dice.left).toBe(0);
});

test('a restrained rider can pick a hold, and even a critical success removes only that source', () => {
  const c = hero('maren'), rat = foe('giant-rat'), guard = foe('orc-veteran', 1);
  const e = arena([[c, 5, 5], [rat, 6, 5], [guard, 5, 6]], new LoadedDice([d20(20), d20(1)]));
  drive(e.afflict(c, 'grabbed', 1, rat));
  drive(e.afflict(c, 'restrained', 1, guard));
  const escape = actionsFor(e, c).filter(a => a.id.startsWith('escape'));
  expect(escape.map(a => [a.name, a.blocked])).toEqual([['Escape Orc Veteran', null], ['Escape Giant Rat', null]]);
  act(e, c, escape[1]!.id);
  expect(condition(c, 'grabbed')).toBe(0);
  expect(condition(c, 'restrained')).toBe(1);
  expect(c.turn.immediateMove).toBeUndefined();
  act(e, c, 'escape');
  expect(c.turn.escapeLocked).toBe(true);
});

test('Reel In uses the rope DC even when the holder’s Athletics changes', () => {
  const { c, e, guard, action } = grip(12);
  e.apply(c, { id: 'grabbed', name: 'Reeled in', source: guard.id, note: '21', rope: true, condition: { id: 'grabbed', value: 1 } });
  drive(e.afflict(guard, 'frightened', 2, c));
  expect(action('escape')?.desc).toContain('DC 21');
  act(e, c, 'escape');
  expect(condition(c, 'grabbed')).toBe(0);
});

test('Grapple renewal can fail without giving away another creature’s hold', () => {
  const c = hero('maren'), guard = foe('orc-veteran'), ally = hero('brannoch');
  c.freeHand = true;
  const e = arena([[c, 5, 5], [guard, 6, 5], [ally, 6, 6]], new LoadedDice([d20(20), d20(12)]));
  const grapple = () => act(e, c, 'grapple', { creatures: [guard.id] });
  grapple();
  expect(condition(guard, 'restrained')).toBe(1);
  drive(e.afflict(guard, 'grabbed', 1, ally));
  c.freeHand = false;
  grapple();
  expect(condition(guard, 'restrained')).toBe(0);
  expect(condition(guard, 'grabbed')).toBe(1);
  expect(condition(c, 'prone')).toBe(0);
  expect(c.turn.attacks).toBe(2);
});

test.each([false, true])('Grapple critical failures leave the attacker prone, Unfettered Halfling %s', unfettered => {
  const guard = foe('orc-veteran'), pip = hero('pip');
  if (unfettered) pip.feats.add('unfettered-halfling');
  const e = arena([[guard, 5, 5], [pip, 6, 5]], new LoadedDice([d20(unfettered ? 5 : 1)]));
  act(e, guard, 'grapple', { creatures: [pip.id] });
  expect(condition(guard, 'prone')).toBe(1);
  expect(condition(pip, 'grabbed')).toBe(0);
});

test('Unfettered upgrades an ordinary Escape and the free Stride expires after a different action', () => {
  const pip = hero('pip'), guard = foe('orc-veteran');
  pip.feats.add('unfettered-halfling');
  const e = arena([[pip, 5, 5], [guard, 6, 5]], new LoadedDice([d20(12)]));
  drive(e.afflict(pip, 'grabbed', 1, guard));
  act(e, pip, 'escape');
  expect(pip.turn.immediateMove).toBe('escape-stride');
  act(e, pip, 'hero-point');
  expect(pip.turn.immediateMove).toBeUndefined();
  expect(pip.pos).toEqual({ x: 5, y: 5 });
});

test.each([79, 370])('seed %i resumes a real Ticket Hound hold with the same Escape result', seed => {
  const t = new Timeline({ ...FIGHT_RULES, scene: 'metro', time: 'night', seed, challenge: 'easy',
    party: [{ build: PREMADES.find(b => b.id === 'maren')!, at: { x: 9, y: 6 } }],
    foes: [{ id: 'ticket-hound', at: { x: 9, y: 5 } }] });
  const ready = (line: Timeline) => { while ('event' in line.step) line.proceed(); };
  ready(t);
  expect(condition(t.heroes[0]!, 'restrained')).toBe(1);
  t.answer({ action: 'escape' });
  ready(t);
  const back = Timeline.resume(structuredClone(t.save()));
  ready(back);
  const state = (c: Creature) => [c.pos, c.turn, c.effects];
  expect(state(back.heroes[0]!)).toEqual(state(t.heroes[0]!));
  expect(back.mark).toBe(t.mark);
  expect(back.heroes[0]!.turn).toMatchObject(seed === 79 ? { escapeLocked: true } : { immediateMove: 'escape-stride' });
});

// Recorded before Escape gained an unarmed option and a critical failure lock.
test.each([
  { seed: 79, mark: -63941118, rolls: [-63941118, 1767624695], hp: 15, y: 6 },
  { seed: 265, mark: -695776602, rolls: [1767624881, -695776602, 1135789211], hp: 5, y: 6 },
  { seed: 370, mark: -1895506640, rolls: [-63940827], hp: 15, y: 7 },
])('an earlier Ticket Hound save keeps the original retries and automatic Step, seed $seed', ({ seed, mark, rolls, hp, y }) => {
  const at = { x: 9, y: 6 };
  const answers = rolls.map(() => ({ action: 'escape' }));
  const steps = rolls.map((roll, i) => JSON.stringify(['maren', 'turn', answers[i], roll, 1, at, hp, 2 - i]));
  const line = Timeline.resume({
    plan: { sets: true, greaterCover: true, scene: 'metro', time: 'night', seed, challenge: 'easy',
      party: [{ build: PREMADES[0]!, at }], foes: [{ id: 'ticket-hound', at: { x: 9, y: 5 } }] },
    answers, mark, replay: { version: 1, steps },
  });
  while ('event' in line.step) line.proceed();
  const c = line.heroes[0]!;
  expect(line.answers).toEqual(answers);
  expect(c.pos).toEqual({ x: 9, y });
  expect(c.turn.actions).toBe(3 - rolls.length);
  expect(c.turn.immediateMove).toBeUndefined();
  expect(condition(c, 'restrained') || condition(c, 'grabbed')).toBe(y === 7 ? 0 : 1);
  expect(line.canAnswer({ action: 'escape' })).toBe(seed === 79);
});
