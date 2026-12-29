import { expect, test } from 'vitest';
import { trainCrew } from '../../src/story/driving';
import { World } from '../../src/story/world';
import { read } from './reader';

for (const [pupil, line] of [['student', 'lifts your hand'], ['mother', 'two white lines'], ['print', 'Yes, Amos'], ['her-choice', 'ink’s going to take']]) {
  test('Birdie teaches ' + pupil + ' and honors a stop from the back', async () => {
    const trip = await read(281, { fullCampaign: true, through: 'driving', quit: 0.12,
      visit: ids => ['machine', 'river-phone'].find(id => ids.includes(id)),
      lean: (cs, w) => {
        if (w.has('found-clause')) return [pupil, 'operators', 'brake-hold', 'wire'].find(id => cs.some(c => id === c.id));
        if (w.has('behind-chain')) return ['tell-birdie', 'help-stop'].find(id => cs.some(c => id === c.id));
        return cs.find(c => c.id === 'pay-paper')?.id;
      } });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining(['birdie-spoke', 'sutter-with', 'pupil-' + pupil, 'tail-wire', 'right-of-stop', 'school-departed', 'last-driver']));
    const w = new World(trip.tale);
    const lesson = trainCrew(w, true), relief = trainCrew(w, false);
    expect(lesson.map(car => car.adult)).toEqual(relief.map(car => car.adult));
    expect(lesson[0]!.adult.name).toBe(pupil === 'mother' ? 'Sylvie Bell' : pupil === 'print' ? 'Amos Sutter'
      : pupil === 'her-choice' ? 'Arthur Whitlock' : w.you.name);
    if (pupil === 'student') expect(lesson[0]!.adult.look).toEqual(w.you.look);
    expect(lesson[1]!.adult.name).toBe('May Flowers');
    expect(lesson.slice(0, 2).map(car => car.child?.name)).toEqual(['Birdie Bell', 'Nico Park']);
    expect(new Set(lesson.flatMap(car => [car.adult.look, car.child!.look])).size).toBe(12);
    expect(relief.every(car => !car.child)).toBe(true);
    expect(trip.lines.join(' ')).toContain(line);
    expect(trip.tale.flags.includes('sutter-invited')).toBe(pupil === 'print');
  });
}
