import { expect, test } from 'vitest';
import { FIGHT_RULES } from '../../src/game/fight-rules';
import { Timeline } from '../../src/game/timeline';
import { actionsFor, type Command } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import { toCreature } from '../../src/rules/character';
import { canAct, condition, type Creature } from '../../src/rules/creature';
import { SPELLS } from '../../src/rules/data/spells';
import { PREMADES } from '../../src/rules/premades';
import { sleepStatus, sleeping } from '../../src/rules/sleep';
import { areaCells, caughtIn } from '../../src/rules/spellcasting';
import { act, arena, d20, drive, foe, hero, LoadedDice } from './harness';

const build = (level: number) => ({ ...PREMADES.find(x => x.id === 'ilyrene')!, subclass: 'mentalism', spells: ['sleep', 'fear'], level });
const wizard = (level = 1) => toCreature(build(level));
const sleep = 'cast:sleep:0';
const target = (x: Creature) => ({ creatures: [x.id] });

function duel(level: number, save: number, ...noise: number[]) {
  const c = wizard(level), rival = foe('cultist');
  rival.duty = 'guard';
  rival.saves.will = c.caster!.dc - 10;
  const dice = new LoadedDice([20, 1, save, ...noise].map(d20));
  const e = arena([[c, 5, 5], [rival, 6, 5]], dice);
  const run = e.run();
  const advance = (cmd?: Command) => {
    const logs = [];
    let step = run.next(cmd);
    while (!step.done && 'event' in step.value) {
      if (step.value.event.t === 'log') logs.push(step.value.event);
      step = run.next();
    }
    expect(step.value).toMatchObject({ ask: { kind: 'turn', id: c.id } });
    return logs;
  };
  advance();
  advance({ action: sleep, target: { point: rival.pos } });
  return { e, rival, c, dice, end: () => advance({ action: 'end' }) };
}

test.each([1, 6, 7, 10])('a Will success at level %i gives one round of drowsiness, a critical success avoids it', level => {
  const { e, rival, end } = duel(level, 10);
  expect(e.mods(rival, 'perception').total).toBe(-1);
  expect(e.mods(rival, 'ref').total).toBe(0);
  expect(canAct(rival)).toBe(true);
  end();
  expect(e.mods(rival, 'perception').total).toBe(0);
  expect(duel(level, 20).rival.effects).toEqual([]);
});

test.each([1, 6])('level %i Sleep leaves a standing target off-guard and rolls modified Perception against battle noise', level => {
  const { e, rival, c, dice, end } = duel(level, 9, 14, 15);
  expect(condition(rival, 'prone')).toBe(0);
  expect(e.ac(rival, c).total).toBe(rival.ac - 6);
  expect(e.mods(rival, 'ref').total).toBe(-4);
  expect(e.canReact(rival)).toBe(false);
  e.apply(rival, { id: 'inspired', name: 'Hero Point', source: rival.id });
  drive(e.afflict(rival, 'frightened', 2, c));
  expect(end()).toContainEqual(expect.objectContaining({ detail: 'Perception · d20 14 +4 (−4 unconscious) = 14 vs 15' }));
  expect(rival.turn.actions).toBe(0);
  expect(sleeping(rival)).toBe(true);
  expect(end()).toContainEqual(expect.objectContaining({ text: rival.name + ' wakes up' }));
  expect(rival.turn.actions).toBe(3);
  expect(canAct(rival)).toBe(true);
  expect(rival.effects.map(x => x.id)).toEqual(['inspired']);
  expect(dice.left).toBe(0);
});

test.each([1, 9])('ten missed noise checks end one minute of Sleep only for a regular failure · d20 %i', save => {
  const { rival, end, dice } = duel(1, save, ...Array(10).fill(2));
  for (let n = 0; n < 10; n++) {
    expect(sleeping(rival)).toBe(true);
    end();
  }
  expect(sleeping(rival)).toBe(save === 1);
  if (save === 1) expect(rival.effects[0]!.expires?.turns).toBe(590);
  expect(dice.left).toBe(0);
});

test.each([[7, 9, 1], [7, 1, 10], [10, 9, 1], [10, 1, 10]])('level %i with d20 %i blocks noise for %i turns then allows a check', (level, save, turns) => {
  const { rival, end, dice } = duel(level, save, 15);
  for (let n = turns; n > 0; n--) {
    expect(sleepStatus(rival).about).toContain(`for ${n} turn`);
    expect(condition(rival, 'prone')).toBe(1);
    expect(end()).toContainEqual(expect.objectContaining({ text: rival.name + ' sleeps through the noise' }));
    expect(rival.turn.actions).toBe(0);
    expect(dice.left).toBe(1);
  }
  expect(sleepStatus(rival).label).toBe('Asleep');
  expect(canAct(rival)).toBe(false);
  end();
  expect(canAct(rival)).toBe(true);
  expect(condition(rival, 'prone')).toBe(1);
  expect(dice.left).toBe(0);
});

