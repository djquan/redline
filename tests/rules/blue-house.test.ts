import { kind, read } from './reader';
import { expect, test } from 'vitest';
import { houseAddress, houseArtists, houseDrawing } from '../../src/story/blue-house';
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
    expect(r.lines.find(s => s.startsWith('I heard about M Street'))).toContain('blue chalk');
  } else {
    expect(r.tale.flags).not.toContain('house-open');
    const address = houseAddress(r.tale);
    expect(address).toBeTruthy();
    expect(r.lines.some(line => line.includes(address!) && line.includes('Mind your fingers'))).toBe(true);
    expect(storyItems(r.tale).find(i => i.icon === 'chalk')?.text).toContain('light');
  }
});

test('each pair offers two addresses of their own and the chosen one stays in the pack', () => {
  const seen = new Set<string>();
  for (const [i, one] of MATES.entries()) for (const two of MATES.slice(i + 1)) {
    const w = waiting(one, two), art = houseArtists(w)!;
    w.flag(art.signature);
    w.flag('house-light');
    for (const [j, { name, line }] of art.addresses.entries()) {
      expect(line).toContain(name);
      expect(name.length).toBeLessThanOrEqual(16);
      expect(seen.has(name)).toBe(false);
      seen.add(name);
      const told = structuredClone(w.tale);
      told.flags.push(j === 0 ? 'house-left' : 'house-right');
      const card = storyItems(told).find(item => item.icon === 'chalk');
      expect(card?.name).toBe(name);
      expect(card?.text).toContain(namesOf(art.pair));
    }
  }
  expect(seen.size).toBe(30);
});

test.each([
  ['bed-wolf', 'Forest Glen', 'howl'],
  ['bed-trees', 'Shady Grove', 'leaves'],
] as const)('reading the timetable at the first bed leaves a story about %s after the last train', async (choice, stop, echo) => {
  const r = await read(7, {
    quit: 0.2,
    visit: ids => ['house', 'first-bed', 'ruth', 'denise'].find(id => ids.includes(id)),
    lean: (cs, w) => cs.find(c => ['house-path', 'draw-road', choice].includes(c.id))?.id ?? kind(cs, w),
  });
  expect(r.problems).toEqual([]);
  expect(r.tale.flags).toContain('house-open');
  expect(r.tale.flags).toContain(choice);
  expect(r.lines.filter(line => line.includes('Ruth’s') && line.includes(stop))).toHaveLength(1);
  expect(r.tale.deeds.filter(line => line.includes(stop) && line.includes('Aldis'))).toHaveLength(1);
  expect(storyItems(r.tale).find(i => i.icon === 'chalk')?.text).toContain(stop);
  expect(r.lines.some(line => line.includes('Miriam') && line.includes(echo))).toBe(true);
});
