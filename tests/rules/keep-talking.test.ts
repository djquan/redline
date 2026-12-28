import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

function carry(route: string, quit = 0) {
  const priority = ['pipe-blue', 'pipe-silver', 'cross-blue', 'chain-mid', 'em-ask', route, 'listen-eels'];
  return read(31, { fullCampaign: true, through: 'keep-talking', quit,
    visit: ids => ['inspect-blue', 'inspect-silver', 'switches', 'esther'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('esther-called') ? priority.find(id => cs.some(c => c.id === id)) : undefined });
}

test.each(['ring-twist', 'ring-crank', 'ring-sing', 'ring-em', 'run-cable'])('%s gets Esther out, including across a reload', async route => {
  const safe = !['ring-em', 'run-cable'].includes(route);
  const a = await carry(route), b = await carry(route, 0.19);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(b.tale).toEqual(a.tale);
  expect(a.tale.flags).toEqual(expect.arrayContaining(['connected-em', 'em-ask', 'esther-out', safe ? 'led-eels' : 'ran-cable']));
  if (route !== 'run-cable') expect(a.tale.flags).toContain(route);
  expect(cityPapers(a.tale).find(item => item.name.includes('Em · Farragut North'))?.text).toContain('Esther made it out');
  const fights = a.fights.filter(f => f.scene === 'lock');
  expect(fights).toHaveLength(safe ? 0 : 1);
  if (!safe) expect(fights[0]?.goal).toEqual({ kind: 'relay', sites: [{ x: 5, y: 4 }, { x: 16, y: 3 }] });
});