test.each([6, 7])('level %i Sleep releases a grapple only when heightened to rank four', level => {
  const c = wizard(level), ally = hero('maren'), rival = foe('cultist');
  const e = arena([[c, 3, 3], [ally, 4, 3], [rival, 5, 3]], new LoadedDice([d20(2)]));
  drive(e.afflict(ally, 'grabbed', 1, rival));
  act(e, c, sleep, { point: rival.pos });
  expect(sleeping(rival)).toBe(true);
  expect(condition(ally, 'grabbed')).toBe(level === 6 ? 1 : 0);
});

test('a second casting cannot shorten deep sleep and waking removes all sources', () => {
  const c = wizard(7), rival = foe('cultist'), other = wizard();
  other.id = 'other';
  const dice = new LoadedDice([d20(1), d20(18), d20(9)]);
  const e = arena([[c, 2, 3], [other, 2, 4], [rival, 4, 3]], dice);
  c.caster!.spells.push('sleep');
  for (const caster of [c, c, other]) {
    caster.turn.actions = 3;
    act(e, caster, sleep, { point: rival.pos });
    expect(sleepStatus(rival).about).toContain('10 turns');
  }
  expect(dice.left).toBe(0);
  expect(rival.effects.filter(f => f.id === 'asleep')).toHaveLength(2);
  drive(e.harm(rival, [{ type: 'fire', amount: 1 }], c));
  expect(rival.effects.map(f => f.id)).toEqual(['prone']);
});

test('only actual healing or damage breaks sleep, even during deep sleep', () => {
  const { rival, c, e } = duel(7, 1);
  drive(e.heal(rival, 3, 'Heal'));
  rival.resist.fire = 5;
  drive(e.harm(rival, [{ type: 'fire', amount: 5 }], c));
  expect(sleeping(rival)).toBe(true);
  drive(e.harm(rival, [{ type: 'fire', amount: 6 }], c));
  expect(sleeping(rival)).toBe(false);
  const other = duel(7, 1);
  other.rival.hp--;
  drive(other.e.heal(other.rival, 3, 'Heal'));
  expect(other.rival.hp).toBe(other.rival.maxHp);
  expect(sleeping(other.rival)).toBe(false);
  expect(condition(other.rival, 'prone')).toBe(1);
});

test('damage that brings a sleeper to zero leaves them down without a wake-up cue', () => {
  const c = wizard(), ally = hero('maren'), rival = foe('cultist');
  const e = arena([[c, 2, 3], [ally, 3, 3], [rival, 6, 3]], new LoadedDice([d20(2)]));
  act(e, c, sleep, { point: ally.pos });
  expect(sleeping(ally)).toBe(true);
  const { events } = drive(e.harm(ally, [{ type: 'fire', amount: ally.hp }], rival));
  expect(events.some(ev => ev.t === 'log' && ev.text.includes('wakes'))).toBe(false);
  expect(ally.dying).toBe(1);
  expect(condition(ally, 'unconscious')).toBe(1);
  expect(ally.effects.some(f => f.id === 'asleep')).toBe(false);
  expect(actionsFor(e, c).some(a => a.id === 'wake')).toBe(false);
});

test('the burst prediction includes the caster, and every target still saves after the caster nods off', () => {
  const c = wizard(), ally = hero('maren'), rival = foe('cultist');
  const e = arena([[c, 3, 3], [ally, 3, 4], [rival, 4, 4]], new LoadedDice([d20(2), d20(20), d20(9)]));
  const { aim } = actionsFor(e, c).find(a => a.id === sleep)!;
  const cells = areaCells(e, c, aim, c.pos);
  expect(caughtIn(e, c, SPELLS.sleep!, aim, cells)).toEqual({ friends: [c, ally], foes: [rival] });
  act(e, c, sleep, { point: c.pos });
  expect([c, ally, rival].map(sleeping)).toEqual([true, false, true]);
});

