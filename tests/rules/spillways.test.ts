import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { TRANSFERS, type Line } from '../../src/story/plover';
import { read } from './reader';

const benefits: Record<Line, string> = { blue: 'pumps-running', green: 'root-bridge', orange: 'turbine', silver: 'glass-key' };

function divert(first: Line, second: Line, actions: string[], quit = 0) {
  const inspect = ['inspect-' + first, 'inspect-' + second, 'read-bench', 'listen-car', 'ask-hydrant', 'route-sign'];
  const priority = ['pipe-' + first, 'pipe-' + second, ...actions];
  return read(83, { fullCampaign: true, through: 'spillway-2', quit,
    visit: ids => inspect.find(id => ids.includes(id)),
    lean: (cs, w) => w.has('esther-called') ? priority.find(id => cs.some(c => c.id === id)) : undefined });
}

for (const first of TRANSFERS) for (const second of TRANSFERS) {
  if (first.id === second.id) continue;
  test(first.line + ' then ' + second.line + ' can drain the stairwell peacefully after a reload', async () => {
    const { tale, problems, fights } = await divert(first.id, second.id, ['choir', 'sing', 'root-route', 'punch-out', 'ward-hands', 'clock-deal', 'glass-ask'], 0.13);
    expect(problems).toEqual([]);
    expect(tale.level).toBe(10);
    expect(tale.ending).toBeTruthy();
    expect(tale.flags).toContain('drained');
    expect(fights.filter(f => f.chapter.startsWith('spillway-'))).toEqual([]);
    const note = cityPapers(tale).find(i => i.name.startsWith('Esther Lane'));
    expect(note?.name).toContain('2 of 2');
    for (const route of TRANSFERS) {
      const open = route === first || route === second;
      expect(tale.flags.includes('spillway-' + route.id)).toBe(open);
      expect(tale.flags.includes(benefits[route.id])).toBe(open);
      expect(note?.text.includes(route.line + ' ·')).toBe(open);
      const outcome = { blue: 'fin-choir', green: 'root-route', orange: 'ward-hands', silver: 'glass-ask' }[route.id];
      expect(tale.flags.includes(outcome)).toBe(open);
    }
  });
}

test('missing the cue leads to a rescue by signal, the grate can be broken by force', async () => {
  const { tale, problems, fights } = await divert('orange', 'blue', ['firebox', 'choir', 'inhale']);
  expect(problems).toEqual([]);
  expect(fights.filter(f => f.chapter.startsWith('spillway-')).map(f => [f.foes[0]?.id, f.goal?.kind])).toEqual([
    ['night-shift', 'leader'], ['bell-ray', 'signal'],
  ]);
  expect(tale.flags).toEqual(expect.arrayContaining(['grate-down', 'ray-signals', 'drained']));
});

test('the broken water main and the cost of the hour survive the trip back to First Station', async () => {
  const { tale, problems } = await divert('green', 'silver', ['express-pear', 'dry-park', 'day-off'], 0.21);
  expect(problems).toEqual([]);
  expect(tale.flags).toEqual(expect.arrayContaining(['pear-traffic', 'dry-park', 'day-off', 'drained']));
  expect(tale.flags).not.toContain('tree-ball');
});
