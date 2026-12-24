import { expect, test } from 'vitest';
import { board, clear, departures, entry, give, lineup, rider, stops } from '../../src/game/run';
import { fresh, importSave } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { FINDS } from '../../src/rules/boons';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, foe, hero } from './harness';

function union() {
  const run = board(PREMADES.slice(0, 4), 90);
  run.cleared = 2;
  run.aboard = null;
  return run;
}

test('only Union adds a departure, without changing either ordinary ticket or the random finds', () => {
  const run = union();
  for (run.cleared = 0; run.cleared < 6; run.cleared++) {
    const ordinary = stops(run), all = departures(run);
    expect(all.slice(0, 2)).toEqual(ordinary);
    expect(ordinary.map(x => x.scene)).not.toContain('glass');
    expect(all.length - ordinary.length).toBe(Number(run.cleared === 2));
    run.at = 2;
    const read = () => importSave(JSON.stringify({ ...fresh(), run }));
    if (run.cleared === 2) expect(read().run?.at).toBe(2);
    else expect(read).toThrow();
  }
  expect(FINDS).not.toContain('half-ticket');
});

test('every rider meets a different double with their own weapons, no finds and no Hero Points', () => {
  const run = union();
  run.riders[0]!.boons.push('vest');
  const { foes } = lineup(departures(run)[2]!);
  const others = spawnGroup(foes);
  expect(others).toHaveLength(4);
  for (const [i, x] of others.entries()) {
    const c = rider(run.riders[i]!);
    expect(x).toMatchObject({ side: 'foe', echoOf: c.id, heroPoints: 0, attacks: c.attacks, name: 'The other ' + c.name });
    expect(x.id).not.toBe(c.id);
    expect(x.hp).toBeLessThan(c.maxHp);
    expect(x.look.cloth).not.toBe(c.look.cloth);
  }
});

test('only a standing double within reach answers to your name', () => {
  const run = union(), a = rider(run.riders[0]!);
  const [x, y] = spawnGroup(lineup(departures(run)[2]!).foes);
  const e = arena([[a, 1, 1], [x!, 3, 1], [y!, 1, 2]]);
  const speak = (id: string) => act(e, a, 'speak-name', { creatures: [id] });
  speak(y!.id);
  speak(x!.id);
  x!.pos.x = 2;
  x!.hp = 0;
  speak(x!.id);
  expect(e.winner).toBeUndefined();
  expect(a.turn.actions).toBe(3);
  x!.hp = 1;
  speak(x!.id);
  expect([a.turn.actions, e.winner, e.reunited]).toEqual([1, 'party', a.id]);
});

test('the saved greeting brings both sides home and leaves half a ticket without a signature', () => {
  const run = union();
  run.at = 2;
  run.signatures = [1];
  const { foes } = lineup(departures(run)[2]!);
  const t = new Timeline({ scene: 'glass', time: 'night', seed: 2, challenge: 'easy',
    party: [{ ...run.riders[0]!, at: { x: 6, y: 6 } }], foes: [{ ...foes[0]!, at: { x: 7, y: 6 } }] });
  for (let n = 0; !('winner' in t.step); n++) {
    if (n > 150) throw new Error('No answer');
    if ('event' in t.step) t.proceed();
    else t.answer(t.step.ask.kind === 'turn' ? { action: 'speak-name', target: { creatures: ['foe-0'] } } : true);
  }
  const saved = Timeline.resume(structuredClone(t.save()));
  while ('event' in saved.step) saved.proceed();
  expect(saved.e.reunited).toBe(run.riders[0]!.build.id);
  expect(saved.e.get('foe-0').dead).toBe(false);
  clear(run, run.riders.map(rider), saved.e.reunited);
  expect(run).toMatchObject({ found: 'half-ticket', signatures: [1], been: ['glass'], cleared: 3 });
  give(run, 0);
  expect(rider(run.riders[0]!).feats.has('change-places')).toBe(true);
  expect(entry(run, '2026-12-24').other).toBe(run.riders[0]!.build.name);
});

test('Change Places needs a visible, single-square enemy, spends one action once, and warns of danger', () => {
  const a = hero('maren'), b = hero('pip'), x = foe('wolf'), giant = foe('skeletal-giant', 1);
  const e = arena([[a, 1, 1], [b, 1, 2], [x, 1, 6], [giant, 3, 1]]);
  const use = (id: string) => act(e, a, 'change-places', { creatures: [id] });
  const action = () => actionsFor(e, a).find(z => z.id === 'change-places');
  expect(action()).toBeUndefined();
  a.feats.add('change-places');
  for (const c of [b, x, giant]) use(c.id);
  x.pos.y = 5;
  const wall = e.grid.at({ x: 1, y: 3 })!;
  wall.sight = true;
  use(x.id);
  expect(a.turn.actions).toBe(3);
  wall.sight = false;
  e.express = 5;
  e.spills.push({ kind: 'oil', cells: new Set(['1,1']), until: 3, dc: 10 });
  expect(action()?.effect?.(x)).toMatch(/train/i);
  expect(action()?.effect?.(x)).toMatch(/fire/i);
  use(x.id);
  expect(x.hp).toBeLessThan(x.maxHp);
  use(x.id);
  expect([a.turn.actions, a.pos.y, x.pos.y]).toEqual([2, 5, 1]);
});
