import { expect, test } from 'vitest';
import { Timeline } from '../../src/game/timeline';
import { freeMove } from '../../src/game/auto-end';
import { actionsFor, aimed, odds, strikePreview } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { Encounter, ENCOUNTER_RULES } from '../../src/rules/encounter';
import { PREMADES } from '../../src/rules/premades';
import { condition } from '../../src/rules/creature';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

function duel(...rolls: number[]) {
  const rogue = hero('pip'), orc = foe('orc-veteran');
  const dice = new LoadedDice(rolls.map(d20));
  const e = arena([[rogue, 5, 5], [orc, 6, 5]], dice);
  const action = (id: string) => actionsFor(e, rogue).find(a => a.id === id)!;
  const feint = () => act(e, rogue, 'feint', { creatures: [orc.id] });
  return { e, rogue, orc, dice, action, feint };
}

test('only the next melee attempt spends a normal Feint, even on a miss', () => {
  const { e, rogue, orc, action, feint } = duel(13, 1, 1, 1);
  const blade = rogue.attacks[0]!, thrown = rogue.attacks.find(a => a.range)!;
  feint();
  expect(action('step').cost).toBe(1);
  expect(rogue.turn.attacks).toBe(0);
  expect(e.ac(orc, rogue, thrown).total).toBe(orc.ac);
  drive(e.strike(rogue, thrown, orc));
  expect(e.ac(orc, rogue, blade).total).toBe(orc.ac - 2);
  drive(e.strike(rogue, blade, orc));
  expect(e.ac(orc, rogue, blade).total).toBe(orc.ac);
});

test('a failed Feint only exposes the rogue on a critical failure, to that foe in melee', () => {
  const { e, rogue, orc, feint } = duel(9, 1);
  feint();
  expect(e.ac(rogue, orc, orc.attacks[0]).total).toBe(rogue.ac);
  feint();
  expect(e.ac(rogue, orc, orc.attacks[0]).total).toBe(rogue.ac - 2);
  expect(e.ac(rogue, orc, orc.attacks[1]).total).toBe(rogue.ac);
  const other = foe('orc-veteran', 1);
  expect(e.offGuardReason(rogue, other, other.attacks[0])).toBeNull();
  expect(rogue.effects.find(x => x.id === 'failed-feint')?.expires).toEqual({ who: rogue.id, when: 'end', turns: 2 });
});

test('critical Feint lasts through the next turn and survives a weaker retry', () => {
  const { e, rogue, orc, feint } = duel(20, 13, 1);
  feint();
  feint();
  drive(e.strike(rogue, rogue.attacks[0]!, orc));
  expect(e.offGuardReason(orc, rogue, rogue.attacks[0])).toBe('feint');
  expect(orc.effects.find(x => x.id === 'feinted')?.expires).toEqual({ who: rogue.id, when: 'end', turns: 2 });
});

test('a Scoundrel opens the target to the whole party only on a critical success', () => {
  const { e, rogue, orc, feint } = duel(13, 20, 13);
  rogue.feats.add('scoundrel');
  const ally = hero('maren');
  ally.pos = { x: 6, y: 4 };
  feint();
  expect(e.offGuardReason(orc, ally, ally.attacks[0])).toBeNull();
  expect(orc.effects.find(x => x.id === 'feinted')?.expires?.turns).toBe(2);
  feint();
  expect(e.offGuardReason(orc, ally, ally.attacks[0])).toBe('feint');
  expect(e.offGuardReason(orc, rogue, rogue.attacks.find(a => a.range))).toBeNull();
  feint();
  expect(e.offGuardReason(orc, ally, ally.attacks[0])).toBe('feint');
});

test.each([13, 20])('the second blade forecasts the same AC and sneak damage as a real follow-up after Feint on %i', roll => {
  const { e, rogue, orc, feint } = duel(roll, 1);
  const [first, second] = rogue.attacks;
  feint();
  const preview = strikePreview(e, rogue, second!, orc, { followThrough: true, map: e.mapPenalty(rogue, second!, orc, 1) });
  expect(preview.dc).toBe(orc.ac - (roll === 20 ? 2 : 0));
  expect(e.ac(orc, rogue, first).total).toBe(orc.ac - 2);
  drive(e.strike(rogue, first!, orc));
  expect(strikePreview(e, rogue, second!, orc)).toEqual(preview);
});

