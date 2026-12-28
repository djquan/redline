import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

async function call(first: string, number: string, request: string, quit = 0, second = true) {
  const plan = ['exchange', ...(second ? ['more-exchange'] : []), number, 'call-direct', request];
  return read(81, { fullCampaign: true, through: 'shift-1', quit,
    lean: (cs, w) => w.has('market-hearing') ? plan.find(id => cs.some(c => c.id === id)) : undefined,
    visit: ids => ids.includes('receiver') ? [first, 'book', 'cord'].find(id => ids.includes(id)) : undefined,
  });
}

test.each(['cord', 'book'])('follow both telephone clues, beginning with the %s, and keep May’s claim check across a reload', async first => {
  const trip = await call(first, '314', 'wait', 0.21);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['flowers-book', 'flowers-cord', 'flowers-claim', 'flowers-witness']));
  expect(trip.tale).toEqual((await call(first, '314', 'wait')).tale);
  expect(trip.lines.join(' ')).toContain('Five jars of soil');
  expect(trip.lines.join(' ')).not.toContain('six jars of soil');
  expect(cityPapers(trip.tale).find(p => p.name === 'May’s claim check')?.text).toContain('umbrella');
});

test.each(['341', '413'])('a wrong number at %s can still put May through to the hearing', async number => {
  const trip = await call('receiver', number, 'live', 0.15);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('live-witness');
  expect(trip.tale.flags).not.toContain('party-line');
  expect(trip.tale.flags).not.toContain('flowers-claim');
  expect(trip.lines.join(' ')).toContain(number === '341' ? 'fourth row' : 'Car Four');
});

test('a broadcast leaves a crowded line, still good enough to take a vote', async () => {
  const trip = await call('cord', 'all', 'break', 0, false);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['party-line', 'cut-cars']));
  expect(trip.tale.flags).not.toContain('flowers-claim');
  expect(trip.lines.join(' ')).toContain('My husband');
});
