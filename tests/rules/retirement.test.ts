import { expect, test } from 'vitest';
import { board, clear, entry, lineup, rider, stops } from '../../src/game/run';
import { fresh, importSave } from '../../src/game/saved';
import { Timeline } from '../../src/game/timeline';
import { actionsFor } from '../../src/rules/actions';
import { Encounter } from '../../src/rules/encounter';
import { PREMADES } from '../../src/rules/premades';
import { act, arena, foe, hero } from './harness';

test('the card takes two hard tickets and two easy ones to finish, independent of who boards', () => {
  const patterns = new Set<string>();
  for (let seed = 1; seed <= 32; seed++) {
    const run = board(PREMADES.slice(0, 4), seed);
    const sides: number[] = [];
    expect(stops(run).some(s => s.signer)).toBe(false);
    for (let i = 0; i < 5; i++) {
      const ways = stops(run);
      const signed = ways.findIndex(s => s.signer);
      if (i) {
        expect(ways.filter(s => s.signer)).toHaveLength(1);
        expect(stops({ ...run, riders: run.riders.slice(0, 1) }).findIndex(s => s.signer)).toBe(signed);
        sides.push(signed);
      }
      run.at = i ? signed : 0;
      clear(run, run.riders.map(rider));
      expect(run.signatures).toHaveLength(i);
    }
    patterns.add(sides.join(''));
    expect(sides.reduce((a, b) => a + b, 0)).toBe(2);
    expect(stops(run)[0]?.cardReady).toBe(true);
    expect(lineup(stops(run)[0]!, true).foes[0]?.feats).toEqual(expect.arrayContaining(['conducts', 'nonstop', 'retirement']));
  }
  expect(patterns.size).toBeGreaterThan(3);
});

test('three names open a peaceful ending, two do not, and legacy tickets are unchanged', () => {
  const run = board(PREMADES.slice(0, 3), 109);
  run.cleared = 5;
  run.signatures = [1, 3, 4];
  expect(stops(run)[0]?.cardReady).toBe(true);
  run.signatures.pop();
  expect(stops(run)[0]?.cardReady).toBeFalsy();
  delete run.signatures;
  run.cleared = 2;
  expect(stops(run).some(s => s.signer)).toBe(false);
});

test('a duplicate, future or invalid signature cannot unlock the card on import', () => {
  const s = fresh();
  const run = s.run = board(s.party, 7);
  run.cleared = 3;
  run.signatures = [1, 2];
  expect(importSave(JSON.stringify(s)).run?.signatures).toEqual([1, 2]);
  for (const signatures of [[1, 1], [0], [2, 1], [3], ['2'], [1.5], 'yes']) {
    expect(() => importSave(JSON.stringify({ ...s, run: { ...run, signatures } }))).toThrow();
  }
});

test('the driver must have called a train, be in reach, and have time to read the card', () => {
  const a = hero('maren'), boss = foe('wight'), setup = arena([[a, 2, 3], [boss, 5, 3]]);
  const e = new Encounter(setup.grid, [a, boss], setup.rng, setup.lighting, { goal: { kind: 'leader', id: boss.id } });
  boss.feats.add('conducts');
  const card = () => actionsFor(e, a).find(x => x.id === 'give-card');
  const give = () => act(e, a, 'give-card', { creatures: [boss.id] });
  expect(card()).toBeUndefined();
  boss.feats.add('retirement');
  expect(card()?.blocked).toMatch(/train/i);
  e.express = 3;
  give();
  expect(e.winner).toBeUndefined();
  a.pos.x = 4;
  a.turn.actions = 1;
  give();
  expect(e.winner).toBeUndefined();
  a.turn.actions = 2;
  give();
  expect([e.winner, e.retired, e.express, a.turn.actions]).toEqual(['party', true, null, 0]);
  expect(boss.hp).toBe(boss.maxHp);
});

test('handing it over wins on replay without pretending that the driver was killed', () => {
  const run = board([PREMADES[0]!], 9);
  run.cleared = 5;
  run.signatures = [1, 2, 4];
  const { goal, foes } = lineup(stops(run)[0]!);
  const t = new Timeline({ scene: 'metro', time: 'night', seed: 7, challenge: 'easy', goal,
    party: [{ build: run.riders[0]!.build, at: { x: 3, y: 6 } }],
    foes: [{ ...foes[0]!, at: { x: 4, y: 6 } }] });
  for (let n = 0; !('winner' in t.step); n++) {
    if (n > 500) throw new Error('The card was never accepted');
    if ('event' in t.step) { t.proceed(); continue; }
    t.answer(t.step.ask.kind !== 'turn' ? true : t.e.express === null ? { action: 'end' } : { action: 'give-card', target: { creatures: ['foe-0'] } });
  }
  expect(t.step).toEqual({ winner: 'party' });
  expect(t.e.get('foe-0').dead).toBe(false);
  const loaded = Timeline.resume(structuredClone(t.save()));
  while ('event' in loaded.step) loaded.proceed();
  expect(loaded.e.retired).toBe(true);
  expect(entry({ ...run, cleared: 6 }, '2026-12-24', loaded.e.retired).retired).toBe(true);
});
