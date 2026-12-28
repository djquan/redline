import { expect, test } from 'vitest';
import { barleyWaiting } from '../../src/story/barley';
import { randomBuild } from '../../src/rules/premades';
import { radioNotes } from '../../src/story/radio';
import { newTale, World } from '../../src/story/world';
import { storyItems } from '../../src/story/pack';
import { kind, read } from './reader';

function harvest(crop: string, quit = 0, seed = 2) {
  return read(seed, {
    letter: { id: 'terminus', to: 'Rowan' }, quit, luck: 0.87,
    visit: ids => ['barley', 'receiver', 'dispatch', 'mic', 'rest'].find(id => ids.includes(id)),
    lean: (cs, w) => [crop, 'song', 'private', 'ask', 'stop', 'yes', 'sleep', 'come', 'talk']
      .find(id => cs.some(c => c.id === id)) ?? kind(cs, w),
  });
}

for (const crop of ['sow-siding', 'sow-train']) {
  test(`An pays for the gloves in seed on the last night · ${crop}`, async () => {
    const got = await harvest(crop, 0.18);
    expect(got.problems).toEqual([]);
    expect(got.tale.flags).toContain('radio-line');
    expect(got.tale.flags).toContain(crop);
    expect(got.lines.join(' ')).toContain('chair goes back');
    expect(got.lines.join(' ')).toContain(crop === 'sow-siding' ? 'first harvest' : 'next stop');
    expect(storyItems(got.tale).some(i => i.name === 'An’s seed packet')).toBe(true);
    expect(got.tale).toEqual((await harvest(crop)).tale);
  });
}

test('a last-night message recovers a missed invitation without bringing a lost companion back', async () => {
  const saved = await harvest('sow-train', 0.2, 18);
  expect(saved.problems).toEqual([]);
  expect(saved.tale.flags).toEqual(expect.arrayContaining(['song', 'seed-delivered']));
  expect(saved.tale.ending).toBe('terminus');
  expect(saved.lines.join(' ')).toContain('Do you like barley?');
  const gone = await harvest('sow-train', 0.15, 1);
  expect(gone.problems).toEqual([]);
  expect(gone.tale.bonds.fizzwick.standing).toBe('gone');
  expect(gone.tale.flags).not.toContain('song');
  expect(gone.tale.flags).toContain('seed-delivered');
  expect(gone.lines.join(' ')).not.toContain('Do you like barley?');
});

test('only An’s caller can leave a packet and the lead expires if you leave camp without it', () => {
  const w = new World(newTale(randomBuild('you', () => 0.32, { cls: 'bard' }), { id: 'terminus', to: 'Rowan' }));
  expect(barleyWaiting(w.tale)).toBe(false);
  w.flag('radio-air');
  expect(barleyWaiting(w.tale)).toBe(true);
  expect(radioNotes(w).join(' ')).toContain('paper bag');
  w.tale.level = 4;
  expect(barleyWaiting(w.tale)).toBe(false);
  expect(radioNotes(w).join(' ')).not.toContain('paper bag');
  w.tale.level = 3;
  w.tale.letter = { id: 'dean', to: 'Rowan' };
  expect(barleyWaiting(w.tale)).toBe(false);
});
