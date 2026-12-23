import { describe, expect, test } from 'vitest';
import { type FightPlan, type SavedFight, Timeline } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { actionsFor } from '../../src/rules/actions';
import { MOST_HERO_POINTS, carried, carry } from '../../src/rules/carry';
import { toCreature } from '../../src/rules/character';
import { type Creature, alive } from '../../src/rules/creature';
import type { Encounter, Goal } from '../../src/rules/encounter';
import { key } from '../../src/rules/grid';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { luckOf } from '../../src/story/journal';
import { arrange, led } from '../../src/rules/goals';
import { MONSTERS } from '../../src/rules/data/monsters';
import { STATIONS, board, stops } from '../../src/game/run';
import { LoadedDice, act, arena, d20, drive, foe, hero } from './harness';

const spots = { party: [{ x: 3, y: 3 }, { x: 4, y: 3 }, { x: 3, y: 4 }, { x: 4, y: 4 }], foes: [{ x: 15, y: 10 }, { x: 16, y: 10 }, { x: 15, y: 11 }, { x: 16, y: 11 }] };
const plan = (foes: Omit<FightPlan['foes'][number], 'at'>[], goal?: FightPlan['goal'], seed = 4): FightPlan => ({
  scene: 'mall', time: 'day', seed, party: PREMADES.slice(0, 4).map((build, i) => ({ build, at: spots.party[i]! })), foes: foes.map((f, i) => ({ ...f, at: spots.foes[i]! })), ...(goal ? { goal } : {}),
});
/** Plays with everyone in the party standing still, or deciding for themselves. Calls `watch` after every step. */
function play(t: Timeline, idle: boolean, watch: (e: Encounter) => void = () => {}) {
  while (!('winner' in t.step)) {
    if ('event' in t.step) t.proceed();
    else { const { ask } = t.step; t.answer(ask.kind === 'turn' ? (idle ? { action: 'end' } : decide(t.e, t.e.get(ask.id))) : true); }
    watch(t.e);
  }
  return t.step.winner;
}
const kill = (e: Encounter, c: Creature) => drive(e.harm(c, [{ amount: 500, type: 'force', label: 'test' }], undefined));

describe('goals', () => {
  test('dropping the leader wins with the rest still standing, and dropping anyone else doesn’t', () => {
    const t = new Timeline(plan([{ id: 'rift-adept' }, { id: 'cultist' }, { id: 'skeleton-guard' }], { kind: 'leader', id: 'foe-0' }));
    kill(t.e, t.e.get('foe-1'));
    expect(t.e.winner).toBeUndefined();
    kill(t.e, t.e.get('foe-0'));
    expect(t.e.winner).toBe('party');
    expect(alive(t.e.get('foe-2'))).toBe(true);
  });
  test('holding wins when the rounds run out and not before', () => {
    const t = new Timeline(plan([{ id: 'zombie-shambler' }, { id: 'zombie-shambler' }], { kind: 'hold', rounds: 2 }));
    let latest = 0;
    expect(play(t, true, (e) => { latest = Math.max(latest, e.round); if (e.round <= 2) expect(e.winner).toBeUndefined(); })).toBe('party');
    expect(latest).toBe(3);
  });
  test('a last living foe doesn’t cut a hold short, though it would run from any other fight', () => {
    const over = (goal: Goal) => { const e = new Timeline(plan([{ id: 'goblin-warrior' }, { id: 'goblin-warrior' }, { id: 'goblin-warrior' }], goal)).e; for (const c of e.creatures.filter((x) => x.side === 'foe').slice(1)) { c.hp = 0; c.dead = true; } e.checkOver(); return e.winner; };
    expect(over({ kind: 'slay' })).toBe('party');
    expect(over({ kind: 'hold', rounds: 5 })).toBeFalsy();
  });
  test('holding isn’t won while more are still on their way', () => {
    const t = new Timeline(plan([{ id: 'giant-rat' }, { id: 'giant-rat', round: 3 }], { kind: 'hold', rounds: 5 }));
    kill(t.e, t.e.get('foe-0'));
    expect(t.e.winner).toBeUndefined();
  });
  test('losing everyone loses, whatever the goal', () => {
    const t = new Timeline(plan([{ id: 'giant-rat' }], { kind: 'hold', rounds: 1 }));
    for (const c of t.e.creatures.filter((x) => x.side === 'party')) { c.heroPoints = 0; c.wounded = 3; kill(t.e, c); }
    expect(t.e.winner).toBe('foe');
  });
});

