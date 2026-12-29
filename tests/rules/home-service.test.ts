import { fileCard, validReturnCard } from '../../src/story/return-post';
import { expect, test } from 'vitest';
import { LAST_STOPS, lastWord } from '../../src/story/last-word';
import type { End } from '../../src/story/letters';
import { cityPapers } from '../../src/story/network-notes';
import { sleeve } from '../../src/story/other-side';
import { World } from '../../src/story/world';
import { cruel, flirty, kind, read, type Lean } from './reader';

interface Journey {
  seed: number;
  luck: number;
  lean?: Lean;
  visit?: (ids: string[]) => string | undefined;
}

const trips: Record<End, Journey> = {
  nonstop: { seed: 1, luck: 0.6 },
  open: { seed: 1, luck: 0.9, lean: kind },
  relieved: { seed: 1, luck: 0.8, lean: flirty },
  exchange: { seed: 1, luck: 0.8, lean: (cs, w) => cruel(cs, w) ?? cs.find(c => c.id === 'love')?.id ?? flirty(cs, w) },
  dark: { seed: 118, luck: 0.8, lean: flirty },
  seated: { seed: 131, luck: 0.8, lean: flirty },
  terminus: { seed: 157, luck: 0.8, lean: flirty },
  forward: { seed: 1, luck: 0.7, lean: (cs, w) => ['investigate', 'return', 'two-rings', 'yard', 'show-receipt', 'forward', 'post'].find(id => cs.some(c => c.id === id)) ?? kind(cs, w) },
  dean: { seed: 2, luck: 1, visit: ids => ids.find(id => id === 'vell'),
    lean: (cs, w) => ['vell', 'stop', 'ask', 'yes'].find(id => cs.some(c => c.id === id)) ?? kind(cs, w) },
};

for (const end of Object.keys(trips) as End[]) {
  const { seed, luck, lean, visit } = trips[end];
  const { ways } = LAST_STOPS[end];
  for (const [i, word] of ways.entries()) test(end + ' · ' + word.title + ' from the tavern to level ten', async () => {
    const car = end === 'forward' ? 'dance' : i ? 'repairs' : 'kitchen';
    function travel(quit: number) {
      return read(seed, { fullCampaign: true, luck, quit, ...(visit ? { visit } : {}),
        lean: (cs, w) => {
          if (!w.tale.ending) return lean?.(cs, w);
          const choices = ['car-' + car, i ? 'stay-minute' : 'send-sign', i ? 'coat-mark' : 'coat-aboard', i ? 'her-choice' : 'student'];
          return w.has('relief-shift') ? word.id : choices.find(id => cs.some(c => c.id === id));
        } });
    }
    const a = await travel(0), b = await travel(0.2);
    expect(a.problems).toEqual([]);
    expect(b.problems).toEqual([]);
    expect(b.tale).toEqual(a.tale);
    const t = a.tale;
    expect(t.level).toBe(10);
    expect(t.ending).toBe(end);
    expect(lastWord(t)).toEqual(word);
    const card = fileCard({ returns: [] }, t)!;
    expect(validReturnCard(card)).toBe(true);
    expect(card.word).toBe(word.id);
    expect(card.car).toBe(car);
    expect(t.flags).toContain('car-' + car);
    expect(a.lines.join(' ')).toContain(car === 'kitchen' ? 'ladle' : car === 'repairs' ? 'clockmaker' : 'sawdust');
    expect(a.lines).toContain(word.answer);
    expect(t.flags).toEqual(expect.arrayContaining(['nine-today', 'em-home', 'first-arrival', 'relief-shift']));
    expect(t.flags.includes('drove-one')).toBe(!i);
    if (end === 'terminus') expect(sleeve(new World(t))).toBe('maren');
    const state = end === 'dean' || end === 'nonstop' ? 'sela-home'
      : end === 'exchange' || end === 'forward' || (end === 'relieved' && new World(t).full) ? 'sela-found'
      : end === 'dark' || end === 'terminus' ? 'sela-waiting' : 'sela-reached';
    expect(t.flags).toContain(state);
    if (state !== 'sela-home') expect(cityPapers(t).filter(p => p.name.includes('Sela')).map(p => p.name)).toEqual(['Sela of Low Fell']);
  });
}

for (const keep of [true, false]) test('the flask has one lid after you ' + (keep ? 'keep it' : 'post it back'), async () => {
  const { seed, luck, lean } = trips.seated;
  const trip = await read(seed, {
    fullCampaign: true, luck, quit: 0.18,
    visit: ids => ids.find(id => id === 'past'),
    lean: (cs, w) => !w.tale.ending ? lean?.(cs, w) :
      cs.find(c => c.id === (keep ? 'claim' : 'return-claim'))?.id,
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.ending).toBe('seated');
  expect(trip.tale.flags).toContain('opened-case');
  expect(trip.tale.flags.includes('kept-trace')).toBe(keep);
  const words = trip.lines.join(' ');
  expect(words.includes('spout fits the flask')).toBe(keep);
  expect(words.includes('He passes you the lid')).toBe(!keep);
});

test('a last word belongs only to the journey it finishes', () => {
  expect(lastWord({ ending: null, flags: [] })).toBeUndefined();
  expect(lastWord({ ending: 'open', flags: ['last-word-weather'] })).toBeUndefined();
  const ids = Object.values(LAST_STOPS).flatMap(route => route.ways.map(way => way.id));
  expect(new Set(ids).size).toBe(18);
});

test('nobody can pull you back after the last note, even if Fizzwick becomes a friend at school', async () => {
  const t = await read(2, { fullCampaign: true, bring: 'fizzwick', quit: 0.13, lean: cs =>
    ['song', 'carry-fizzwick'].find(id => cs.some(c => c.id === id)) });
  expect(t.problems).toEqual([]);
  expect(t.tale.ending).toBe('terminus');
  expect(sleeve(new World(t.tale))).toBeUndefined();
  expect(t.lines.some(line => line.includes('Nobody in the station can see you'))).toBe(true);
});
