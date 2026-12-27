import { kind, read } from './reader';
import { expect, test } from 'vitest';
import { houseArtists, houseDrawing } from '../../src/story/blue-house';
import { storyItems } from '../../src/story/pack';
import { buildOf, MATES, namesOf, newTale, World, type Mate } from '../../src/story/world';

function waiting(...camp: Mate[]) {
  const w = new World(newTale({ ...buildOf('maren'), id: 'you' }));
  for (const m of camp) w.join(m);
  w.muster([]);
  return w;
}

test('every two companions left at the Siding have their own exchange at the slate', () => {
  const exchanges = new Set<string>();
  for (const [index, a] of MATES.entries()) for (const b of MATES.slice(index + 1)) {
    const w = waiting(a, b), art = houseArtists(w)!;
    expect(art.pair.toSorted()).toEqual([a, b].sort());
    expect(houseArtists(waiting(b, a))).toEqual(art);
    for (const line of art.lines) exchanges.add(line);
    w.muster([a]);
    expect(houseArtists(w)).toBeUndefined();
    w.muster([]);
    w.part(b, 'dead');
    expect(houseArtists(w)).toBeUndefined();
  }
  expect(exchanges.size).toBe(30);
});

test('if three stayed back, give a different pair a turn after cooking or tying knots', () => {
  const w = waiting('maren', 'brannoch', 'grukka');
  w.flag('cooked-dumplings');
  w.flag('two-knots');
  w.tale.aid = { healer: 'grukka', patient: 'maren', method: 'healing', raised: false };
  expect(houseArtists(w)?.pair.toSorted()).toEqual(['brannoch', 'grukka']);
  w.regard('grukka', -5);
  expect(houseArtists(w)?.pair.toSorted()).toEqual(['brannoch', 'maren']);
});

test('the chalk stays signed by the original artists through party changes and a death', () => {
  const w = waiting('pip', 'ilyrene');
  expect(houseDrawing(w.tale)).toBeUndefined();
  const art = houseArtists(w)!;
  w.flag(art.signature); w.flag('house-path');
  w.part('pip', 'gone');
  w.part('ilyrene', 'dead');
  w.join('grukka'); w.join('maren'); w.muster([]);
  const t = structuredClone(w.tale);
  expect(houseDrawing(t)).toEqual(art);
  const item = () => storyItems(t).find(i => i.name === 'Blue chalk');
  expect(item()?.text).toContain(namesOf(art.pair));
  expect(item()?.text).toContain('M Street');
  t.flags.push('street-peace');
  expect(item()?.text).not.toContain('girl with the rake');
});

test.each(['house-light', 'house-path'])('a complete interrupted story remembers the slate decision %s', async choice => {
  const r = await read(7, {
    quit: 0.2,
    visit: ids => ['house', 'denise'].find(id => ids.includes(id)),
    lean: (choices, w) => choices.find(c => c.id === choice || c.id === 'draw-road')?.id ?? kind(choices, w),
  });
  expect(r.problems).toEqual([]);
  expect(r.tale.flags).toContain(choice);
  if (choice === 'house-path') {
    expect(r.tale.flags).toEqual(expect.arrayContaining(['house-open', 'street-peace']));
    expect(r.fights.some(f => f.chapter === 'street')).toBe(false);
  } else {
    expect(r.tale.flags).not.toContain('house-open');
    expect(storyItems(r.tale).find(i => i.icon === 'chalk')?.text).toContain('light');
  }
});
