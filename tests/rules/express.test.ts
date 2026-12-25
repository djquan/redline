import { describe, expect, test } from 'vitest';
import { lost } from '../../src/game/outcome';
import { type FightPlan, Timeline } from '../../src/game/timeline';
import { decide } from '../../src/rules/ai';
import { actionsFor, type Command } from '../../src/rules/actions';
import { alive } from '../../src/rules/creature';
import { type Encounter, type GameEvent, LANE } from '../../src/rules/encounter';
import { SeededRng } from '../../src/rules/core';
import { PREMADES } from '../../src/rules/premades';
import { spawnGroup } from '../../src/rules/monster';
import { act, arena, drive, hero } from './harness';

/** The boss a long way from the party, so nothing but the train reaches anybody. */
const plan = (seed: number, rows = [6, 6, 7, 11]): FightPlan => ({
  scene: 'metro', time: 'night', seed, goal: { kind: 'leader', id: 'foe-0' },
  party: PREMADES.slice(0, 4).map((build, i) => ({ build, at: { x: 1 + i, y: rows[i]! } })),
  foes: [{ id: 'wight', name: 'The Motorman', hp: 500, feats: ['conducts'], at: { x: 21, y: 5 } }],
});
type Player = (e: Encounter, id: string) => Command;
const waits: Player = () => ({ action: 'end' });
/** Plays until the first train has come, or the round count runs out. */
function untilTrain(seed: number, play: Player, rows?: number[]) {
  const t = new Timeline(plan(seed, rows)), seen: GameEvent[] = [];
  let struck = false, row = -1, waiting: { id: string; y: number }[] = [];
  while (!('winner' in t.step) && t.e.round < 6) {
    if ('ask' in t.step) { const { ask } = t.step; if (struck) break; t.answer(ask.kind === 'turn' ? play(t.e, ask.id) : false); continue; }
    const ev = t.step.event;
    if (ev.t === 'called') row = ev.row;
    if (ev.t === 'express') { struck = true; waiting = t.e.creatures.filter((c) => c.side === 'party').map((c) => ({ id: c.id, y: c.pos.y })); }
    if (struck && ev.t === 'turn') break;
    seen.push(ev); t.proceed();
  }
  return { t, seen, row, waiting, hurt: seen.slice(seen.findIndex((x) => x.t === 'express')).flatMap((x) => (x.t === 'hurt' && x.type === 'bludgeoning' ? [x.id] : [])) };
}

describe('the express', () => {
  test('is called down the lane with the most heroes in it, and hits only whoever stayed there', () => {
    const struck = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const { row, waiting, hurt } = untilTrain(seed, waits);
      const inside = waiting.filter((c) => c.y >= row && c.y < row + LANE).map((c) => c.id);
      expect(inside.length).toBe(3);
      for (const id of hurt) { if (id !== 'foe-0') expect(inside).toContain(id); struck.add(id); }
      expect(hurt).not.toContain('foe-0');
    }
    expect(struck.size).toBe(3);
  });
  test('gives every hero a turn to get out of the way, and the computer takes it', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { seen, hurt } = untilTrain(seed, (e, id) => decide(e, e.get(id)));
      const from = seen.findIndex((x) => x.t === 'called'), turns = seen.slice(from, seen.findIndex((x) => x.t === 'express')).flatMap((x) => (x.t === 'turn' ? [x.id] : []));
      for (const p of PREMADES.slice(0, 4)) expect(turns).toContain(p.id);
      expect(hurt.filter((id) => id !== 'foe-0')).toEqual([]);
    }
  });
  test('runs over his own crew too, but nobody who is already down', () => {
    const e = arena([[hero('maren'), 5, 5], [hero('pip'), 6, 6], ...spawnGroup([{ id: 'wight', name: 'The Motorman', feats: ['conducts'] }, 'zombie-shambler']).map((c, i): [typeof c, number, number] => [c, 15 + i * 2, 6])], new SeededRng(4));
    const [maren, pip, boss, zombie] = e.creatures as [typeof e.creatures[0], typeof e.creatures[0], typeof e.creatures[0], typeof e.creatures[0]];
    e.express = 5;
    pip.hp = 0;
    expect([maren, boss, zombie].map((c) => e.inLane(c))).toEqual([true, false, true]);
    expect(e.lane()).toHaveLength(LANE * e.grid.w);
    expect([maren, zombie, pip].filter((c) => alive(c) && e.inLane(c))).toEqual([maren, zombie]);
  });
  test('comes every other turn, and a saved fight remembers it’s on its way', () => {
    const t = new Timeline(plan(9)), kinds: string[] = [];
    while (!('winner' in t.step) && kinds.length < 4) {
      if ('ask' in t.step) {
        if (t.e.express !== null && t.answers.length) expect(Timeline.resume(structuredClone(t.save())).e.express).toBe(t.e.express);
        t.answer(t.step.ask.kind === 'turn' ? { action: 'end' } : false); continue;
      }
      if (t.step.event.t === 'called' || t.step.event.t === 'express') kinds.push(t.step.event.t);
      t.proceed();
    }
    expect(kinds).toEqual(['called', 'express', 'called', 'express']);
  });
});

test('a hero dropped halfway through a friend’s square falls back to one of their own', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const [walker, friend, guard] = [hero('maren'), hero('pip'), spawnGroup(['wight'])[0]!];
    guard.feats = new Set([...guard.feats, 'reactive-strike']);
    const e = arena([[walker, 4, 5], [friend, 6, 5], [guard, 7, 6]], new SeededRng(seed));
    walker.hp = 1;
    const events = drive(e.walk(walker, [4, 5, 6, 7, 8].map((x) => ({ x, y: 5 }))), () => false).events;
    if (walker.hp > 0) continue;
    expect(walker.pos).toEqual({ x: 5, y: 5 });
    expect(events.filter((x) => x.t === 'step').at(-1)).toMatchObject({ to: { x: 5, y: 5 }, kind: 'forced' });
    return;
  }
  throw new Error('Nobody was ever dropped in the square');
});