test('Wake Up costs one manipulate action and only helps an adjacent sleeping friend', () => {
  const c = wizard(7), ally = hero('maren'), rival = foe('cultist'), helper = hero('fizzwick');
  const e = arena([[c, 2, 4], [helper, 2, 3], [ally, 4, 3], [rival, 5, 3]], new LoadedDice([d20(2), d20(2), d20(4), d20(5)]));
  act(e, c, sleep, { point: ally.pos });
  const action = () => actionsFor(e, helper).find(a => a.id === 'wake');
  expect(action()).toMatchObject({ cost: 1, provokes: true, blocked: null });
  for (const x of [c, helper, ally, rival]) act(e, helper, 'wake', target(x));
  expect(helper.turn.actions).toBe(3);
  helper.pos.x++;
  helper.freeHand = false;
  expect(action()?.blocked).toBe('Needs a free hand');
  helper.freeHand = true;
  drive(e.afflict(helper, 'restrained', 1, rival));
  expect(action()?.blocked).toBe('Restrained');
  e.drop(helper, 'restrained');
  drive(e.afflict(helper, 'grabbed', 1, rival));
  expect(action()?.grabCheck).toBe(true);
  act(e, helper, 'wake', target(ally));
  expect(sleeping(ally)).toBe(true);
  act(e, helper, 'wake', target(ally));
  expect(helper.turn.actions).toBe(1);
  expect(sleeping(ally)).toBe(false);
  expect(condition(ally, 'prone')).toBe(1);
  expect(sleeping(rival)).toBe(true);
  expect(action()).toBeUndefined();
});

test('a critical Reactive Strike disrupts Wake Up and leaves the friend asleep', () => {
  const c = wizard(), ally = hero('maren'), helper = hero('fizzwick'), orc = foe('orc-veteran');
  const e = arena([[c, 2, 5], [helper, 4, 5], [ally, 5, 5], [orc, 4, 4]], new LoadedDice([d20(2), d20(20), [1, 8]]));
  act(e, c, sleep, { point: ally.pos });
  const { events } = act(e, helper, 'wake', target(ally));
  expect(events).toContainEqual(expect.objectContaining({ text: helper.name + '’s action is disrupted' }));
  expect(sleeping(ally)).toBe(true);
  expect(helper.turn.actions).toBe(2);
  expect(orc.reaction).toBe(false);
});

test('a cultist wakes an adjacent friend before moving into range, a mindless creature leaves them asleep', () => {
  const c = wizard(7), ally = foe('cultist'), helper = foe('cultist', 1), zombie = foe('zombie-shambler', 2);
  const e = arena([[c, 1, 1], [helper, 8, 1], [ally, 7, 2], [zombie, 6, 2]], new LoadedDice([d20(1)]));
  act(e, c, sleep, { point: ally.pos });
  expect(actionsFor(e, zombie).some(a => a.id === 'wake')).toBe(false);
  expect(decide(e, helper)).toEqual({ action: 'wake', target: target(ally) });
});

test('AI can catch two foes at opposite corners without hitting the ally behind them', () => {
  const c = wizard(), a = foe('cultist'), b = foe('cultist', 1), ally = hero('maren');
  const e = arena([[c, 3, 3], [a, 6, 4], [b, 7, 3], [ally, 7, 5]]);
  const cmd = decide(e, c);
  expect(cmd).toEqual({ action: sleep, target: { point: { x: 6, y: 3 } } });
});

test.each([true, false])('saved Sleep retains its original burst and wake rules · modern %s', modern => {
  const { sleep: current, ...old } = FIGHT_RULES;
  const line = new Timeline({
    ...old, ...(modern && { sleep: current }), scene: 'metro', time: 'night', seed: 3, challenge: 'easy',
    party: [{ build: build(7), at: { x: 9, y: 6 } }, { build: PREMADES[1]!, at: { x: 8, y: 6 } }],
    foes: [{ id: 'cultist', at: { x: 9, y: 5 } }],
  }, [{ action: sleep, target: { point: { x: 9, y: 5 } } }]);
  const copy = Timeline.resume(structuredClone(line.save()));
  for (const t of [line, copy]) {
    const rival = t.e.get('foe-0');
    expect(condition(rival, 'prone')).toBe(modern ? 1 : 0);
    expect(sleeping(t.heroes[0]!)).toBe(modern);
    expect(t.e.active?.id).toBe(modern ? 'pip' : 'ilyrene');
    expect(rival.effects.find(f => f.id === 'asleep')?.note).toBe(modern ? 'light' : '23');
  }
  expect(copy.mark).toBe(line.mark);
  expect(copy.save()).toEqual(line.save());
});
