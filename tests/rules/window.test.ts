import { read } from './reader';
import { actionsFor } from '../../src/rules/actions';
import { BOONS } from '../../src/rules/boons';
import { act, arena, foe, hero } from './harness';
import { expect, test } from 'vitest';
import { buildGrid, SCENES } from '../../src/world/scenes';
import { board, stops } from '../../src/game/run';
import { PREMADES } from '../../src/rules/premades';

test('the Night Window has a real counter, an open sales floor and a way around each end', () => {
  const s = SCENES.window!;
  expect(s).toBeDefined();
  const g = buildGrid(s);
  for (const x of [8, 9, 10, 11]) expect(g.open({ x, y: 5 })).toBe(false);
  for (const x of [7, 12]) expect(g.open({ x, y: 5 })).toBe(true);
  expect(g.open({ x: 9, y: 4 })).toBe(true);
});

test('adding the side trip leaves tickets on existing trains intact', () => {
  const run = board(PREMADES.slice(0, 4), 1);
  expect(stops(run)[0]!.scene).toBe('carriage');
  for (let seed = 1; seed <= 100; seed++) expect(stops({ ...run, seed }).some(s => s.scene === 'window')).toBe(false);
});

test('the minute can turn one action into two once per fight at the cost of a Hero Point', () => {
  const m = hero('maren'), e = arena([[m, 2, 2], [foe('orc-scrapper'), 3, 2]]);
  const watch = () => actionsFor(e, m).find(a => a.id === 'borrowed-minute');
  expect(watch()).toBeUndefined();
  expect(BOONS.minute).toBeDefined();
  BOONS.minute!.grant(m);
  m.heroPoints = 2;
  for (const n of [3, 2, 0]) {
    m.turn.actions = n;
    expect(watch()?.blocked).toMatch(/one action/i);
    act(e, m, 'borrowed-minute');
    expect([m.turn.actions, m.heroPoints]).toEqual([n, 2]);
  }
  m.turn.actions = 1;
  m.heroPoints = 0;
  expect(watch()?.blocked).toMatch(/Hero Point/);
  act(e, m, 'borrowed-minute');
  expect(m.turn.actions).toBe(1);
  m.heroPoints = 2;
  expect(watch()?.blocked).toBeNull();
  act(e, m, 'borrowed-minute');
  expect([m.turn.actions, m.heroPoints]).toEqual([2, 1]);
  m.turn.actions = 1;
  act(e, m, 'borrowed-minute');
  expect(watch()?.blocked).toMatch(/Used/);
  expect([m.turn.actions, m.heroPoints]).toEqual([1, 1]);
});

test.each(['return', 'jimmy', 'break', 'pocket', 'pass'])('the night clerk remembers the %s route through interruptions', async way => {
  const want = [way === 'pass' ? 'pass-window' : 'investigate', way, 'two-rings', 'break', 'neighbors'];
  const { tale, problems, fights, lines } = await read(74, {
    luck: 0, quit: 0.25, lean: cs => want.find(id => cs.some(c => c.id === id)),
  });
  expect(problems).toEqual([]);
  expect(lines.some(l => l.includes('LOST PROPERTY'))).toBe(true);
  expect(fights.some(f => f.chapter === 'window')).toBe(['jimmy', 'break'].includes(way));
  const returned = !['pass', 'pocket'].includes(way);
  expect(tale.flags.includes('minute-returned')).toBe(returned);
  expect(tale.flags.includes('minute-kept')).toBe(way === 'pocket');
  expect((tale.finds[tale.you.id] ?? []).filter(id => id === 'minute')).toHaveLength(way === 'pocket' ? 1 : 0);
  expect(lines.some(l => l.includes('my phone tree'))).toBe(returned);
  if (returned) expect(tale.flags).toContain('street-peace');
});
