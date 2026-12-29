import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { type Line, TRANSFERS } from '../../src/story/plover';
import { read } from './reader';

function extension(first: Line, second: Line, calls: string[], quit = 0) {
  const visit = ['inspect-' + first, 'inspect-' + second, 'esther', ...calls, 'talk-em'];
  const actions = ['pipe-' + first, 'pipe-' + second, 'cross-' + first, 'em-free', 'listen-eels', 'ring-sing', 'call-niles', 'line-company', 'twin-line', 'em-ring'];
  return read(83, { fullCampaign: true, through: 'long-distance', quit,
    visit: ids => visit.find(id => ids.includes(id)),
    lean: (cs, w) => w.has('esther-called') ? actions.find(id => cs.some(c => c.id === id)) : undefined });
}

for (const first of TRANSFERS) for (const second of TRANSFERS) {
  if (first.id === second.id) continue;
  test('cross on ' + first.line + ' and use ' + second.line + ' to ride the cable back', async () => {
    const calls = ['call-red', 'call-blue'];
    const trip = await extension(first.id, second.id, calls);
    const reverse = await extension(first.id, second.id, calls.reverse(), 0.13);
    for (const { tale, problems } of [trip, reverse]) {
      expect(problems).toEqual([]);
      expect(tale.flags.filter(f => f.startsWith('ride-'))).toEqual(['ride-' + second.id]);
      expect(tale.flags).toEqual(expect.arrayContaining(['cross-' + first.id, 'saw-em', 'heard-blue', 'heard-red', 'twin-line', 'called-zero']));
      expect(tale.flags.includes('spent-key')).toBe(first.id === 'silver' || second.id === 'silver');
      const key = cityPapers(tale).find(n => n.name === 'Joe’s winding key');
      if (first.id === 'silver') expect(key?.text).toContain('gate');
      else if (second.id === 'silver') expect(key?.text).toContain('twenty miles');
      else expect(key).toBeUndefined();
      if (key) expect(key.text).not.toContain('One minute left');
      expect(cityPapers(tale).find(n => n.name.startsWith('Em ·'))?.text).toContain('zero');
    }
  });
}

test('the calls are optional and only the attendant teaches the rule for twins', async () => {
  const a = await extension('green', 'orange', []), b = await extension('green', 'orange', [], 0.19);
  expect(a.tale).toEqual(b.tale);
  expect(a.tale.flags).toContain('em-ring');
  expect(a.tale.flags).not.toContain('heard-blue');
  expect(a.tale.flags).not.toContain('heard-red');
  expect(a.tale.flags).not.toContain('twin-line');
});
