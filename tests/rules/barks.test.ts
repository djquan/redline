import { expect, test } from 'vitest';
import { Barks, type Cue } from '../../src/game/barks';
import { MONSTERS } from '../../src/rules/data/monsters';
import { CLASSES } from '../../src/rules/data/options';

const CUES: Cue[] = ['crit', 'drop', 'low', 'friend', 'up'];

test('every class has something to say about everything, short enough to read over a head', () => {
  for (const cls of Object.keys(CLASSES)) for (const cue of CUES) {
    const b = new Barks(), lines = Array.from({ length: 5 }, (_, i) => b.hero(cls, cue, i + 1)).filter((x) => x !== null);
    expect(lines.length, `${cls} ${cue}`).toBeGreaterThan(1);
    expect(new Set(lines).size).toBe(lines.length);
    for (const x of lines) expect(x.length, x).toBeLessThan(56);
  }
});
test('one remark a round, unless somebody has gone down', () => {
  const b = new Barks();
  expect(b.hero('fighter', 'crit', 1)).not.toBeNull();
  expect(b.hero('rogue', 'drop', 1)).toBeNull();
  expect(b.hero('rogue', 'friend', 1)).not.toBeNull();
  expect(b.hero('rogue', 'drop', 2)).not.toBeNull();
});
test('some foes gloat and the mindless ones don’t', () => {
  const talkers = Object.keys(MONSTERS).filter((id) => new Barks().foe(id, 1));
  expect(talkers).toContain('goblin-warrior');
  for (const id of ['giant-rat', 'wolf', 'sewer-ooze', 'skeleton-guard']) expect(talkers).not.toContain(id);
});

test('combat remarks repeat for the same seed, including the choice to gloat', () => {
  function listen() {
    const lines = new Barks(33);
    return CUES.flatMap((cue, i) => [lines.hero('fighter', cue, i * 2 + 1), lines.gloat('wight', i * 2 + 2)]);
  }
  expect(listen()).toEqual(listen());
});

test('the guard can interrupt a boast and keeps the rescue from being talked over', () => {
  const b = new Barks();
  expect(b.foe('wight', 1)).toBeTruthy();
  expect(b.protect('maren', 'Pip Underlark', 1)).toBe('Behind me, Pip!');
  expect(b.hero('rogue', 'low', 1)).toBeNull();
  expect(b.protect('maren', 'Pip Underlark', 2)).toBeNull();
  expect(b.hero('rogue', 'low', 2)).toBeTruthy();
});