describe('arranging a fight', () => {
  const ids = ['giant-rat', 'plague-zombie', 'giant-rat'];
  test('the leader is the strongest, and is the one to stop', () => { const { foes, goal } = arrange(ids, 'leader'); expect(foes[0]!.id).toBe('plague-zombie'); expect(goal).toEqual({ kind: 'leader', id: 'foe-0' }); });
  test('standing around for the whole of “Hold out” costs the party dearly', () => {
    let lost = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { foes, goal } = arrange(['orc-scrapper', 'orc-scrapper', 'goblin-warrior', 'goblin-warrior'], 'hold'), t = new Timeline({ ...plan(foes, goal, seed), party: plan(foes).party.map((p, i) => ({ ...p, at: { x: 8 + (i % 2), y: 10 + (i >> 1) } })) });
      play(t, true);
      lost += t.heroes.reduce((sum, c) => sum + 1 - c.hp / c.maxHp, 0) / 4;
    }
    expect(lost / 12).toBeGreaterThan(0.5);
  });
  test('somebody is always there from the start', () => { for (const n of [1, 2, 5, 10]) { const { foes } = arrange(Array.from({ length: n }, () => 'giant-rat'), 'hold'); expect(foes).toHaveLength(n); expect(foes[0]!.round).toBe(1); expect(foes.every((f) => f.round! <= 4)).toBe(true); } });
});

describe('reinforcements', () => {
  test('turn up in their round on free ground, and take turns', () => {
    const t = new Timeline(plan([{ id: 'zombie-shambler' }, { id: 'goblin-warrior', round: 2 }], { kind: 'hold', rounds: 4 }));
    const acted = new Set<string>();
    expect(t.e.creatures.some((c) => c.id === 'foe-1')).toBe(false);
    play(t, true, (e) => {
      if (e.active) acted.add(e.active.id);
      if (e.round < 2) expect(e.creatures.some((c) => c.id === 'foe-1')).toBe(false);
      expect(new Set(e.creatures.filter(alive).map((c) => key(c.pos))).size).toBe(e.creatures.filter(alive).length);
    });
    expect(acted.has('foe-1')).toBe(true);
  });
  test('don’t land on somebody already standing there', () => {
    const p = plan([{ id: 'zombie-shambler' }, { id: 'giant-rat', round: 1 }, { id: 'giant-rat', round: 2 }]);
    p.foes[2]!.at = { ...p.party[0]!.at };
    const t = new Timeline(p);
    play(t, true, (e) => { const late = e.creatures.find((c) => c.id === 'foe-2'); if (late && e.round === 2) expect(late.pos).not.toEqual(p.party[0]!.at); });
  });
  test('survive saving, loading, and taking a move back', () => {
    const t = new Timeline(plan([{ id: 'zombie-shambler' }, { id: 'giant-rat', round: 2 }], { kind: 'hold', rounds: 5 }));
    while (t.e.round < 3) { if ('event' in t.step) t.proceed(); else if ('ask' in t.step) t.answer(t.step.ask.kind === 'turn' ? { action: 'end' } : true); }
    const ids = (x: Timeline) => x.e.creatures.map((c) => [c.id, c.hp, key(c.pos)]);
    while ('event' in t.step) t.proceed();
    const back = Timeline.resume(JSON.parse(JSON.stringify(t.save())) as SavedFight);
    expect(ids(back)).toEqual(ids(t));
    t.replay(undefined, 0, true);
    expect(t.e.creatures.some((c) => c.id === 'foe-1')).toBe(false);
  });
});

describe('morale', () => {
  const last = (ids: string[], keep: number) => { const t = new Timeline(plan(ids.map((id) => ({ id })))); ids.forEach((_, i) => { if (i !== keep) kill(t.e, t.e.get(`foe-${i}`)); }); return t.e.winner; };
  test('the last goblin of three runs', () => expect(last(['goblin-warrior', 'goblin-warrior', 'goblin-warrior'], 0)).toBe('party'));
  test('the last goblin of two fights on', () => expect(last(['goblin-warrior', 'goblin-warrior'], 0)).toBeUndefined());
  test('the dead don’t run', () => expect(last(['goblin-warrior', 'goblin-warrior', 'skeleton-guard'], 2)).toBeUndefined());
  test('nobody runs from a party with one hero left standing', () => {
    const t = new Timeline(plan(['goblin-warrior', 'goblin-warrior', 'goblin-warrior'].map((id) => ({ id }))));
    for (const c of t.e.creatures.filter((x) => x.side === 'party').slice(1)) kill(t.e, c);
    kill(t.e, t.e.get('foe-0')); kill(t.e, t.e.get('foe-1'));
    expect(t.e.winner).toBeUndefined();
  });
});

