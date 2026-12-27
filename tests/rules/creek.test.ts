import { expect, test } from 'vitest';
import { read } from './reader';

test.each(['share-food', 'protect-food', 'go', 'leave'])('the trail at Two Rivers through interruptions · %s', async route => {
  const stop = ['share-food', 'protect-food'].includes(route) ? 'tracks' : route;
  const want = ['creek', stop, route, 'home', 'come', 'share', 'back', 'keys', 'badge', 'talk', 'skip'];
  const { tale, fights, lines, problems } = await read(74, {
    quit: 0.28, visit: ids => ids.find(id => id === 'grukka'),
    lean: cs => want.find(id => cs.some(c => c.id === id)),
  });
  expect(problems).toEqual([]);
  const fed = route === 'share-food', fight = !fed && route !== 'leave';
  expect(tale.flags).toContain(route === 'leave' ? 'vreka-left' : 'vreka-home');
  expect(tale.flags.includes('fed-pack')).toBe(fed);
  expect(fights.filter(f => f.scene === 'creek').map(f => f.goal)).toEqual(fight ? [{ kind: 'hold', rounds: 4, guard: 'foe-0' }] : []);
  expect(lines.some(l => l.includes('winter ham'))).toBe(stop === 'tracks');
  expect(lines.some(l => l.includes('those onions are my favourite'))).toBe(fed);
  expect(tale.deeds.filter(l => l.includes('little onions'))).toHaveLength(fed ? 1 : 0);
  expect(tale.deeds.filter(l => l.includes('wolves the old man’s ham'))).toHaveLength(fed ? 1 : 0);
});
