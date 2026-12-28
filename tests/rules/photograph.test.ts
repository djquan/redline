import { expect, test } from 'vitest';
import { buildOf, newTale, World } from '../../src/story/world';
import { storyItems } from '../../src/story/pack';
import { inPhoto, photoBack, takePhoto } from '../../src/story/photograph';

test('the print keeps the same faces through a death, a new companion and a save', () => {
  const w = new World(newTale({ ...buildOf('grukka'), id: 'you', name: 'Fern' }));
  for (const m of ['maren', 'pip', 'brannoch', 'ilyrene'] as const) w.join(m);
  expect(storyItems(w.tale).some(x => x.icon === 'photo')).toBe(false);
  takePhoto(w);
  const original = w.party().map(b => b.look);
  w.bond('pip').standing = 'dead';
  w.bond('ilyrene').standing = 'along';
  const saved = structuredClone(w.tale);
  expect(inPhoto(saved).map(b => b.look)).toEqual(original);
  const photo = storyItems(saved).find(x => x.icon === 'photo');
  expect(photo?.text).toContain('Fern');
  expect(photo?.text).toContain('Pip');
  expect(photo?.text).not.toContain('Ilyrene');
});

test('an unaccompanied traveller still gets their own portrait', () => {
  const w = new World(newTale({ ...buildOf('pip'), id: 'you', name: 'Sloe' }));
  takePhoto(w);
  expect(inPhoto(w.tale)).toEqual([w.you]);
  expect(storyItems(w.tale).find(x => x.icon === 'photo')?.text).toContain('Sloe');
});

test('when nobody is lost, the people in the picture stay in order, even after a later parting', () => {
  const w = new World(newTale({ ...buildOf('brannoch'), name: 'Connie', id: 'you' }));
  w.join('maren'); w.join('pip');
  takePhoto(w);
  w.flag('withdrew-pip');
  w.flag('photo-names');
  expect(photoBack(w.tale)).toEqual({ names: ['Connie', 'Maren Holt', 'Pip Underlark'] });
  w.flag('photo-signed-pip');
  w.part('pip', 'gone');
  const after = photoBack(structuredClone(w.tale));
  expect(after?.ink).toEqual({ from: 'Pip Underlark', message: 'Still here.' });
  expect(after?.names).toEqual(['Connie', 'Maren Holt', 'Pip Underlark']);
  expect(storyItems(w.tale).find(x => x.icon === 'photo')?.text).toContain('June kept the other print');
});