test('a loss to the express identifies the last rider and gives a way out of the lane, also after resuming', () => {
  const opening = plan(7);
  opening.party = [{ ...opening.party[0]!, state: { hp: 1 } }];
  const play = (start: Timeline) => {
    while (!('winner' in start.step)) {
      if ('ask' in start.step) start.answer(start.step.ask.kind === 'turn' ? { action: 'end' } : false);
      else start.proceed();
    }
    return lost(start.e);
  };
  const run = new Timeline(opening);
  while (!('ask' in run.step)) run.proceed();
  const resumed = Timeline.resume(structuredClone(run.save()));
  const message = play(run);
  expect(message).toContain('The express caught Maren Holt');
  expect(message).toContain('marked lane');
  expect(message).not.toContain('Motorman dropped');
  expect(play(resumed)).toBe(message);
});

describe('throwing the points', () => {
  const station = () => {
    const [driver, guard] = spawnGroup([{ id: 'wight', name: 'The Motorman', feats: ['conducts'] }, 'zombie-shambler']);
    const m = hero('maren'), p = hero('pip');
    const e = arena([[m, 5, 5], [p, 5, 6], [driver!, 8, 11], [guard!, 9, 11]]);
    const action = () => actionsFor(e, m).find(x => x.id === 'switch-track');
    return { e, m, p, driver: driver!, guard: guard!, action };
  };

  test('only a hero in the lit lane can spend two actions to redirect one train for the whole party', () => {
    const { e, m, p, action } = station();
    expect(action()).toBeUndefined();
    e.express = 11;
    expect(action()?.blocked).toBeTruthy();
    act(e, m, 'switch-track', { point: { x: 2, y: 6 } });
    expect(m.turn.actions).toBe(3);
    e.express = 5;
    expect(action()?.blocked).toBeNull();
    m.turn.actions = 1;
    act(e, m, 'switch-track', { point: { x: 2, y: 11 } });
    expect(e.express).toBe(5);
    m.turn.actions = 3;
    const { events } = act(e, m, 'switch-track', { point: { x: 2, y: 11 } });
    expect(events.some(ev => ev.t === 'routed')).toBe(true);
    expect([m.turn.actions, e.express, e.switched]).toEqual([1, 10, true]);
    e.express = 5;
    act(e, p, 'switch-track', { point: { x: 2, y: 11 } });
    expect(e.express).toBe(5);
  });

  test('bad points and overlapping lanes do not spend a charge, and a preview never moves the real train', () => {
    const { e, m, p, guard, driver } = station();
    e.express = 5;
    for (const [x, y] of [[0, 0], [5, 4], [7, 8], [3, 20], [-1, 12], [6, 11.5], [3.5, 12]] as const) {
      act(e, m, 'switch-track', { point: { x, y } });
      expect([m.turn.actions, e.express, e.switched]).toEqual([3, 5, false]);
    }
    p.pos.y = 11;
    expect(e.trackAt(10).caught).toEqual([p, guard]);
    expect(e.trackAt(10).caught).not.toContain(driver);
    expect(e.trackAt(10).cells).toHaveLength(e.grid.w * LANE);
    expect(e.express).toBe(5);
  });

  test('an actual redirected train arrives on schedule after a save and rewind', () => {
    const t = new Timeline(plan(9));
    for (let i = 0; i < 500 && !('winner' in t.step); i++) {
      if ('event' in t.step) { t.proceed(); continue; }
      const { ask } = t.step;
      if (ask.kind === 'turn' && t.e.express !== null && t.e.inLane(t.e.get(ask.id))) break;
      t.answer(ask.kind === 'turn' ? { action: 'end' } : false);
    }
    const old = t.e.express, mark = t.mark, n = t.answers.length;
    const command = { action: 'switch-track', target: { point: { x: 4, y: 11 } } };
    t.answer(command);
    while ('event' in t.step) t.proceed();
    expect(t.e.express).toBe(10);
    expect(t.mark).toBe(mark);
    const copy = Timeline.resume(structuredClone(t.save()));
    expect(copy.e.switched).toBe(true);
    t.replay(() => {}, n, true);
    expect(t.e.express).toBe(old);
    expect(t.e.switched).toBe(false);
    t.answer(command);
    for (const line of [t, copy]) {
      const rows = [];
      for (let i = 0; i < 300 && !('winner' in line.step); i++) {
        if ('ask' in line.step) line.answer(line.step.ask.kind === 'turn' ? { action: 'end' } : false);
        else {
          if (line.step.event.t === 'express') { rows.push(line.step.event.row); break; }
          line.proceed();
        }
      }
      expect(rows).toEqual([10]);
    }
    expect(t.mark).toBe(copy.mark);
  });
});

test('the fight report separates express damage from the driver and rebuilds it once on resume', () => {
  const { t, seen } = untilTrain(9, waits);
  const lost = seen.reduce((n, ev) => n + (ev.t === 'hurt' && ev.cause === 'express' ? ev.dealt : 0), 0);
  expect(lost).toBeGreaterThan(0);
  expect(t.report.losses.get('The express')).toBe(lost);
  expect(t.report.lost).toBe(t.heroes.reduce((n, c) => n + c.maxHp - c.hp, 0));
  const replay = Timeline.resume(t.save());
  expect(replay.report).toEqual(t.report);
  replay.replay(undefined, 0);
  expect(replay.report.lost).toBe(0);
  expect(replay.report.losses.size).toBe(0);
});
