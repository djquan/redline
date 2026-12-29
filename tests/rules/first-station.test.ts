import { expect, test } from 'vitest';
import { fresh } from '../../src/game/saved';
import { ENDINGS } from '../../src/story/finale';
import { greeting } from '../../src/story/first-station';
import { newTale, World } from '../../src/story/world';
import { read } from './reader';

test('Esther knows which train she announced, including the name said at an exchange', () => {
  const w = new World(newTale(fresh().party[0]!));
  const answers = new Set<string>();
  w.flag('exchanged-pip');
  for (const id of Object.keys(ENDINGS)) {
    w.end(id);
    answers.add(greeting(w));
    if (id === 'exchange') expect(greeting(w)).toContain('Pip');
    if (id === 'forward') expect(greeting(w)).toContain('can’t tell you who you are');
    if (id === 'nonstop') expect(greeting(w)).toContain('Everyone got home');
    if (id === 'terminus') expect(greeting(w)).toContain('haven’t got a train');
    if (id === 'dark') expect(greeting(w)).toContain('Forty-one thousand');
  }
  expect(answers.size).toBe(9);
});

for (const intro of ['quay', 'first-tooth', 'two-notes', 'own-intro']) {
  test('the Bells get home after ' + intro + ' with all three families visited', async () => {
    const trip = await read(83, { fullCampaign: true, through: 'first-station', quit: 0.12,
      visit: ids => ['coals', 'tell-mum', 'pick-up', 'pick-nico'].find(i => ids.includes(i)),
      lean: cs => [intro, 'private', 'boats', 'call-locate'].find(id => cs.some(c => c.id === id)),
    });
    expect(trip.problems).toEqual([]);
    expect(trip.tale.flags).toEqual(expect.arrayContaining([intro, 'told-mum', 'staying-late', 'spare-room', 'bells-home', 'call-locate', 'esther-called']));
    expect(trip.lines.some(s => s.includes('our bus'))).toBe(trip.tale.flags.includes('city-flats'));
  });
}

for (const book of [true, false]) {
  test('Birdie draws Dad exactly once before the reunion ' + (book ? 'in class' : 'on the stairs'), async () => {
    const trip = await read(83, { fullCampaign: true, through: 'first-station', quit: 0.12,
      visit: ids => ['coals', ...(book ? ['drawing'] : []), 'tell-mum', 'pick-up', 'pick-nico'].find(i => ids.includes(i)),
      lean: cs => ['quay', 'private', 'boats', 'call-locate'].find(id => cs.some(c => c.id === id)),
    });
    expect(trip.problems).toEqual([]);
    const lines = trip.lines;
    expect(trip.tale.flags.includes('school-margins')).toBe(book);
    expect(lines.filter(l => l.includes('a quay, a crane'))).toHaveLength(1);
    const picture = lines.findIndex(l => l.includes('a quay, a crane'));
    expect(lines[picture]).toContain(book ? 'lines up her wrist' : 'stairs');
    expect(lines.findIndex(l => l.includes('Just like the picture'))).toBeGreaterThan(picture);
    expect(lines).toContain('That’s my hat.');
  });
}
