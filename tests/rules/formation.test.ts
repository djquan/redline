import { expect, test } from 'vitest';
import { SeededRng } from '../../src/rules/core';
import { type Formation, automatic, positions } from '../../src/game/formation';
import { board, rider } from '../../src/game/run';
import { fresh, importSave } from '../../src/game/saved';
import { key } from '../../src/rules/grid';
import { PREMADES } from '../../src/rules/premades';
import { SCENES, seat, spawnPoints } from '../../src/world/scenes';

const heroes = board(PREMADES.slice(0, 4), 66).riders.map(rider);
const order = heroes.map(c => c.id).reverse();

test('the default line still puts maximum health and AC first, and never reorders the saved party', () => {
  const first = automatic(heroes);
  expect(first[0]).toBe('maren');
  expect(heroes.map(c => c.id)).toEqual(['maren', 'pip', 'brannoch', 'ilyrene']);
});

test('the front rank leads on every map, tight ranks stay closer, and previews never share a square', () => {
  const separation = (spots: {x: number; y: number}[]) => spots.reduce((sum, a) =>
    sum + spots.reduce((n, b) => n + Math.hypot(a.x - b.x, a.y - b.y), 0), 0);
  for (const scene of Object.values(SCENES)) {
    const party = new Set(spawnPoints(scene, 'party').map(key)), foes = spawnPoints(scene, 'foes');
    const x = foes.reduce((s, p) => s + p.x, 0) / foes.length, y = foes.reduce((s, p) => s + p.y, 0) / foes.length;
    for (const size of [2, 3, 4]) {
      const make = (spacing: Formation['spacing']) => positions(scene, { order: order.slice(0, size), spacing });
      const close = make('close'), spread = make('spread');
      expect(separation(close), scene.id).toBeLessThan(separation(spread));
      for (const points of [close, spread]) {
        expect(points).toHaveLength(size);
        expect(new Set(points.map(key)).size).toBe(size);
        expect(points.every(p => party.has(key(p)))).toBe(true);
        const gaps = points.map(p => Math.hypot(x - p.x, y - p.y));
        expect(gaps).toEqual([...gaps].sort((a,b) => a-b));
      }
    }
  }
});

test('a saved marching order must include each rider exactly once', () => {
  const read = (formation: unknown) => importSave(JSON.stringify({ ...fresh(), run: { ...board(PREMADES.slice(0, 4), 2), formation } }));
  const plan = { order, spacing: 'close' };
  expect(read(plan).run?.formation).toEqual(plan);
  for (const invalid of [{ ...plan, spacing: 'wide' }, { ...plan, order: [...order, 'you'] }, { ...plan, order: order.slice(1) }, { ...plan, order: order.map(() => 'pip') }, { ...plan, order: ['you', ...order.slice(1)] }, true, null]) {
    expect(() => read(invalid)).toThrow();
  }
});

test('a manual opening changes only hero positions, leaving the other side and the first die alone', () => {
  for (const scene of Object.values(SCENES)) {
    const opening = (plan?: Formation) => {
      const rng = new SeededRng(553), roll = () => rng.next();
      const marks = plan && positions(scene, plan);
      const party = seat(scene, 'party', [1, 1, 1, 1], roll, [], marks);
      if (marks) expect(party).toEqual(marks);
      const other = seat(scene, 'foes', [2, 1, 1, 1], roll, party);
      return { other, die: roll() };
    };
    expect(opening({ order, spacing: 'close' })).toEqual(opening());
    expect(opening({ order, spacing: 'spread' })).toEqual(opening());
  }
});
