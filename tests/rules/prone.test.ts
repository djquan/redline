import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { condition } from '../../src/rules/creature';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

function threatened(...rolls: [number, number][]) {
  const pip = hero('pip'), orc = foe('orc-veteran');
  const dice = new LoadedDice(rolls);
  const e = arena([[pip, 5, 5], [orc, 6, 5]], dice);
  const fall = () => drive(e.afflict(pip, 'prone', 1, orc));
  const action = (id: string) => actionsFor(e, pip).find(a => a.id === id);
  return { e, pip, orc, fall, action, dice };
}

test('Stand removes prone before the reaction, keeping the original square and restoring AC', () => {
  const { e, pip, orc, fall, dice } = threatened(d20(10));
  fall();
  expect(e.ac(pip, orc).total).toBe(16);
  const { events } = act(e, pip, 'stand');
  expect(events[0]).toEqual({ t: 'revived', id: pip.id });
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: 'd20 10 +7 = 17 vs 18' }));
  expect(pip.hp).toBe(pip.maxHp);
  expect(condition(pip, 'prone')).toBe(0);
  expect(pip.pos).toEqual({ x: 5, y: 5 });
  expect(pip.turn.actions).toBe(2);
  expect(orc.reaction).toBe(false);
  expect(orc.turn.attacks).toBe(0);
  expect(dice.left).toBe(0);
});

test('getting knocked out by a reaction to Stand leaves the rider prone again', () => {
  const { e, pip, fall } = threatened(d20(12), [1, 8]);
  fall();
  pip.hp = 3;
  const { events } = act(e, pip, 'stand');
  expect(events.filter(x => x.t === 'revived' || x.t === 'down').map(x => x.t)).toEqual(['revived', 'down']);
  expect(condition(pip, 'prone')).toBe(1);
  expect(pip.dying).toBe(1);
});

test('Drop Prone exposes the rider before a reaction and costs an action', () => {
  const { e, pip, orc, action } = threatened(d20(10), [1, 8]);
  const bonus = e.attackBonus(pip, pip.attacks[0]!, orc).total;
  const { events } = act(e, pip, 'drop-prone');
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: 'd20 10 +7 = 17 vs 16 [AC −2 prone]' }));
  expect(pip.hp).toBe(pip.maxHp - 5);
  expect(pip.turn.actions).toBe(2);
  expect(e.attackBonus(pip, pip.attacks[0]!, orc).total).toBe(bonus - 2);
  expect(action('drop-prone')).toBeUndefined();
  expect(action('stride')!.blocked).toMatch(/Stand/);
  expect(action('step')!.blocked).toMatch(/Stand/);
});

test('Crawl provokes before leaving, even for a rider with Mobility, and stays low', () => {
  const { e, pip, orc, fall } = threatened(d20(10), [1, 8]);
  pip.feats.add('mobility');
  fall();
  const point = { x: 4, y: 5 };
  expect(e.threats(pip, [pip.pos, point])).toEqual([orc]);
  const { events } = act(e, pip, 'crawl', { point });
  expect(events.filter(x => x.t === 'swing' || x.t === 'step').map(x => x.t)).toEqual(['swing', 'step']);
  expect(events).toContainEqual({ t: 'step', id: pip.id, to: point, kind: 'crawl' });
  expect(pip.pos).toEqual(point);
  expect(condition(pip, 'prone')).toBe(1);
  expect(pip.turn.actions).toBe(2);
  expect(pip.hp).toBe(pip.maxHp - 5);
});

test('a prone foe uses its last action to Crawl clear of burning oil', () => {
  const rider = hero('pip'), orc = foe('orc-veteran');
  const e = arena([[rider, 1, 5], [orc, 5, 5]]);
  drive(e.afflict(orc, 'prone', 1, rider));
  orc.turn.actions = 1;
  expect(decide(e, orc).action).toBe('stand');
  e.spills.push({ kind: 'oil', cells: new Set(['5,5', '4,5', '5,4']), dc: 15, until: e.round + 1 });
  const command = decide(e, orc);
  expect(command.action).toBe('crawl');
  act(e, orc, command.action, command.target);
  expect(e.burning(orc)).toBe(false);
  expect(condition(orc, 'prone')).toBe(1);
  expect(orc.turn.actions).toBe(0);
});

test('Crawl needs Speed 10, a free square and enough movement to reach it', () => {
  const { e, pip, orc, fall, action } = threatened();
  expect(action('crawl')).toBeUndefined();
  fall();
  pip.speed = 5;
  expect(action('crawl')!.blocked).toMatch(/10/);
  act(e, pip, 'crawl', { point: { x: 5, y: 6 } });
  pip.speed = 10;
  expect(action('crawl')!.blocked).toBeNull();
  e.grid.at({ x: 5, y: 6 })!.difficult = 'rubble';
  for (const point of [pip.pos, orc.pos, { x: 5, y: 6 }, { x: 3, y: 5 }]) act(e, pip, 'crawl', { point });
  expect(pip.turn.actions).toBe(3);
  expect(orc.reaction).toBe(true);
});

