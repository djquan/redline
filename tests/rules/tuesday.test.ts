import { expect, test } from 'vitest';
import { storyItems } from '../../src/story/pack';
import { read } from './reader';

function washDay(stitch: string, channel: string, quit = 0, boat = true) {
  return read(134, {
    letter: { id: 'nonstop', to: 'Rowan' }, quit,
    visit: ids => [
      ...(boat ? ['boat'] : []), ...(stitch ? ['tuesday'] : []),
      ...(channel === 'read-stone' ? ['skip-stone', 'mic'] : []), 'bell', 'gull', 'star', 'denise', 'receiver', 'dispatch', 'mic',
    ].find(i => ids.includes(i)),
    lean: cs => [stitch, channel, 'answer', 'pass-window', 'skip'].find(i => cs.some(c => c.id === i)),
  });
}

test('the man catching curtains can have his name sewn under the collar or where people can see it', async () => {
  for (const [stitch, channel] of [['inside-collar', 'private'], ['outside-collar', 'match']] as const) {
    const got = await washDay(stitch, channel, 0.2);
    expect(got.problems).toEqual([]);
    expect(got.tale.flags).toEqual(expect.arrayContaining([stitch, 'ferry-pass', channel === 'private' ? 'radio-line' : 'radio-air']));
    expect(got.lines.join(' ')).toContain('Rowan');
    expect(got.lines.join(' ')).toContain(stitch === 'inside-collar' ? 'thumb over his name' : 'Morning, Silas');
    expect(got.fights.some(f => f.scene === 'studio')).toBe(false);
    expect(storyItems(got.tale).filter(i => i.name === 'River stone')).toHaveLength(1);
    expect(got.tale).toEqual((await washDay(stitch, channel)).tale);
  }
});

test('the laundry is optional and does not require the paper boat', async () => {
  const skipped = await washDay('', 'private');
  expect(skipped.tale.flags).toContain('ferry-pass');
  expect(skipped.lines.join(' ')).toContain('Mr Tuesday came round for his coat');
  expect(storyItems(skipped.tale).some(i => i.name === 'River stone')).toBe(false);
  const alone = await washDay('inside-collar', 'match', 0, false);
  expect(alone.tale.flags).not.toContain('ferry-pass');
  expect(alone.tale.flags).toContain('inside-collar');
  expect(alone.problems).toEqual([]);
});

test('a stone can carry a message both ways, bypassing the radio puzzle without precluding the ferry', async () => {
  const got = await washDay('outside-collar', 'read-stone', 0.25);
  expect(got.problems).toEqual([]);
  expect(got.tale.flags).toEqual(expect.arrayContaining(['ferry-pass', 'stone-back', 'stone-air', 'radio-air']));
  expect(got.tale.flags).not.toContain('radio-heard');
  expect(got.tale.flags).not.toContain('radio-read');
  expect(got.fights.some(f => f.scene === 'studio')).toBe(false);
  expect(storyItems(got.tale).find(i => i.name === 'River stone')?.text).toContain('Still here. Rowan.');
  expect(got.tale).toEqual((await washDay('outside-collar', 'read-stone')).tale);
});
