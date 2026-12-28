import { expect, test } from 'vitest';
import { randomBuild } from '../../src/rules/premades';
import { schoolParcel } from '../../src/story/night-class';
import { radioNotes } from '../../src/story/radio';
import { newTale, World } from '../../src/story/world';
import { validPack, storyItems } from '../../src/story/pack';
import { kind, read } from './reader';

function nightClass(course: string, quit = 0, carry = true) {
  return read(2, {
    ...(carry && { letter: { id: 'dean', to: 'Rowan' } }), quit, luck: 1,
    visit: ids => ['fare-chest', 'ellis', 'vell', 'receiver', 'dispatch', 'mic', 'orchard'].find(x => ids.includes(x)),
    lean: (cs, w) => ['night-class', course, course === 'teach-sums' ? 'sketch-tutor' : 'sketch-pupil', 'ask', 'stop', 'yes', 'private', 'investigate', 'turn-plate', 'vell']
      .find(id => cs.some(c => c.id === id)) ?? kind(cs, w),
  });
}

for (const course of ['teach-sums', 'teach-maps']) {
  test(`a letter in Vell’s own hand can turn the crypt into a classroom · ${course}`, async () => {
    const got = await nightClass(course, 0.18);
    expect(got.problems).toEqual([]);
    expect(got.fights.some(f => f.scene === 'crypt')).toBe(false);
    expect(got.tale.flags).toEqual(expect.arrayContaining(['seats', 'vell-spared', 'vell-relief', course]));
    const parcel = got.tale.pack?.find(f => f.source === 'Crypt chest');
    expect(parcel?.stamp).toBe(course === 'teach-sums' ? 'porter' : 'sprint');
    expect(validPack(got.tale)).toBe(true);
    expect(got.tale.flags).toContain(course === 'teach-sums' ? 'sketch-tutor' : 'sketch-pupil');
    expect(got.lines.join(' ')).toContain(course === 'teach-sums' ? 'the woman in the pointed hat' : 'a fellow with no lips');
    expect(got.lines.join(' ')).toContain('I’ve got your walking guide');
    expect(got.tale.level).toBe(4);
    expect(got.tale.slain).not.toContain('vell');
    expect(got.lines.join(' ')).toContain('Low Fell');
    expect(got.lines.join(' ')).toContain('Rowan');
    expect(storyItems(got.tale).some(i => i.name === 'Night school register')).toBe(true);
    expect(got.tale).toEqual((await nightClass(course)).tale);
    if (course === 'teach-maps') {
      expect(got.tale.flags).toContain('knows-map');
      expect(got.lines.join(' ')).toContain('red seam Ellis drew');
    } else expect(got.tale.deeds.join(' ')).toContain('50 silver');
  });
}

test('without the visiting professor’s letter the collector still demands a fare', async () => {
  const normal = await nightClass('teach-sums', 0, false);
  expect(normal.fights.some(f => f.scene === 'crypt')).toBe(true);
  expect(normal.tale.flags).not.toContain('teach-sums');
});

test('the letter points to Vell until his decision and the parcel changes with the party’s gear', () => {
  const w = new World(newTale(randomBuild('you', () => 0.25, { cls: 'fighter' }), { id: 'dean', to: 'Rowan' }));
  expect(radioNotes(w).join(' ')).toContain('ask the Conductor');
  expect(schoolParcel(w)).toBeUndefined();
  w.flag('vell-spared');
  w.flag('teach-maps');
  expect(radioNotes(w).join(' ')).not.toContain('ask the Conductor');
  expect(schoolParcel(w)?.id).toBe('badge');
  w.tale.pack = [{ id: 'badge', source: 'Battle' }];
  w.tale.finds.you = ['token'];
  expect(schoolParcel(w)).toEqual({ id: 'vest', stamp: 'sprint', source: 'Crypt chest' });
  const entry = () => storyItems(w.tale).find(i => i.name === 'Night school register')?.text;
  expect(entry()).toContain('second night');
  w.tale.level = 3;
  expect(entry()).not.toContain('second night');
  w.flag('sketch-pupil');
  expect(entry()).toContain('smiling portrait');
});