describe('Hero Points', () => {
  test('roll the next check twice, keep the better, and are gone afterward', () => {
    const maren = hero('maren'), rat = foe('giant-rat');
    const dice = new LoadedDice([d20(2), d20(19), ...Array.from({ length: 8 }, (): [number, number] => [1, 8])]);
    const e = arena([[maren, 5, 5], [rat, 6, 5]], dice);
    act(e, maren, 'hero-point');
    expect(maren.turn.actions).toBe(3);
    expect(maren.heroPoints).toBe(0);
    expect(actionsFor(e, maren).some((a) => a.id === 'hero-point')).toBe(false);
    const strike = actionsFor(e, maren).find((a) => a.id.startsWith('strike:'))!;
    const { events } = act(e, maren, strike.id, { creatures: [rat.id] });
    expect(events.find((x) => x.t === 'swing')).toMatchObject({ degree: expect.any(Number) });
    expect((events.find((x) => x.t === 'swing') as { degree: number }).degree).toBeGreaterThanOrEqual(2);
    expect(maren.effects.some((x) => x.id === 'inspired')).toBe(false);
  });
  test.each([[true, false], [false, true]])('spending one on death: %s, so dead is %s', (spend, dead) => {
    const maren = hero('maren'), e = arena([[maren, 5, 5], [foe('giant-rat'), 9, 9]]);
    maren.wounded = 3;
    const { asks } = drive(e.harm(maren, [{ amount: 500, type: 'force', label: 'test' }], undefined), () => spend);
    expect(asks.map((a) => a.kind === 'reaction' && a.name)).toEqual(['Hero Point']);
    expect([maren.dead, maren.heroPoints]).toEqual([dead, spend ? 0 : 1]);
  });
  test('foes have none', () => { const rat = foe('giant-rat'), e = arena([[rat, 5, 5], [hero('maren'), 9, 9]]); expect(actionsFor(e, rat).some((a) => a.id === 'hero-point')).toBe(false); });
  test('come from checks passed since the last fight', () => {
    const passed = (by: string) => ({ k: 'choose', id: 'x', passed: true, by }) as const;
    expect(luckOf([passed('maren'), { k: 'say' }], ['pip'])).toEqual(['pip', 'maren']);
    expect(luckOf([passed('maren'), { k: 'fight', falls: 0, fallen: [], living: 0 }, passed('pip'), { k: 'choose', id: 'y', passed: false, by: 'maren' }], ['pip'])).toEqual(['pip']);
  });
});

describe('carrying a hero between fights', () => {
  test.each(PREMADES.map((b) => b.id))('%s comes back exactly as they left', (id) => {
    const build = PREMADES.find((b) => b.id === id)!, c = toCreature(build);
    c.hp = 3; c.wounded = 1; c.heroPoints = 2;
    if (c.caster) { c.caster.spent = [...c.caster.spells.slice(0, 1)]; c.caster.focus = 0; if (c.caster.font) c.caster.font.left = 1; }
    const state = carried(c), back = carry(toCreature(build), JSON.parse(JSON.stringify(state)) as typeof state);
    expect(carried(back)).toEqual(state);
  });
  test('can’t exceed the Hero Point limit or full health', () => { const c = carry(hero('maren'), { heroPoints: 9, hp: 999 }); expect([c.heroPoints, c.hp]).toEqual([MOST_HERO_POINTS, c.maxHp]); });
});

test('a named foe keeps its name and face, and the numbering of the others', () => {
  const look = foe('cultist').look, [a, b, c] = spawnGroup([{ id: 'rift-adept', name: 'The Conductor', look }, 'skeleton-guard', { id: 'skeleton-guard' }]);
  expect(a).toMatchObject({ name: 'The Conductor', look });
  expect(b!.name).not.toBe(c!.name);
});

test('whoever leads outranks and outlasts everyone else', () => {
  for (let seed = 1; seed < 200; seed++) for (let at = 0; at < STATIONS.length - 1; at++) for (const size of [3, 4]) for (const express of [false, true]) for (const s of stops({ ...board(PREMADES.slice(0, size), seed), express, cleared: at })) {
    if (s.goal !== 'leader') continue;
    const [first, ...rest] = arrange(s.foes, 'leader').foes.map((f) => MONSTERS[f.id]!);
    for (const r of rest) { expect(first!.level).toBeGreaterThan(r.level); expect(first!.hp).toBeGreaterThan(r.hp); }
  }
  expect(led(['giant-rat', 'zombie-shambler'])).toBe(false);
  expect(led(['orc-scrapper', 'zombie-shambler', 'cultist'])).toBe(false);
});

test('a stop offers new places and a new find when it can', () => {
  for (let seed = 1; seed < 100; seed++) {
    const run = { ...board(PREMADES.slice(0, 4), seed), cleared: 1 }, seen = stops(run).flatMap((s) => [s.scene, ...(s.reward.kind === 'boon' ? [s.reward.id] : [])]);
    for (const s of stops({ ...run, seen, cleared: 2 })) { expect(seen).not.toContain(s.scene); if (s.reward.kind === 'boon') expect(seen).not.toContain(s.reward.id); }
  }
});
