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
    const key = cityPapers(tale).find(i => i.name === 'Joe’s winding key');
    expect(key?.text.includes('One minute left') ?? false).toBe(first.id === 'silver' || second.id === 'silver');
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

for (const blue of ['flap', 'rota']) {
  test(blue + ' · only a rehearsal at the brass flap earns Sprat’s two knocks', async () => {
    const plan = ['blue', blue, 'pipe-blue', 'choir', 'sprat', 'sing', 'name-monday'];
    const { tale, lines, problems, fights } = await read(83, { fullCampaign: true, through: 'spillway-1', quit: 0.18,
      visit: ids => ['vent', 'inspect-blue'].find(id => ids.includes(id)),
      lean: (cs, w) => w.has('ada-ticket') ? plan.find(id => cs.some(c => c.id === id)) : undefined });
    expect(problems).toEqual([]);
    expect(fights.filter(f => f.chapter === 'spillway-1')).toHaveLength(0);
    expect(tale.flags).toEqual(expect.arrayContaining(['blue-breath', 'fin-choir', 'pumps-running', 'name-monday']));
    expect(tale.flags.includes('blue-rehearsal')).toBe(blue === 'flap');
    expect(tale.flags.includes('sprat-solo')).toBe(blue === 'flap');
    expect(lines.some(line => line.includes('stands on the sill'))).toBe(blue === 'flap');
    expect(cityPapers(tale).find(p => p.name === 'Two knocks')?.text).toBe(blue === 'flap'
      ? 'Sprat conducted the school choir. Every bell ray made it home.' : undefined);
  });
}

for (const yieldHour of [false, true]) test('Grandfather · ' + (yieldHour ? 'concede an hour' : 'win back stolen breaks'), async () => {
  const { tale, problems, fights } = await read(83, { fullCampaign: true, through: 'spillway-1', quit: 0.1,
    visit: ids => ids.find(id => id === 'inspect-silver'),
    lean: cs => cs.find(c => c.id === 'pipe-silver' || c.id === 'wind-back')?.id,
    play: (_, __, ___, defeat) => defeat === 'pay-hour' && yieldHour ? { falls: 1, fallen: [], living: 0, yielded: true } : undefined });
  expect(problems).toEqual([]);
  expect(fights.at(-1)?.foes[0]?.id).toBe('grandfather');
  expect(tale.flags.includes('day-off')).toBe(yieldHour);
  expect(tale.flags).toContain('glass-key');
  expect(cityPapers(tale).some(p => p.name === 'Bent oyster fork')).toBe(!yieldHour);
});
