import { expect, test } from 'vitest';
import { CLASSES } from '../../src/rules/data/options';
import { cityPapers } from '../../src/story/network-notes';
import { read, type Lean } from './reader';

const follow = (...plan: string[]): Lean => cs => plan.find(id => cs.some(c => c.id === id));

test.each(Object.keys(CLASSES))('%s can tell either first job and find the other end of the thread', async cls => {
  const notes = new Set<string>();
  for (const [memory, gift, proof] of [['job-a', 'penny-kept', 'buttonhole'], ['job-b', 'penny-sent', 'chocolate']] as const) {
    const plan = { fullCampaign: true, through: 'clock-room', cls, lean: follow('first-penny', memory, gift) };
    const trip = await read(138, plan);
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining([memory, gift, 'penny-found']));
    const note = cityPapers(trip.tale).find(p => p.name === 'First wages')!;
    expect(note.text).toContain(proof);
    expect(trip.lines.some(line => line.includes(proof))).toBe(true);
    expect(trip.lines.some(line => line.includes(gift === 'penny-kept' ? 'two buttonholes' : 'your tea'))).toBe(true);
    notes.add(note.text.split('”')[0]!);
    const resumed = await read(138, { ...plan, quit: 0.13 });
    expect(resumed.problems).toEqual([]);
    expect(resumed.tale).toEqual(trip.tale);
  }
  expect(notes.size).toBe(2);
});

test('tickets still lead directly to a line without claiming the copper', async () => {
  const trip = await read(143, { fullCampaign: true, through: 'clock-room', lean: follow('green', 'orange') });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).not.toContain('penny-found');
  expect(cityPapers(trip.tale).some(p => p.name === 'First wages')).toBe(false);
});