test.each(['grabbed', 'restrained'] as const)('%s riders cannot change posture or Crawl', held => {
  const { e, pip, orc, action, fall } = threatened();
  drive(e.afflict(pip, held, 1, orc));
  expect(action('drop-prone')!.blocked).toBeTruthy();
  fall();
  expect(action('stand')!.blocked).toBeTruthy();
  expect(action('crawl')!.blocked).toBeTruthy();
});

test('the Hopscotch Pin still makes only the first Stand free and safe', () => {
  const { e, pip, orc, fall, action } = threatened();
  pip.feats.add('skipper');
  fall();
  act(e, pip, 'stand');
  expect(pip.turn.actions).toBe(3);
  expect(orc.reaction).toBe(true);
  fall();
  expect(action('stand')).toMatchObject({ cost: 1, provokes: true });
});

test('cover on open ground protects only against ranged attacks, keeps off-guard and ends with movement', () => {
  const rider = hero('maren'), archer = foe('archer-sentry');
  const e = arena([[rider, 3, 5], [archer, 11, 5]], new LoadedDice([d20(9)]));
  const [blade, bow] = archer.attacks;
  const action = (id: string) => actionsFor(e, rider).find(a => a.id === id)!;
  expect(action('take-cover').blocked).toBeTruthy();
  act(e, rider, 'drop-prone');
  expect(action('take-cover').blocked).toBeNull();
  act(e, rider, 'take-cover');
  expect(strikePreview(e, archer, bow!, rider)).toMatchObject({ dc: 20, notes: expect.arrayContaining(['AC −2 prone', 'AC +4 prone cover']) });
  expect(e.ac(rider, archer, blade).total).toBe(16);
  expect(e.saveMods(rider, 'ref', [], archer).total).toBe(0);
  expect(action('hide').blocked).toBeTruthy();
  expect(drive(e.strike(archer, bow!, rider)).result.degree).toBe(1);
  act(e, rider, 'crawl', { point: { x: 3, y: 6 } });
  expect(e.ac(rider, archer, bow).total).toBe(16);
});

test('prone cover and the shield never stack, and standing ends the cover', () => {
  const rider = hero('maren'), archer = foe('archer-sentry');
  const e = arena([[rider, 3, 5], [archer, 11, 5]]);
  drive(e.afflict(rider, 'prone', 1, archer));
  act(e, rider, 'raise-shield');
  act(e, rider, 'take-cover');
  expect(e.ac(rider, archer, archer.attacks[1]).total).toBe(20);
  expect(e.ac(rider, archer, archer.attacks[0]).total).toBe(18);
  act(e, rider, 'stand');
  expect(rider.effects.some(x => x.id === 'cover')).toBe(false);
  expect(e.ac(rider, archer, archer.attacks[1]).total).toBe(20);
});

test.each([true, false])('Ignition uses the same AC in preview and play · adjacent %s', adjacent => {
  const pip = hero('pip'), caster = foe('goblin-pyro');
  const dice = new LoadedDice([[1, 6], [1, 6], d20(8)]);
  const e = arena([[pip, 5, 5], [caster, adjacent ? 6 : 8, 5]], dice);
  act(e, pip, 'drop-prone');
  act(e, pip, 'take-cover');
  const spell = actionsFor(e, caster).find(a => a.spell === 'ignition')!;
  expect(spell.preview!(pip).dc).toBe(adjacent ? 16 : 20);
  const { events } = act(e, caster, spell.id, { creatures: [pip.id] });
  expect(events).toContainEqual(expect.objectContaining({ t: 'log', detail: expect.stringContaining(adjacent ? '17 vs 16' : '17 vs 20') }));
  expect(pip.hp < pip.maxHp).toBe(adjacent);
});

test('a prone move survives replay and undo without exposing new actions in legacy fights', () => {
  const plan = {
    scene: 'metro', time: 'night' as const, seed: 1, challenge: 'easy' as const,
    party: [{ build: PREMADES[0]!, at: { x: 9, y: 6 } }], foes: [{ id: 'giant-rat', at: { x: 9, y: 5 } }],
  };
  const old = new Timeline(plan);
  old.replay(undefined, 0, true);
  expect(old.canAnswer({ action: 'drop-prone' })).toBe(false);
  const line = new Timeline({ ...plan, ...FIGHT_RULES });
  for (const action of ['drop-prone', 'take-cover', 'crawl']) {
    while ('event' in line.step) line.proceed();
    const answer = { action, ...(action === 'crawl' && { target: { point: { x: 8, y: 6 } } }) };
    expect(line.canAnswer(answer)).toBe(true);
    line.answer(answer);
  }
  const saved = structuredClone(line.save());
  const back = Timeline.resume(saved);
  expect(back.save()).toEqual(saved);
  expect(back.heroes[0]!.pos.x).toBe(8);
  back.replay(undefined, 2, true);
  expect(back.heroes[0]!.pos.x).toBe(9);
  expect(back.heroes[0]!.effects.map(f => f.id)).toEqual(['prone', 'cover']);
});
