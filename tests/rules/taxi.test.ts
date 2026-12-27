import { expect, test } from 'vitest';
import { storyItems } from '../../src/story/pack';
import { kind, read } from './reader';

test('a quiet change of watch takes the token from the boot to its owner, who sends change', async () => {
  const route = (give: boolean, quit = 0) => read(11, {
    quit,
    visit: ids => ['tern', 'road', 'vane', 'chest', 'stone', 'down', 'taxi'].find(id => ids.includes(id)),
    lean: (cs, w) => {
      if (cs.some(c => c.id === 'meter')) return give && !w.has('returned-token') && cs.some(c => c.id === 'lost') ? 'lost' : 'no';
      return ['knock', 'relieve', 'token', 'return', 'fight', 'go'].find(id => cs.some(c => c.id === id)) ?? kind(cs, w);
    },
  });
  const sent = await route(true);
  expect(sent.problems).toEqual([]);
  expect(sent.tale.flags).toEqual(expect.arrayContaining(['watch-relieved', 'returned-token', 'taxi-return-0']));
  expect(sent.lines.filter(s => s.includes('I CHECKED'))).toHaveLength(1);
  expect(storyItems(sent.tale).filter(item => item.name === 'Chocolate coin')).toHaveLength(1);
  const resumed = await route(true, 0.32);
  expect(resumed.tale).toEqual(sent.tale);
  expect(resumed.lines).toEqual(sent.lines);
  const kept = await route(false, 0.24);
  expect(kept.tale.pack?.some(item => item.id === 'token')).toBe(true);
  expect(kept.lines.some(s => s.includes('I CHECKED'))).toBe(false);
  expect(storyItems(kept.tale).some(item => item.name === 'Chocolate coin')).toBe(false);
});
