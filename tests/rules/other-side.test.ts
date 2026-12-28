import { expect, test } from 'vitest';
import { fresh, importSave } from '../../src/game/saved';
import { ENDINGS } from '../../src/story/finale';
import { markEnding } from '../../src/story/letters';
import { openingCall, OTHER_SIDE, sleeve } from '../../src/story/other-side';
import { resumeChapter } from '../../src/story/story';
import { newTale, World } from '../../src/story/world';
import { read } from './reader';

test('every ending leaves a distinct call on the far side of the original save', () => {
  const calls = new Set<string>();
  for (const outcome of Object.keys(ENDINGS)) {
    const s = fresh(), w = new World(newTale(s.party[0]!));
    expect(resumeChapter(s)).toBeUndefined();
    while (w.tale.level < 4) w.grow({});
    s.trail.tale = structuredClone(w.tale);
    w.end(outcome);
    s.tale = w.tale;
    markEnding(s, w.tale);
    const old = importSave(JSON.stringify(s));
    expect(resumeChapter(old)).toBe(OTHER_SIDE);
    expect(old.tale).toEqual(w.tale);
    calls.add(openingCall(w));
    w.flag('network-complete');
    expect(resumeChapter(s)).toBeUndefined();
  }
  expect(calls.size).toBe(9);
});

test('the crossing survives closing the game during dialogue', async () => {
  for (const seed of [2, 5, 14, 44, 83]) {
    const trip = await read(seed, { fullCampaign: true });
    const resumed = await read(seed, { fullCampaign: true, quit: 0.17 });
    expect(trip.problems).toEqual([]);
    expect(resumed.problems).toEqual([]);
    expect(resumed.tale).toEqual(trip.tale);
    expect(trip.tale.flags).toContain('ada-ticket');
  }
});

test('the last note remembers whose hand caught the passenger three weeks ago', () => {
  const w = new World(newTale(fresh().party[0]!));
  w.end('terminus');
  w.join('fizzwick');
  expect(sleeve(w)).toBeUndefined();
  w.regard('fizzwick', 10);
  expect(sleeve(w)).toBe('fizzwick');
  w.flag('last-note-alone');
  expect(sleeve(w)).toBeUndefined();
  expect(openingCall(w)).toContain('wherever here is');
  w.unflag('last-note-alone');
  w.flag('last-note-fizzwick');
  w.regard('fizzwick', -10);
  expect(sleeve(w)).toBe('fizzwick');
});
