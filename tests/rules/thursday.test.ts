import { expect, test } from 'vitest';
import { willing } from '../../src/story/doors';
import { PREMADES } from '../../src/rules/premades';
import { storyItems } from '../../src/story/pack';
import { lateEdition } from '../../src/story/thursday';
import { radioNotes } from '../../src/story/radio';
import { World, newTale } from '../../src/story/world';
import { read } from './reader';

const edition = (channel: 'private' | 'match', quit: number, deliver = true) => read(134, {
  letter: { id: 'seated', to: 'Robin' }, quit,
  visit: ids => ['receiver', 'dispatch', 'mic', ...(deliver ? ['weather-desk'] : []), 'board'].find(x => ids.includes(x)),
  lean: cs => [channel, 'answer', 'investigate', 'leave', 'stop', 'keys', 'hold'].find(x => cs.some(c => c.id === x)),
});

for (const channel of ['private', 'match'] as const) test('Thursday’s paper reaches Violet on the platform · ' + channel, async () => {
  const trip = await edition(channel, 0.15);
  expect(trip.problems).toEqual([]);
  expect(trip.tale.flags).toContain('violet-door');
  expect(trip.tale.flags).toContain('forecast-delivered');
  expect(trip.lines.filter(l => l.includes('Late edition'))).toHaveLength(1);
  expect(storyItems(trip.tale).some(i => i.text.includes('Len read the note'))).toBe(true);
  expect(trip.tale.flags).not.toContain('volunteers');
  expect(trip.tale).toEqual((await edition(channel, 0)).tale);
  expect(trip.lines.some(l => l.includes('Len Reed'))).toBe(true);
  const w = new World(trip.tale);
  expect(willing(w).filter(p => p.id === 'extra-violet')).toHaveLength(1);
  expect(willing(w).some(p => p.id === 'extra-lou')).toBe(channel === 'match');
  const skip = await edition(channel, 0, false);
  expect(skip.tale.flags).not.toContain('violet-door');
  expect(skip.lines.some(l => l.includes('Late edition'))).toBe(false);
  expect(willing(new World(skip.tale)).some(p => p.id === 'extra-violet')).toBe(false);
});

test('a paper waits for a living Violet only. Full trains and past departures have no invitation', () => {
  const w = new World(newTale(PREMADES[0]!, { id: 'seated', to: 'Robin' }));
  const waiting = () => radioNotes(w).some(n => n.includes('Thursday’s paper'));
  expect(waiting()).toBe(false);
  w.flag('radio-line');
  for (const closed of ['volunteers', 'platform-blood', 'weather-passed', 'violet-door']) {
    expect(waiting()).toBe(true);
    w.flag(closed);
    expect(waiting()).toBe(false);
    w.unflag(closed);
  }
  w.board(18);
  expect(waiting()).toBe(false);
  w.flag('volunteers'); w.flag('violet-door');
  expect(willing(w).some(p => p.id === 'extra-violet')).toBe(false);
});

test('the late edition credits the actual trip, even when the player becomes the next driver', () => {
  const w = new World(newTale(PREMADES[0]!, { id: 'seated', to: 'Robin' }));
  w.end('open');
  expect(lateEdition(w)).toBeUndefined();
  w.flag('forecast-delivered');
  for (const [end, headline] of [
    ['open', '900 STILL ABOARD'], ['forward', 'ALL 900 HOME'], ['dark', 'LIGHTS OUT'],
    ['terminus', 'TRACKS REMAIN'], ['dean', '41,000 ENROL'], ['seated', 'TEN MINUTES EACH'],
    ['relieved', 'SAME OLD CAP'],
  ] as const) {
    w.end(end);
    expect(lateEdition(w)?.[1]).toBe(headline);
  }
  w.flag('eleven-off');
  expect(lateEdition(w)).toEqual(['ELEVEN GET OFF', 'SISTERS SAFE']);
});
