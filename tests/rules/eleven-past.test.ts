import { expect, test } from 'vitest';
import { fresh, importSave } from '../../src/game/saved';
import { cityPapers } from '../../src/story/network-notes';
import { World } from '../../src/story/world';
import { read } from './reader';

for (const [pupil, line] of [['student', 'Car One is yours'], ['mother', 'I’ll take the next turn'], ['print', 'stamp back in his pocket'], ['her-choice', 'charge for a lesson']] as const) {
  test('level ten is playable after ' + pupil + ' takes over, even across interruptions', async () => {
    const dog = pupil === 'print';
    const trip = await read(281, { fullCampaign: true, through: 'eleven-past', quit: 0.2,
      visit: ids => ['machine', 'tray', 'river-phone', 'stall'].find(id => ids.includes(id)),
      lean: (cs, w) => {
        if (w.has('found-clause')) return [pupil, 'salt-class', 'out-pear'].find(id => cs.some(c => id === c.id));
        if (w.has('behind-chain')) return [dog ? 'pears' : 'proof', 'help-stop'].find(id => cs.some(c => id === c.id));
        return cs.find(c => c.id === 'spill')?.id;
      } });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining([dog ? 'parks-dog' : 'admission', 'sutter-with', 'pupil-' + pupil, 'class-off', 'out-pear', 'sutter-heard', 'salt-witness', 'eleven-past']));
    expect(trip.tale.flags.includes('shoe-home')).toBe(dog);
    expect(trip.lines.some(s => s.includes(line))).toBe(true);
    const save = fresh();
    save.tale = trip.tale;
    save.trail.tale = structuredClone(trip.tale);
    const copy = importSave(JSON.stringify(save)).tale!;
    expect(copy.ending).toBe(trip.tale.ending);
    expect(copy.level).toBe(10);
    const w = new World(copy);
    for (const b of w.party()) {
      expect(b.level).toBe(10);
      expect(b.learned).toHaveLength(9);
    }
    const notes = cityPapers(copy);
    expect(notes.find(i => i.name === 'Roll of Room Nine')?.text).toContain('Eleven minutes');
    expect(notes.find(i => i.name === 'Thirty volunteers')?.text).toContain('free to go');
  });
}
