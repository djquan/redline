import { expect, test } from 'vitest';
import { SeededRng } from '../../src/rules/core';
import { SPECIALTIES } from '../../src/rules/data/training';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import { cityPapers } from '../../src/story/network-notes';
import { postage } from '../../src/story/postage';
import { newTale, World } from '../../src/story/world';
import { read } from './reader';

for (const [cls, specialty] of Object.entries(SPECIALTIES)) {
  test(cls + ' can free the envelope only after learning ' + specialty.name, () => {
    const rng = new SeededRng(83);
    const w = new World(newTale(randomBuild('you', () => rng.next(), { cls })));
    w.tale.level = 6;
    w.tale.silver = 1;
    expect(postage(w).map(c => c.id)).toEqual(['post-tear', 'post-wait']);
    expect(w.offers(w.you).map(t => t.id)).toContain(specialty.id);
    w.grow({ you: specialty.id });
    const choices = postage(w);
    expect(choices.map(c => c.id)).toEqual(['post-' + specialty.id, 'post-tear', 'post-wait']);
    expect(choices[0]!.why).toContain(specialty.name);
    w.earn(1);
    expect(postage(w).some(c => c.id === 'post-pay')).toBe(true);
  });
}

test('campers can help at the scales. The same skill only appears once', () => {
  const w = new World(newTale({ ...PREMADES.find(b => b.cls === 'fighter')!, id: 'you' }));
  w.join('maren'); w.join('pip'); w.muster([]);
  w.tale.level = 6;
  w.grow({ you: 'pile-driver', maren: 'pile-driver', pip: 'stolen-second' });
  expect(postage(w).filter(c => c.id === 'post-pile-driver')).toHaveLength(1);
  expect(postage(w).find(c => c.id === 'post-stolen-second')?.why).toContain('Pip');
});

for (const method of ['tear', 'pay']) test('Mila’s own letter gets home by ' + method + ' after interruptions', async () => {
  const travel = (quit: number) => read(83, {
    fullCampaign: true, through: 'first-station', quit,
    visit: ids => ['stuck-post', 'ask-mila', 'tell-mum'].find(id => ids.includes(id)),
    lean: options => options.find(c => c.id === 'post-' + method)?.id,
  });
  const trip = await travel(0);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['post-' + method, 'letter-mila', 'letter-mum']));
  expect(trip.lines.filter(s => s.includes('laugh into a jar'))).toHaveLength(1);
  expect(cityPapers(trip.tale).find(p => p.name === 'A letter for Mum')?.text).toContain('jar');
  const again = await travel(0.12);
  expect(again.problems).toEqual([]);
  expect(again.tale).toEqual(trip.tale);
});

test('going straight to the fence still lets Mila deliver the letter at First Station', async () => {
  const trip = await read(83, {
    fullCampaign: true, through: 'first-station', quit: 0.15,
    visit: ids => ['stuck-post', 'gap', 'tell-mum'].find(id => ids.includes(id)),
    lean: options => options.find(c => c.id === 'post-tear')?.id,
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['post-tear', 'letter-mila', 'letter-mum']));
  expect(trip.lines).toContain('You take the envelope out of your pack. Mila recognizes her handwriting. She puts it straight into her mother’s hand.');
  expect(trip.lines.some(s => s.includes('post one every Thursday'))).toBe(false);
});
