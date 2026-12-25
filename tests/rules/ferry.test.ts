import { expect, test } from 'vitest';
import { PREMADES } from '../../src/rules/premades';
import { World, newTale } from '../../src/story/world';
import { storyItems } from '../../src/story/pack';
import { BOAT_BENCH, FERRY_LIGHTS } from '../../src/world/ferry';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { kind, read } from './reader';

test('the ferry clue stays on the timetable until the three lights stamp it', () => {
  const w = new World(newTale({ ...PREMADES[0]!, id: 'you' }));
  const tickets = () => storyItems(w.tale).filter(i => i.icon === 'boat');
  expect(tickets()).toEqual([]);
  w.flag('paper-boat');
  expect(tickets()[0]?.text).toMatch(/bell.*gull.*star/);
  expect(tickets()[0]?.text).not.toContain('free');
  w.flag('ferry-pass');
  expect(tickets()).toHaveLength(1);
  expect(tickets()[0]?.text).toContain('cross free');
  w.flag('ferry-crossed');
  expect(tickets()[0]?.text).toContain('EVERYONE');
});

test('the timetable sits on an actual bench and every lamp borders the water', () => {
  expect(SCENES.metro!.props).toContainEqual(expect.objectContaining({ prop: 'granite-bench', ...BOAT_BENCH }));
  const mall = SCENES.mall!, grid = buildGrid(mall);
  for (const { at } of FERRY_LIGHTS) {
    expect(mall.map[at.y - 1]![at.x]).toBe('~');
    expect(grid.open(at)).toBe(true);
  }
});

test('a wrong lamp and repeated interruptions still lead to one free passage and a letter boat', async () => {
  const r = await read(7, {
    quit: 0.17,
    visit: ids => ['boat', 'star', 'gull', 'bell', 'denise'].find(id => ids.includes(id)),
    lean: (choices, w) => choices.find(c => c.id === 'ferry')?.id ?? kind(choices, w),
  });
  expect(r.problems).toEqual([]);
  expect(r.tale.flags).toContain('ferry-crossed');
  expect(r.tale.flags).not.toContain('keys');
  expect(r.fights.some(f => f.chapter === 'mall')).toBe(false);
  expect(r.lines.some(line => line.includes('postage paid'))).toBe(true);
});