test.each([1, 9, 13, 20])('Scoundrel Step after a roll of %i works at zero actions without provoking', roll => {
  const { e, rogue, orc, dice, feint, action } = duel(roll);
  rogue.feats.add('scoundrel');
  rogue.turn.actions = 1;
  orc.reaction = true;
  feint();
  expect(freeMove(e, rogue, action('step'))).toBe(true);
  act(e, rogue, 'step', { point: orc.pos });
  expect(action('step').cost).toBe(0);
  const to = { x: 4, y: 5 };
  act(e, rogue, 'step', { point: to });
  expect(rogue.pos).toEqual(to);
  expect(rogue.turn.actions).toBe(0);
  expect(action('step').blocked).toBeTruthy();
  expect(orc.reaction).toBe(true);
  expect(dice.left).toBe(0);
});

test('an intervening action forfeits the Step, while using it preserves Green Laces', () => {
  const { e, rogue, feint, action } = duel(13, 13);
  rogue.feats.add('scoundrel');
  rogue.feats.add('green-laces');
  feint();
  act(e, rogue, 'step', { point: { x: 5, y: 4 } });
  expect(action('step').desc).toContain('Laces');
  expect(rogue.turn.free.has('green-laces')).toBe(false);
  feint();
  act(e, rogue, 'hero-point');
  expect(rogue.turn.immediateMove).toBeUndefined();
  expect(action('step').desc).toContain('Laces');
});

test('a bow and agile unarmed attacks do not qualify for the Scoundrel Step', () => {
  const { e, rogue, action, feint } = duel(1, 13);
  rogue.feats.add('scoundrel');
  act(e, rogue, 'swap');
  expect(rogue.attacks[0]!.range).toBeTruthy();
  feint();
  expect(action('step').cost).toBe(1);
});

test('Feint preview includes Outwit and the current Perception DC without spending a roll', () => {
  const { e, rogue, orc, action, feint, dice } = duel(14 - 2 - hero('pip').skills.deception);
  rogue.feats.add('outwit');
  e.apply(orc, { id: 'prey', name: 'Prey', source: rogue.id });
  drive(e.afflict(orc, 'frightened', 2, rogue));
  const p = action('feint').preview!(orc);
  expect(p).toMatchObject({ bonus: rogue.skills.deception + 2, dc: 14, notes: ['+2 outwit'], odds: odds(rogue.skills.deception + 2, 14) });
  expect(dice.left).toBe(1);
  feint();
  expect(e.offGuardReason(orc, rogue, rogue.attacks[0])).toBe('feint');
});

test.each([false, true])('Demoralize previews the same animal penalty and fear defense it rolls, glare %s', glare => {
  const ranger = hero('grukka'), wolf = foe('wolf');
  ranger.feats.add('outwit');
  if (glare) ranger.feats.add('intimidating-glare');
  const bonus = ranger.skills.intimidation + 2 - (glare ? 0 : 4);
  const dc = 10 + wolf.saves.will + 1;
  const e = arena([[ranger, 4, 4], [wolf, 7, 4]], new LoadedDice([d20(dc - bonus)]));
  e.apply(wolf, { id: 'anthem', name: 'Anthem', source: wolf.id, mods: [{ stat: 'will', type: 'status', value: 1, label: 'anthem' }] });
  act(e, ranger, 'hunt-prey', { creatures: [wolf.id] });
  const action = () => actionsFor(e, ranger).find(a => a.id === 'demoralize')!;
  const preview = action().preview!(wolf);
  expect(preview).toMatchObject({ kind: 'skill', bonus, dc, odds: odds(bonus, dc) });
  expect(preview.notes.includes('−4 no shared language')).toBe(!glare);
  act(e, ranger, 'demoralize', { creatures: [wolf.id] });
  expect(condition(wolf, 'frightened')).toBe(1);
  expect(aimed(e, ranger, action(), { creatures: [wolf.id] })).toBe(false);
});

