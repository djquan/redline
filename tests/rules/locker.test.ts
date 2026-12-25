import { expect, test } from 'vitest';
import { board, entry, lineup, rider, stops } from '../../src/game/run';
import { lockerOptions, takeFromLocker } from '../../src/game/locker';
import { fresh, importSave, parse } from '../../src/game/saved';
import { BOONS, FINDS } from '../../src/rules/boons';
import { PREMADES } from '../../src/rules/premades';
import { activeSets } from '../../src/rules/sets';

function platform(seed: number, size = 4) {
  const run = board(PREMADES.slice(0, size), seed);
  run.cleared = 5;
  run.signatures = [1, 3];
  run.aboard = null;
  run.riders[0]!.boons.push('boots');
  return run;
}

test('two names open the crew locker for one fitting find without redrawing the fight', () => {
  const variety = new Set<string>();
  for (let seed = 1; seed <= 50; seed++) {
    const run = platform(seed, seed % 4 + 1);
    const offers = lockerOptions(run);
    expect(offers).toHaveLength(2);
    expect(offers[0]!.item).not.toBe(offers[1]!.item);
    expect(offers).toEqual(lockerOptions(structuredClone(run)));
    const before = lineup(stops(run)[0]!);
    const [first, second] = offers;
    for (const option of offers) {
      const { item, to } = option;
      expect(FINDS).toContain(item);
      expect(BOONS[item]!.fits(rider(run.riders[to]!))).toBe(true);
      expect(item).not.toBe('boots');
      variety.add(item);
    }
    expect(takeFromLocker(run, first!)).toBe(true);
    expect(activeSets(run.riders[0]!.boons).map(set => set.name)).toContain('Express Service');
    expect(takeFromLocker(run, second!)).toBe(false);
    expect(lineup(stops(run)[0]!)).toEqual(before);
    expect(entry(run, '2026-12-25').finds).toContain(first!.item);
    const saved = importSave(JSON.stringify({ ...fresh(), run }));
    expect(saved.run?.locker).toEqual(first);
    expect(lockerOptions(saved.run!)).toEqual([]);
  }
  expect(variety.size).toBeGreaterThan(8);
});

test('a fourth signature never costs the retirement ending and the locker cannot duplicate a returned item', () => {
  const run = platform(12);
  run.signatures = [1, 2, 3, 4];
  run.claim = { item: 'umbrella', answer: 'return' };
  run.riders[0]!.boons = ['thermos'];
  const [pick] = lockerOptions(run);
  expect(pick!.item).not.toBe('umbrella');
  expect(takeFromLocker(run, pick!)).toBe(true);
  expect(stops(run)[0]!.cardReady).toBe(true);
  expect(run.signatures).toHaveLength(4);
});

test('the locker is unavailable outside final preparations and rejects an invalid receipt', () => {
  const run = platform(1);
  const [first] = lockerOptions(run);
  for (const variant of [{ cleared: 4 }, { at: 0 }, { signatures: [1] }, { aboard: {} }, { found: 'whistle' }]) {
    const locked = { ...run, ...variant };
    expect(lockerOptions(locked)).toEqual([]);
    expect(takeFromLocker(locked, first!)).toBe(false);
  }
  expect(takeFromLocker(run, { item: 'radio', to: 4 })).toBe(false);
  expect(parse(JSON.stringify({ ...fresh(), run: { ...run, locker: first } })).run).toBeNull();
});
