import { expect, test } from 'vitest';
import { fresh, importSave } from '../../src/game/saved';
import { cityPapers } from '../../src/story/network-notes';
import { validPack } from '../../src/story/pack';
import type { Line } from '../../src/story/plover';
import { read } from './reader';

function trip(line: Line, way: string, quit = 0) {
  const other = line === 'silver' ? 'blue' : 'silver';
  const stops = ['inspect-' + line, 'inspect-' + other, 'route-sign', 'open-signal', 'switches', 'esther'];
  const priority = ['pipe-' + line, 'pipe-' + other, 'cross-' + line, way, 'listen', 'seats', 'thanks-hand', 'ada-name'];
  return read(31, { fullCampaign: true, through: 'signal-box', quit,
    visit: ids => stops.find(id => ids.includes(id)),
    lean: (cs, w) => w.has('esther-called') ? priority.find(id => cs.some(c => c.id === id)) : undefined });
}

test.each([
  ['blue', 'chain-mid', 'chain-left'], ['green', 'over-bar', 'through-wheel'],
  ['orange', 'bleed', 'stoke'], ['silver', 'weld', 'both'],
] as const)('the %s crossing has two outcomes, one chest and the same caller', async (line, clean, rescued) => {
  const a = await trip(line, clean), b = await trip(line, rescued, 0.19);
  expect((await trip(line, clean, 0.22)).tale).toEqual(a.tale);
  expect(a.tale.flags).toContain('free-hand');
  expect(b.tale.flags).toContain('hand-help');
  for (const { tale, problems, lines } of [a, b]) {
    expect(problems).toEqual([]);
    expect(tale.flags).toEqual(expect.arrayContaining(['cross-' + line, 'wet-wire', 'signal-chest', 'met-esther', 'answer-listen', 'em-called']));
    expect(tale.flags.includes('spent-key')).toBe(line === 'silver');
    expect(tale.flags.includes('free-hand')).not.toBe(tale.flags.includes('hand-help'));
    expect(lines.some(l => l.includes('EMERGENCY TELEPHONE'))).toBe(true);
    expect(cityPapers(tale).some(item => item.name.includes('Em · Farragut North'))).toBe(true);
    const save = fresh();
    save.tale = tale;
    save.trail.tale = structuredClone(tale);
    const restored = importSave(JSON.stringify(save)).tale!;
    expect(validPack(restored)).toBe(true);
    const finds = restored.pack?.filter(f => f.source === 'Signal chest');
    expect(finds).toHaveLength(1);
    expect(finds![0]).toMatchObject({ stamp: expect.anything(), scene: 'lock' });
  }
});

test('the twenty seconds fetching tools count toward Joe’s minute on every route', async () => {
  for (const [tool, outcome] of [
    ['weld', 'exactly on the minute'], ['bolts', 'Ten seconds to spare'], ['both', 'fifteen seconds'],
  ] as const) {
    const { tale, lines } = await trip('silver', tool);
    expect(lines.some(line => line.includes(outcome))).toBe(true);
    expect(tale.flags.includes('hand-help')).toBe(tool === 'both');
    expect(cityPapers(tale).find(n => n.name === 'Joe’s winding key')?.text).toContain('spent the last minute');
  }
});