test('no Step is advertised when every exit is difficult terrain or occupied', () => {
  const { e, rogue, orc, action, feint } = duel(13);
  rogue.feats.add('scoundrel');
  for (const cell of e.grid.cells) cell.difficult = 'rubble';
  expect(action('feint').preview!(orc).also).not.toContain('Free Step');
  feint();
  expect(action('step').cost).toBe(1);
});

test('You’re Next skips immune and previously challenged targets, even after a failed Demoralize', () => {
  const rogue = hero('pip'), rat = foe('giant-rat'), skeleton = foe('skeleton-guard', 1);
  const orc = foe('orc-scrapper', 2), distant = foe('goblin-commando', 3);
  rogue.feats.add('youre-next');
  const e = arena([[rogue, 4, 4], [rat, 5, 4], [skeleton, 4, 5], [orc, 6, 4], [distant, 12, 4]], new LoadedDice([d20(1), d20(12)]));
  act(e, rogue, 'demoralize', { creatures: [orc.id] });
  expect(condition(orc, 'frightened')).toBe(0);
  expect(e.demoralizeBlocked(rogue, orc)).toBe('Already tried');
  expect(e.demoralizeBlocked(rogue, distant)).toBe('Out of range');
  const { asks } = drive(e.harm(rat, [{ amount: 30, type: 'slashing' }], rogue));
  expect(asks).toMatchObject([{ kind: 'reaction', name: 'You’re Next', prompt: expect.stringContaining(distant.name) }]);
  expect(condition(distant, 'frightened')).toBe(1);
  expect(rogue.reaction).toBe(false);
});

test('You’re Next keeps the reaction if no eligible target remains', () => {
  const rogue = hero('pip'), rat = foe('giant-rat'), skeleton = foe('skeleton-guard', 1);
  rogue.feats.add('youre-next');
  const e = arena([[rogue, 4, 4], [rat, 5, 4], [skeleton, 4, 5]], new LoadedDice([]));
  const { asks } = drive(e.harm(rat, [{ amount: 30, type: 'slashing' }], rogue));
  expect(asks).toEqual([]);
  expect(rogue.reaction).toBe(true);
});

test('replaying an earlier failed Feint preserves the return attack and the next turn', () => {
  const line = new Timeline({
    scene: 'metro', sets: true, greaterCover: true, time: 'night', seed: 100, challenge: 'easy',
    party: [{ build: PREMADES.find(b => b.id === 'pip')!, at: { x: 9, y: 6 } }],
    foes: [{ id: 'orc-veteran', at: { x: 9, y: 5 } }],
  }, [{ action: 'feint', target: { creatures: ['foe-0'] } }, { action: 'end' }]);
  const resumed = Timeline.resume(structuredClone(line.save()));
  while ('event' in resumed.step) resumed.proceed();
  expect(resumed.answers).toHaveLength(2);
  expect(resumed.step).toMatchObject({ ask: { id: 'pip', kind: 'turn' } });
  expect(resumed.heroes[0]!.hp).toBe(6);
  expect(resumed.mark).toBe(-695776767);
});

test('older foes keep their recorded choice against Courageous Anthem, new foes see the fear bonus', () => {
  const c = foe('skeletal-champion'), target = hero('grukka');
  const e = arena([[c, 5, 5], [target, 6, 5]]);
  e.apply(target, { id: 'anthem', name: 'Anthem', source: target.id, mods: [{ stat: 'will', type: 'status', value: 1, label: 'anthem' }] });
  c.turn.attacks = 2;
  c.turn.actions = 1;
  const { socialChecks, ...rules } = ENCOUNTER_RULES;
  const old = new Encounter(e.grid, e.creatures, e.rng, e.lighting, { rules });
  old.active = c;
  old.round = e.round;
  old.order = e.order;
  expect(decide(old, c).action).toBe('demoralize');
  expect(decide(e, c).action).toBe('strike:m1');
});
