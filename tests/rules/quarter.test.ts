import { expect, test } from 'vitest';
import { lessonFor } from '../../src/game/lessons';
import { playable, validEntry } from '../../src/game/saved';
import { storyVictory } from '../../src/game/story-fight';
import { Timeline, type FightPlan } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { SeededRng } from '../../src/rules/core';
import { Encounter } from '../../src/rules/encounter';
import { Grid } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { encounterKey } from '../../src/story/journal';
import { newTale, World } from '../../src/story/world';
import { playTrial, trialPlan } from './balance';
import { read } from './reader';
import { act, drive, foe, hero } from './harness';

const plan: FightPlan = {
  scene: 'laundry', time: 'day', seed: 1, challenge: 'easy',
  goal: { kind: 'slay', quarter: true },
  party: [{ build: { ...PREMADES[0]!, level: 6 }, at: { x: 6, y: 6 } }],
  foes: [{ id: 'spin-cycle', name: 'Big Red', at: { x: 7, y: 6 }, hp: 74 },
    { id: 'spin-cycle', name: 'Delicates', at: { x: 14, y: 7 } }],
};

test('a single sock quarter stops a dented washer beside any hero and stays spent after reload', () => {
  const battle = new Timeline(plan);
  const step = () => { while ('event' in battle.step) battle.proceed(); };
  step();
  const target = { creatures: ['foe-0'] }, pay = { action: 'return-quarter', target };
  expect(lessonFor(battle.e, battle.heroes[0]!, [])).toBe('quarter');
  expect(battle.canAnswer(pay)).toBe(false);
  battle.answer({ action: 'strike:main:longsword', target });
  step();
  const red = battle.e.get('foe-0');
  expect(red.hp).toBeLessThan(red.maxHp);
  expect(battle.canAnswer(pay)).toBe(true);
  expect(decide(battle.e, battle.heroes[0]!)).toEqual(pay);
  battle.answer(pay);
  step();
  expect(battle.heroes[0]!.turn.actions).toBe(1);
  expect(battle.e.occupant(red.pos)).toBeUndefined();
  expect(red.hp).toBeGreaterThan(0);
  expect(battle.e.winner).toBeUndefined();
  expect(playable(battle.save())).toBe(true);
  const restored = Timeline.resume(battle.save());
  expect(restored.e.paidWasher).toBe('Big Red');
  expect(restored.e.occupant(red.pos)).toBeUndefined();
  expect(actionsFor(restored.e, restored.heroes[0]!).some(a => a.id === pay.action)).toBe(false);
  while (!('winner' in restored.step)) {
    if ('event' in restored.step) restored.proceed();
    else {
      const ask = restored.step.ask;
      restored.answer(ask.kind === 'turn' ? decide(restored.e, restored.e.get(ask.id)) : true);
    }
  }
  expect(restored.step.winner).toBe('party');
  const world = new World(newTale(PREMADES[0]!));
  const won = storyVictory(world, restored, 'shift-2', 0);
  expect(won).toMatchObject({ paidWasher: 'Big Red', defeated: 1, fallen: ['Delicates'] });
  const before = world.tale.silver;
  world.afterFight(won);
  expect(world.tale.silver - before).toBe(3);
  expect(validEntry({ k: 'fight', ...won })).toBe(true);
  expect(validEntry({ k: 'fight', ...won, paidWasher: '' })).toBe(false);
});

test('a trip frees the slot without a scratch, but allies, distant targets and a second purchase cannot spend the quarter', () => {
  const a = hero('pip'), b = hero('grukka'), red = foe('spin-cycle'), other = foe('spin-cycle', 1);
  a.pos = { x: 1, y: 2 }; b.pos = { x: 5, y: 4 };
  red.pos = { x: 2, y: 2 }; other.pos = { x: 4, y: 4 };
  const e = new Encounter(new Grid(8, 8), [a, b, red, other], new SeededRng(5), { dim: false, lamps: [] }, { goal: plan.goal });
  a.turn.actions = b.turn.actions = 3;
  const pay = (id: string) => act(e, b, 'return-quarter', { creatures: [id] });
  drive(e.afflict(other, 'prone', 1, b));
  red.hp--;
  pay(a.id); pay(red.id);
  expect(b.turn.actions).toBe(3);
  expect(pay(other.id).events).toContainEqual({ t: 'fled', id: other.id });
  expect(other.hp).toBe(other.maxHp);
  act(e, a, 'return-quarter', { creatures: [red.id] });
  expect(a.turn.actions).toBe(3);
  expect(e.occupant(red.pos)).toBe(red);
});

test('other slay battles do not grow a coin slot on reload', () => {
  const saved = new Timeline(plan).save();
  expect(playable({ ...saved, plan: { ...plan, scene: 'crypt' } })).toBe(false);
  expect(playable({ ...saved, plan: { ...plan, foes: [{ id: 'wolf', at: { x: 7, y: 6 } }] } })).toBe(false);
  const plain = new Timeline({ ...plan, goal: { kind: 'slay' } });
  expect(actionsFor(plain.e, plain.heroes[0]!).some(a => a.id === 'return-quarter')).toBe(false);
});

test('the sock quarter belongs to the party even if nobody visited the coin return, and Alba names the machine we saved', async () => {
  let saved: string | undefined;
  const trip = await read(81, { fullCampaign: true, through: 'shift-1', quit: 0.11,
    lean: (cs, w) => w.has('market-hearing') ? ['laundry', 'scrap'].find(id => cs.some(c => c.id === id)) : undefined,
    visit: ids => ids.find(id => id === 'dryer'),
    play(fight, world) {
      if (fight.scene !== 'laundry') return;
      expect(fight.goal).toEqual({ kind: 'slay', quarter: true });
      const result = playTrial(trialPlan(fight, PREMADES.slice(0, 4), 5, 'normal'));
      expect(result.win).toBe(true);
      const report = storyVictory(world, result.timeline, fight.chapter, result.down);
      saved = report.paidWasher;
      expect(saved).toBeTruthy();
      return report;
    },
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['suds-spared', 'suds-scrapped', 'shift-laundry']));
  expect(trip.tale.flags).not.toContain('suds-coin');
  expect(trip.lines.some(l => l.includes(saved + ' is back against the wall'))).toBe(true);
});

test('a cleared laundry in an earlier save does not ask for a second fight', () => {
  const old = encounterKey([{ id: 'spin-cycle', name: 'Big Red', hp: 36 }], { kind: 'slay' });
  const now = encounterKey([{ id: 'spin-cycle', name: 'Big Red', hp: 36, at: { x: 13, y: 7 } }], plan.goal);
  expect(old).toBe(now);
});
