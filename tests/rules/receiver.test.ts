import { expect, test } from 'vitest';
import { cityPapers } from '../../src/story/network-notes';
import { read } from './reader';

function route(choices: string[], calls: string[], quit = 0) {
  const visit = [...calls, 'talk-em'];
  return read(83, { fullCampaign: true, through: 'receiver', quit,
    visit: ids => visit.find(id => ids.includes(id)),
    lean: (cs, w) => w.has('saw-em') ? choices.find(id => cs.some(c => c.id === id)) : undefined });
}

test.each(['lost-wood', 'lost-town', 'lost-train'])('a second line through two stories · %s', async lost => {
  const trip = await route(['twin-line', 'listen-one', 'say-truth', 'twin-rule', lost], ['call-blue'], 0.15);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toEqual(expect.arrayContaining(['quiet-line', 'heard-blue', 'say-truth', 'proved-two', 'em-out', lost]));
  expect(trip.fights.filter(f => f.chapter === 'receiver')).toHaveLength(0);
});

test.each([
  { picks: ['em-cut', 'cut-first'], calls: ['call-red'], fight: true },
  { picks: ['em-ring', 'ask-message', 'say-sorry', 'call-back', 'wait-own'], calls: [], fight: true },
  { picks: ['em-ring', 'listen-one', 'say-truth', 'cut-reel'], calls: ['call-blue'], fight: true },
  { picks: ['em-ring', 'listen-one', 'say-sorry', 'call-back', 'answer-own'], calls: [], fight: false },
])('pressing $picks survives interruption and Em walks free', async ({ picks, calls, fight }) => {
  const a = await route(picks, calls), b = await route(picks, calls, 0.15);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(a.tale).toEqual(b.tale);
  expect(a.tale.flags).toEqual(expect.arrayContaining(['em-out', fight ? 'cut-tape' : 'em-dialled']));
  expect(a.tale.flags.includes('quiet-line')).toBe(!fight);
  expect(cityPapers(a.tale).some(item => item.text.includes('a way out of the glass'))).toBe(true);
  const boss = a.fights.find(f => f.chapter === 'receiver');
  if (!fight) expect(boss).toBeUndefined();
  else {
    expect(boss?.goal).toEqual({ kind: 'leader', id: 'foe-0' });
    expect(boss?.foes[0]?.id).toBe('receiver');
    expect(boss?.foes[0]?.feats?.includes('slow-reel')).toBe(calls.includes('call-red'));
  }
});

test.each([
  ['pa-doors', 'look back before the doors close'],
  ['pa-seat', 'Things roll.'],
])('Em takes the microphone after a defeat · %s', async (announcement, words) => {
  const run = (quit: number) => read(83, {
    fullCampaign: true, through: 'evening-hour', quit,
    visit: ids => ids.includes('talk-em') ? 'talk-em' : undefined,
    lean: (cs, w) => w.has('saw-em') ? ['em-cut', 'cut-first', announcement].find(id => cs.some(c => c.id === id)) : undefined,
    play: (_, __, ___, defeat) => defeat === 'microphone' ? { falls: 1, yielded: true, fallen: [], living: 0 } : undefined,
  });
  const a = await run(0), b = await run(0.16);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(a.tale).toEqual(b.tale);
  expect(a.tale.flags).toEqual(expect.arrayContaining([announcement, 'em-out']));
  expect(a.tale.flags).not.toContain('cut-tape');
  expect(a.tale.flags).not.toContain('quiet-line');
  expect(a.lines.filter(line => line.includes(words))).toHaveLength(2);
});

test.each([
  ['pa-doors', 'car-kitchen', 'holding the door with his nose', 'wash the bowls'],
  ['pa-seat', 'car-repairs', 'under my seat', 'finds the screws'],
  ['lost-wood', 'car-dance', 'red woolly hat', 'two left feet'],
  ['lost-train', 'car-kitchen', '', ''],
])('the first caller brings someone home · %s', async (source, car, found, work) => {
  const bargain = source.startsWith('pa-');
  const choices = bargain ? ['em-cut', 'cut-first', source, car] : ['twin-line', 'listen-one', 'say-truth', 'twin-rule', source, car];
  const trip = (quit: number) => read(83, {
    fullCampaign: true, through: 'home-service', quit,
    visit: ids => ['call-blue', 'talk-em'].find(id => ids.includes(id)),
    lean: (cs, w) => w.has('saw-em') ? choices.find(id => cs.some(c => c.id === id)) : undefined,
    play: (_, __, ___, defeat) => defeat === 'microphone' ? { falls: 1, yielded: true, fallen: [], living: 0 } : undefined,
  });
  const a = await trip(0), b = await trip(0.18);
  expect(a.problems).toEqual([]);
  expect(b.problems).toEqual([]);
  expect(a.tale).toEqual(b.tale);
  expect(a.tale.flags).toEqual(expect.arrayContaining([source, car]));
  expect(a.tale.flags.includes('yellow-dog')).toBe(!!found);
  const note = cityPapers(a.tale).find(item => item.name === 'The yellow dog');
  if (!found) return expect(note).toBeUndefined();
  expect(a.lines.join(' ')).toContain(found);
  expect(a.lines.join(' ')).toContain(work);
  expect(note?.text).toContain(work);
});
