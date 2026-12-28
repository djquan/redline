import { expect, test } from 'vitest';
import { key, reachable } from '../../src/rules/grid';
import { RETURN_LIGHTS } from '../../src/world/ferry';
import { SCENES, buildGrid, spawnPoints } from '../../src/world/scenes';

test('the three return lamps have working freestanding posts with space to reach them on foot', () => {
  const deck = SCENES.saucer!;
  expect(deck?.sideTrip).toBe(true);
  const grid = buildGrid(deck);
  const paths = reachable({ grid, from: spawnPoints(deck, 'party')[0]!, space: 1, budget: 2000, occupancy: () => 'free' });
  expect(RETURN_LIGHTS.map(l => l.id)).toEqual(['star', 'gull', 'bell']);
  for (const [index, { at }] of RETURN_LIGHTS.entries()) {
    expect(deck.props).toContainEqual(expect.objectContaining({ prop: 'return-lamp', variant: index, ...at }));
    expect(grid.open(at)).toBe(false);
    expect(paths.has(key({ x: at.x, y: at.y - 1 })) || paths.has(key({ x: at.x, y: at.y + 1 }))).toBe(true);
  }
});
